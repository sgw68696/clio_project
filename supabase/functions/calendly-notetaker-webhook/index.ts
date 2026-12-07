import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { verifyCalendlySignature } from "../_shared/calendly-webhook.ts";
import { matchCalendlyBooking } from "../_shared/calendly-notetaker-matching.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CALENDLY_NOTETAKER_WEBHOOK_SIGNING_KEY =
  Deno.env.get("CALENDLY_NOTETAKER_WEBHOOK_SIGNING_KEY") ?? "";
const CALENDLY_PERSONAL_ACCESS_TOKEN = Deno.env.get("CALENDLY_PERSONAL_ACCESS_TOKEN") ?? "";
const MAX_BODY_BYTES = 100_000;

interface CalendlyRecap {
  uri?: string;
  status?: string;
  event?: string | null;
  name?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  attendees?: Array<{
    host?: boolean;
    user_email?: string | null;
    user_name?: string | null;
  }> | null;
}

interface CalendlyWebhookPayload {
  event?: string;
  payload?: {
    uri?: string;
    event?: string | { uri?: string } | null;
  };
}

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function getRecapUuid(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "api.calendly.com") return null;
    return url.pathname.match(/^\/meeting_recaps\/([A-Za-z0-9_-]+)$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function isCalendlyEventUri(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "api.calendly.com" &&
      /^\/scheduled_events\/[A-Za-z0-9_-]+$/.test(url.pathname);
  } catch {
    return false;
  }
}

function normalizeEmail(value: string | null | undefined): string | null {
  return value?.trim().toLowerCase() || null;
}

function asTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

async function fetchCalendlyJson<T>(url: string): Promise<T> {
  const result = await fetch(url, {
    headers: { Authorization: `Bearer ${CALENDLY_PERSONAL_ACCESS_TOKEN}` },
  });
  if (!result.ok) {
    const error = new Error(`Calendly API returned ${result.status}`);
    Object.assign(error, { status: result.status });
    throw error;
  }
  return await result.json() as T;
}

async function getAvailableRecap(recapUuid: string): Promise<CalendlyRecap | null> {
  const recapUrl = `https://api.calendly.com/meeting_recaps/${encodeURIComponent(recapUuid)}`;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const body = await fetchCalendlyJson<{ resource?: CalendlyRecap }>(recapUrl);
    const recap = body.resource;
    if (!recap) throw new Error("Calendly recap response did not include a resource");
    if (recap.status?.toLowerCase() === "available") return recap;
    if (recap.status?.toLowerCase() === "unavailable") return null;
    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  return null;
}

async function getTranscript(recapUuid: string): Promise<string> {
  const url = `https://api.calendly.com/meeting_recaps/${encodeURIComponent(recapUuid)}/transcript`;
  const body = await fetchCalendlyJson<{ resource?: { text?: string } }>(url);
  const transcript = body.resource?.text?.trim();
  if (!transcript) throw new Error("Calendly transcript was empty or unavailable");
  return transcript;
}

serve(async (req) => {
  if (req.method !== "POST") return response({ error: "method_not_allowed" }, 405);
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !CALENDLY_NOTETAKER_WEBHOOK_SIGNING_KEY) {
    console.error("Calendly Notetaker webhook is not configured");
    return response({ error: "not_configured" }, 500);
  }
  if (!CALENDLY_PERSONAL_ACCESS_TOKEN) {
    console.error("Calendly Notetaker API token is not configured");
    return response({ error: "calendly_token_not_configured" }, 503);
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) return response({ error: "payload_too_large" }, 413);
  const rawBody = new Uint8Array(await req.arrayBuffer());
  if (rawBody.byteLength > MAX_BODY_BYTES) return response({ error: "payload_too_large" }, 413);

  const signature = await verifyCalendlySignature({
    rawBody,
    header: req.headers.get("Calendly-Webhook-Signature"),
    signingKey: CALENDLY_NOTETAKER_WEBHOOK_SIGNING_KEY,
  });
  if (!signature.valid) return response({ error: "invalid_signature" }, 401);

  let payload: CalendlyWebhookPayload;
  try {
    payload = JSON.parse(new TextDecoder().decode(rawBody)) as CalendlyWebhookPayload;
  } catch {
    return response({ error: "invalid_json" }, 400);
  }

  const recapUri = payload.payload?.uri;
  const recapUuid = getRecapUuid(recapUri);
  if (!recapUuid) return response({ error: "invalid_recap_reference" }, 400);

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  if (payload.event === "meeting_recap.deleted") {
    const { error } = await admin
      .from("calendly_meeting_transcripts")
      .delete()
      .eq("calendly_recap_uri", recapUri);
    if (error) {
      console.error("Could not remove deleted Calendly recap", error.message);
      return response({ error: "transcript_delete_failed" }, 500);
    }
    return response({ ok: true, deleted: true });
  }

  if (payload.event !== "meeting_recap.created" && payload.event !== "meeting_recap.updated") {
    return response({ error: "unsupported_event" }, 400);
  }

  try {
    const recap = await getAvailableRecap(recapUuid);
    if (!recap) return response({ error: "recap_not_ready" }, 503);
    if (!isCalendlyEventUri(recap.event)) {
      // External meetings have no Calendly booking to associate with a Genie matter.
      return response({ ok: true, skipped: "not_a_calendly_booking" });
    }

    const transcript = await getTranscript(recapUuid);
    const { data: bookingRows, error: bookingError } = await admin
      .from("calendly_bookings")
      .select("id, calendly_event_uri, matter_id, client_id, invitee_email, event_name")
      .eq("calendly_event_uri", recap.event);
    if (bookingError) throw bookingError;

    const booking = matchCalendlyBooking(bookingRows ?? [], recap.attendees);

    const matched = Boolean(booking && booking.id && booking.client_id && booking.matter_id);
    const row = {
      calendly_recap_uri: recapUri,
      calendly_event_uri: recap.event,
      booking_id: matched ? booking?.id : null,
      client_id: matched ? booking?.client_id : null,
      matter_id: matched ? booking?.matter_id : null,
      event_name: recap.name ?? booking?.event_name ?? null,
      starts_at: asTimestamp(recap.start_time),
      ends_at: asTimestamp(recap.end_time),
      matched_invitee_email: matched ? normalizeEmail(booking?.invitee_email) : null,
      transcript,
      match_status: matched ? "matched" : "needs_review",
      updated_at: new Date().toISOString(),
    };
    const { error } = await admin
      .from("calendly_meeting_transcripts")
      .upsert(row, { onConflict: "calendly_recap_uri" });
    if (error) throw error;

    return response({ ok: true, match_status: row.match_status });
  } catch (error) {
    console.error("Calendly Notetaker transcript sync failed", {
      event: payload.event,
      recapUuid,
      errorName: error instanceof Error ? error.name : "unknown_error",
      status: (error as { status?: number } | null)?.status ?? null,
    });
    return response({ error: "transcript_sync_failed" }, 503);
  }
});
