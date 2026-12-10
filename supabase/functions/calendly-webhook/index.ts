import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import {
  handleCalendlyWebhook,
  jsonResponse,
} from "../_shared/calendly-webhook-handler.ts";
import type { CalendlyEventDetails } from "../_shared/calendly-webhook.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  "";
const CALENDLY_WEBHOOK_SIGNING_KEY =
  Deno.env.get("CALENDLY_WEBHOOK_SIGNING_KEY") ?? "";
const CALENDLY_PERSONAL_ACCESS_TOKEN =
  Deno.env.get("CALENDLY_PERSONAL_ACCESS_TOKEN") ?? "";

function asTimestamp(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function getEventUuid(uri: string): string | null {
  try {
    const url = new URL(uri);
    if (url.protocol !== "https:" || url.hostname !== "api.calendly.com") {
      return null;
    }
    return url.pathname.match(/^\/scheduled_events\/([^/]+)$/)?.[1] ?? null;
  } catch {
    return null;
  }
}

async function getScheduledEventDetails(
  eventUri: string,
  inviteeUri: string,
): Promise<CalendlyEventDetails> {
  const fallback = { name: null, startsAt: null, endsAt: null };
  if (!CALENDLY_PERSONAL_ACCESS_TOKEN) {
    console.warn("Calendly event details unavailable: PAT is not configured");
    return fallback;
  }
  if (!getEventUuid(eventUri)) {
    console.warn("Calendly event details unavailable: invalid event URI");
    return fallback;
  }

  try {
    const response = await fetch(eventUri, {
      headers: { Authorization: `Bearer ${CALENDLY_PERSONAL_ACCESS_TOKEN}` },
    });
    if (!response.ok) {
      console.warn(
        `Calendly event details lookup failed; status=${response.status}`,
      );
      return fallback;
    }

    const result = await response.json() as {
      resource?: {
        name?: string;
        start_time?: string;
        end_time?: string;
        location?: {
          kind?: string;
          type?: string;
          location?: string;
          join_url?: string;
          additional_info?: string;
          data?: { join_url?: string };
        } | null;
      };
    };
    const inviteeMatch = inviteeUri.match(/^https:\/\/api\.calendly\.com\/scheduled_events\/([^/]+)\/invitees\/([^/]+)$/);
    let inviteeResource: {
      text_reminder_number?: string | null;
      questions_and_answers?: Array<{ question?: string; answer?: string | null }>;
    } | undefined;
    if (inviteeMatch) {
      try {
        const inviteeResponse = await fetch(
          `https://api.calendly.com/scheduled_events/${inviteeMatch[1]}/invitees/${inviteeMatch[2]}`,
          { headers: { Authorization: `Bearer ${CALENDLY_PERSONAL_ACCESS_TOKEN}` } },
        );
        if (inviteeResponse.ok) {
          const inviteeData = await inviteeResponse.json() as { resource?: typeof inviteeResource };
          inviteeResource = inviteeData.resource;
        }
      } catch {
        console.warn("Calendly invitee details lookup failed");
      }
    }
    const phoneAnswer = inviteeResource?.questions_and_answers?.find((item) =>
      /phone|mobile|telephone|number/i.test(item.question ?? "")
    )?.answer;
    const location = result.resource?.location;
    return {
      name: result.resource?.name ?? null,
      startsAt: asTimestamp(result.resource?.start_time ?? null),
      endsAt: asTimestamp(result.resource?.end_time ?? null),
      meetingLocationType: location?.kind ?? location?.type ?? null,
      meetingJoinUrl: location?.join_url ?? location?.data?.join_url ??
        (/^https:\/\//i.test(location?.location ?? "") ? location?.location ?? null : null),
      inviteePhone: phoneAnswer ?? inviteeResource?.text_reminder_number ??
        ((location?.kind ?? location?.type ?? "").toLowerCase().includes("call") ? location?.location : null),
      meetingLocationDetails: location?.additional_info ?? null,
    };
  } catch (error) {
    console.warn(
      "Calendly event details lookup failed",
      error instanceof Error ? error.name : "unknown_error",
    );
    return fallback;
  }
}

serve(async (req) => {
  if (
    !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !CALENDLY_WEBHOOK_SIGNING_KEY
  ) {
    console.error("Calendly webhook is not configured");
    return jsonResponse({ error: "not_configured" }, 500);
  }

  return await handleCalendlyWebhook(req, {
    signingKey: CALENDLY_WEBHOOK_SIGNING_KEY,
    fetchEventDetails: getScheduledEventDetails,
    upsertBooking: async (args) => {
      const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
      });
      const { error } = await admin.rpc("upsert_calendly_booking", args);
      return { error };
    },
  });
});
