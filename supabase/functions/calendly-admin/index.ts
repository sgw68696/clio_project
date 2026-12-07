import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  getServiceClient,
  isServerConfigured,
  requireStaffMfa,
} from "../_shared/calendly.ts";

const CALENDLY_PERSONAL_ACCESS_TOKEN =
  Deno.env.get("CALENDLY_PERSONAL_ACCESS_TOKEN") ?? "";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info, x-supabase-api-version, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

interface BookingRow {
  id: string;
  calendly_event_uri: string;
  starts_at: string | null;
  status: "scheduled" | "canceled" | "completed";
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getEventUuid(uri: string): string | null {
  try {
    const url = new URL(uri);
    if (url.protocol !== "https:" || url.hostname !== "api.calendly.com") {
      return null;
    }
    const match = url.pathname.match(/^\/scheduled_events\/([^/]+)$/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

function getCalendlyErrorDetail(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;

  const response = body as {
    title?: unknown;
    message?: unknown;
    error?: unknown;
    details?: unknown;
  };
  const detailMessages = Array.isArray(response.details)
    ? response.details.map((detail) => {
      if (!detail || typeof detail !== "object") return null;
      const item = detail as { message?: unknown; title?: unknown };
      return typeof item.message === "string"
        ? item.message
        : typeof item.title === "string"
        ? item.title
        : null;
    })
    : [];
  const candidate = [
    ...detailMessages,
    response.message,
    response.title,
    response.error,
  ].find((value) => typeof value === "string" && value.trim());

  if (typeof candidate !== "string") return null;

  const detail = candidate
    .replaceAll(CALENDLY_PERSONAL_ACCESS_TOKEN, "[redacted]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);

  return detail || null;
}

async function cancelBooking(
  bookingId: string,
  reason: string,
): Promise<Response> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(bookingId)
  ) {
    return json({ error: "invalid_booking_id" }, 400);
  }

  const admin = getServiceClient();
  const { data, error } = await admin
    .from("calendly_bookings")
    .select("id, calendly_event_uri, starts_at, status")
    .eq("id", bookingId)
    .maybeSingle();
  if (error) {
    console.error("Could not load booking for cancellation", error.message);
    return json({ error: "booking_lookup_failed" }, 500);
  }
  if (!data) return json({ error: "booking_not_found" }, 404);

  const booking = data as BookingRow;
  if (booking.status !== "scheduled") {
    return json({ error: "booking_not_active" }, 409);
  }
  if (booking.starts_at) {
    const startsAt = new Date(booking.starts_at).getTime();
    if (Number.isFinite(startsAt) && startsAt <= Date.now()) {
      return json({ error: "event_in_past" }, 409);
    }
  }

  const eventUuid = getEventUuid(booking.calendly_event_uri);
  if (!eventUuid) {
    console.error("Stored Calendly event URI is invalid", booking.id);
    return json({ error: "invalid_event_reference" }, 500);
  }

  if (!CALENDLY_PERSONAL_ACCESS_TOKEN) {
    console.error("CALENDLY_PERSONAL_ACCESS_TOKEN is not configured");
    return json({ error: "calendly_token_not_configured" }, 503);
  }

  let cancellation: Response;
  try {
    cancellation = await fetch(
      `https://api.calendly.com/scheduled_events/${
        encodeURIComponent(eventUuid)
      }/cancellation`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${CALENDLY_PERSONAL_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason }),
      },
    );
  } catch (error) {
    console.error("Calendly event cancellation request failed", {
      bookingId: booking.id,
      errorName: error instanceof Error ? error.name : "unknown_error",
    });
    return json({ error: "calendly_unreachable" }, 502);
  }
  if (!cancellation.ok) {
    let detail: string | null = null;
    try {
      detail = getCalendlyErrorDetail(await cancellation.json());
    } catch {
      // Calendly may return an empty or non-JSON error response.
    }
    const code = cancellation.status === 403 && /past/i.test(detail ?? "")
      ? "event_in_past"
      : cancellation.status === 401
      ? "calendly_token_rejected"
      : cancellation.status === 403
      ? "calendly_forbidden"
      : cancellation.status === 404
      ? "calendly_event_not_found"
      : cancellation.status === 400
      ? "calendly_request_rejected"
      : "calendly_cancellation_failed";
    console.error("Calendly event cancellation failed", {
      bookingId: booking.id,
      status: cancellation.status,
      code,
    });
    return json(
      { error: code, status: cancellation.status, detail },
      cancellation.status === 401 ? 503 : 502,
    );
  }

  const { error: updateError } = await admin
    .from("calendly_bookings")
    .update({
      status: "canceled",
      cancellation_reason: reason || null,
      cancel_url: null,
      reschedule_url: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", booking.id)
    .eq("status", "scheduled");

  if (updateError) {
    console.error(
      "Calendly canceled but local booking update failed",
      updateError.message,
    );
    return json({ ok: true, local_sync_pending: true }, 200);
  }

  return json({ ok: true, local_sync_pending: false }, 200);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!isServerConfigured()) return json({ error: "not_configured" }, 500);
  const authorization = await requireStaffMfa(req);
  if (!authorization.user) {
    return json({ error: authorization.error }, 401);
  }

  let payload: { action?: string; bookingId?: string; reason?: string };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  if (payload.action === "status") {
    return json({
      calendlyTokenConfigured: Boolean(CALENDLY_PERSONAL_ACCESS_TOKEN),
    }, 200);
  }

  if (payload.action !== "cancel") {
    return json({ error: "unsupported_action" }, 400);
  }
  if (typeof payload.bookingId !== "string") {
    return json({ error: "booking_id_required" }, 400);
  }
  if (typeof payload.reason !== "string" || payload.reason.length > 500) {
    return json({ error: "invalid_cancellation_reason" }, 400);
  }

  return await cancelBooking(payload.bookingId, payload.reason.trim());
});
