import {
  type BuildBookingUpsertResult,
  buildCalendlyBookingUpsert,
  type CalendlyBookingUpsertArgs,
  type CalendlyEventDetails,
  classifyCalendlyEvent,
  decodeCalendlyPayload,
  verifyCalendlySignature,
} from "./calendly-webhook.ts";

export const MAX_BODY_BYTES = 100_000;

export interface CalendlyWebhookLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

export interface CalendlyWebhookHandlerDeps {
  signingKey: string;
  fetchEventDetails: (eventUri: string, inviteeUri: string) => Promise<CalendlyEventDetails>;
  upsertBooking: (
    args: CalendlyBookingUpsertArgs,
  ) => Promise<{ error: { code?: string; message?: string } | null }>;
  logger?: CalendlyWebhookLogger;
}

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function asTimestamp(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function isBookingFailure(
  result: BuildBookingUpsertResult,
): result is Extract<BuildBookingUpsertResult, { ok: false }> {
  return result.ok === false;
}

export async function handleCalendlyWebhook(
  req: Request,
  deps: CalendlyWebhookHandlerDeps,
): Promise<Response> {
  const logger = deps.logger ?? console;

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  if (!deps.signingKey) {
    logger.error("Calendly webhook is not configured");
    return jsonResponse({ error: "not_configured" }, 500);
  }

  const declaredLength = Number(req.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "payload_too_large" }, 413);
  }

  const rawBody = new Uint8Array(await req.arrayBuffer());
  if (rawBody.byteLength > MAX_BODY_BYTES) {
    return jsonResponse({ error: "payload_too_large" }, 413);
  }

  const signatureResult = await verifyCalendlySignature({
    rawBody,
    header: req.headers.get("Calendly-Webhook-Signature"),
    signingKey: deps.signingKey,
  });

  if (!signatureResult.valid) {
    logger.warn(
      "Calendly webhook signature rejected",
      JSON.stringify({
        reason: signatureResult.reason,
        headerPresent: signatureResult.headerPresent,
        timestampPresent: signatureResult.timestamp !== null,
        signatureCount: signatureResult.signatureCount,
        timestampAgeSeconds: signatureResult.timestampAgeSeconds,
      }),
    );
    return jsonResponse({ error: "invalid_signature" }, 401);
  }

  const decoded = decodeCalendlyPayload(rawBody);
  if (!decoded.ok) {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const event = classifyCalendlyEvent(decoded.payload);
  if (!event.status || !event.eventUri || !event.inviteeUri) {
    logger.warn(
      "Calendly webhook payload incomplete",
      JSON.stringify({
        eventType: event.eventType ?? "unknown",
        hasEventUri: Boolean(event.eventUri),
        hasInviteeUri: Boolean(event.inviteeUri),
      }),
    );
    return jsonResponse({ error: "unsupported_or_incomplete_event" }, 400);
  }

  const needsLocationFallback = !event.meetingLocationType ||
    !event.meetingJoinUrl || !event.inviteePhone || !event.meetingLocationDetails;
  const apiDetails = !event.embeddedEventData || needsLocationFallback
    ? await deps.fetchEventDetails(event.eventUri, event.inviteeUri)
    : null;
  const eventDetails: CalendlyEventDetails = {
    name: event.embeddedEventData?.name ?? apiDetails?.name ?? null,
    startsAt: asTimestamp(event.embeddedEventData?.startTime ?? null) ?? apiDetails?.startsAt ?? null,
    endsAt: asTimestamp(event.embeddedEventData?.endTime ?? null) ?? apiDetails?.endsAt ?? null,
    meetingLocationType: event.meetingLocationType ?? apiDetails?.meetingLocationType ?? null,
    meetingJoinUrl: event.meetingJoinUrl ?? apiDetails?.meetingJoinUrl ?? null,
    inviteePhone: event.inviteePhone ?? apiDetails?.inviteePhone ?? null,
    meetingLocationDetails: event.meetingLocationDetails ?? apiDetails?.meetingLocationDetails ?? null,
  };

  const booking = buildCalendlyBookingUpsert(event, eventDetails);
  if (isBookingFailure(booking)) {
    logger.warn(
      "Calendly webhook payload incomplete",
      JSON.stringify({
        eventType: event.eventType ?? "unknown",
        reason: booking.reason,
      }),
    );
    return jsonResponse({ error: booking.reason }, 400);
  }

  const { error } = await deps.upsertBooking(booking.args);
  if (error) {
    if (error.code === "PT409") {
      logger.warn(
        "Calendly booking ignored because this matter already has a completed meeting",
      );
      return jsonResponse(
        { ok: true, ignored: "matter_meeting_completed" },
        200,
      );
    }

    logger.error(
      "Calendly booking upsert failed",
      JSON.stringify({ code: error.code, message: error.message }),
    );
    return jsonResponse({ error: "booking_update_failed" }, 500);
  }

  logger.info(
    `Calendly booking synchronized; event_type=${event.eventType}`,
  );
  return jsonResponse({ ok: true }, 200);
}
