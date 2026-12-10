export const MAX_SIGNATURE_AGE_SECONDS = 180;

const encoder = new TextEncoder();

export interface CalendlyWebhookPayload {
  event?: string;
  payload?: {
    event?: string | {
      uri?: string;
      name?: string;
      start_time?: string;
      end_time?: string;
    };
    invitee?: {
      uri?: string;
      email?: string;
      name?: string;
      cancel_url?: string;
      reschedule_url?: string;
      old_invitee?: string | null;
      text_reminder_number?: string | null;
      questions_and_answers?: Array<{ question?: string; answer?: string | null }>;
    };
    scheduled_event?: {
      uri?: string;
      name?: string;
      start_time?: string;
      end_time?: string;
      location?: CalendlyMeetingLocation | null;
    };
    location?: CalendlyMeetingLocation | null;
    tracking?: {
      utm_content?: string | null;
    };
    uri?: string;
    email?: string;
    name?: string;
    cancel_url?: string;
    reschedule_url?: string;
    old_invitee?: string | null;
    text_reminder_number?: string | null;
    questions_and_answers?: Array<{ question?: string; answer?: string | null }>;
    cancellation?: {
      reason?: string;
    };
  };
}

export interface CalendlyMeetingLocation {
  kind?: string | null;
  type?: string | null;
  location?: string | null;
  join_url?: string | null;
  additional_info?: string | null;
  data?: { join_url?: string | null } | null;
}

export type SignatureFailureReason =
  | "not_configured"
  | "missing_header"
  | "invalid_header"
  | "stale"
  | "mismatch";

export interface SignatureVerificationInput {
  rawBody: Uint8Array;
  header: string | null;
  signingKey: string;
  nowSeconds?: number;
  toleranceSeconds?: number;
}

export interface SignatureVerificationResult {
  valid: boolean;
  reason: "valid" | SignatureFailureReason;
  headerPresent: boolean;
  timestamp: number | null;
  timestampAgeSeconds: number | null;
  signatureCount: number;
}

interface ParsedSignatureHeader {
  timestamp: number;
  signatures: string[];
}

function parseSignatureHeader(header: string): ParsedSignatureHeader | null {
  const values = new Map<string, string[]>();

  for (const part of header.split(",")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    const key = part.slice(0, separator).trim().toLowerCase();
    const value = part.slice(separator + 1).trim();
    if (!key || !value) continue;

    const existing = values.get(key) ?? [];
    existing.push(value);
    values.set(key, existing);
  }

  const rawTimestamp = values.get("t")?.[0] ?? "";
  const signatures = values.get("v1") ?? [];
  if (!/^\d+$/.test(rawTimestamp) || signatures.length === 0) return null;

  const timestamp = Number(rawTimestamp);
  if (!Number.isSafeInteger(timestamp) || timestamp <= 0) return null;

  return { timestamp, signatures };
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;

  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

async function computeSignatureHex(
  signingKey: string,
  timestamp: number,
  rawBody: Uint8Array,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(signingKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const prefix = encoder.encode(`${timestamp}.`);
  const signedPayload = new Uint8Array(prefix.length + rawBody.length);
  signedPayload.set(prefix);
  signedPayload.set(rawBody, prefix.length);

  const digest = await crypto.subtle.sign("HMAC", key, signedPayload);
  return Array.from(
    new Uint8Array(digest),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function verifyCalendlySignature(
  input: SignatureVerificationInput,
): Promise<SignatureVerificationResult> {
  const tolerance = input.toleranceSeconds ?? MAX_SIGNATURE_AGE_SECONDS;
  const headerPresent = Boolean(input.header);
  const base = {
    headerPresent,
    timestamp: null as number | null,
    timestampAgeSeconds: null as number | null,
    signatureCount: 0,
  };

  if (!input.signingKey) {
    return { ...base, valid: false, reason: "not_configured" };
  }
  if (!input.header) {
    return { ...base, valid: false, reason: "missing_header" };
  }

  const parsed = parseSignatureHeader(input.header);
  if (!parsed) {
    return { ...base, valid: false, reason: "invalid_header" };
  }

  const nowSeconds = Number.isFinite(input.nowSeconds)
    ? input.nowSeconds as number
    : Math.floor(Date.now() / 1000);
  const timestampAgeSeconds = Math.abs(
    Math.floor(nowSeconds) - parsed.timestamp,
  );
  const withParts = {
    ...base,
    timestamp: parsed.timestamp,
    timestampAgeSeconds,
    signatureCount: parsed.signatures.length,
  };

  if (timestampAgeSeconds > tolerance) {
    return { ...withParts, valid: false, reason: "stale" };
  }

  const expected = await computeSignatureHex(
    input.signingKey,
    parsed.timestamp,
    input.rawBody,
  );
  const matched = parsed.signatures.some((signature) =>
    /^[0-9a-fA-F]{64}$/.test(signature) &&
    constantTimeEqual(signature.toLowerCase(), expected)
  );

  return {
    ...withParts,
    valid: matched,
    reason: matched ? "valid" : "mismatch",
  };
}

export type DecodedCalendlyPayload =
  | { ok: true; payload: CalendlyWebhookPayload }
  | { ok: false };

export function decodeCalendlyPayload(
  rawBody: Uint8Array,
): DecodedCalendlyPayload {
  try {
    return {
      ok: true,
      payload: JSON.parse(
        new TextDecoder().decode(rawBody),
      ) as CalendlyWebhookPayload,
    };
  } catch {
    return { ok: false };
  }
}

export interface CalendlyEmbeddedEventData {
  uri: string | null;
  name: string | null;
  startTime: string | null;
  endTime: string | null;
}

export interface ClassifiedCalendlyEvent {
  eventType: string | null;
  status: "scheduled" | "canceled" | null;
  eventUri: string | null;
  inviteeUri: string | null;
  inviteeEmail: string | null;
  inviteeName: string | null;
  cancelUrl: string | null;
  rescheduleUrl: string | null;
  cancellationReason: string | null;
  matterId: string | null;
  oldInviteeUri: string | null;
  embeddedEventData: CalendlyEmbeddedEventData | null;
  meetingLocationType: string | null;
  meetingJoinUrl: string | null;
  inviteePhone: string | null;
  meetingLocationDetails: string | null;
}

function getCalendlyActionUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const isCalendlyHost = url.hostname === "calendly.com" ||
      url.hostname.endsWith(".calendly.com");
    return url.protocol === "https:" && isCalendlyHost &&
        !url.username && !url.password && !url.port
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function classifyCalendlyEvent(
  payload: CalendlyWebhookPayload,
): ClassifiedCalendlyEvent {
  const status = payload.event === "invitee.created"
    ? "scheduled"
    : payload.event === "invitee.canceled"
    ? "canceled"
    : null;

  const eventData = payload.payload?.event;
  const scheduledEvent = payload.payload?.scheduled_event;
  const meetingLocation = scheduledEvent?.location ?? payload.payload?.location ?? null;
  const phoneAnswer = (payload.payload?.invitee?.questions_and_answers ?? payload.payload?.questions_and_answers ?? [])
    .find((item) => /phone|mobile|telephone|number/i.test(item.question ?? ""))?.answer;
  const rawPhone = phoneAnswer ?? payload.payload?.invitee?.text_reminder_number ?? payload.payload?.text_reminder_number ??
    ((meetingLocation?.kind ?? meetingLocation?.type ?? "").toLowerCase().includes("call") ? meetingLocation?.location : null);
  const rawJoinUrl = meetingLocation?.join_url ?? meetingLocation?.data?.join_url ?? null;
  const meetingJoinUrl = [rawJoinUrl, meetingLocation?.location]
    .find((value) => typeof value === "string" && /^https:\/\//i.test(value.trim()))?.trim() ?? null;
  const eventUri = typeof eventData === "string"
    ? eventData
    : eventData?.uri ?? scheduledEvent?.uri ?? null;
  const inviteeUri = payload.payload?.invitee?.uri ??
    payload.payload?.uri ??
    null;

  const embeddedEventData = scheduledEvent ||
      (typeof eventData === "object" && eventData !== null)
    ? {
      uri: scheduledEvent?.uri ?? (typeof eventData === "object" ? eventData.uri : null) ?? null,
      name: scheduledEvent?.name ?? (typeof eventData === "object" ? eventData.name : null) ?? null,
      startTime: scheduledEvent?.start_time ?? (typeof eventData === "object" ? eventData.start_time : null) ?? null,
      endTime: scheduledEvent?.end_time ?? (typeof eventData === "object" ? eventData.end_time : null) ?? null,
    }
    : null;

  return {
    eventType: payload.event ?? null,
    status,
    eventUri,
    inviteeUri,
    inviteeEmail: (
      payload.payload?.invitee?.email ?? payload.payload?.email
    )?.trim().toLowerCase() || null,
    inviteeName: (
      payload.payload?.invitee?.name ?? payload.payload?.name
    )?.trim() || null,
    cancelUrl: getCalendlyActionUrl(
      payload.payload?.invitee?.cancel_url ?? payload.payload?.cancel_url,
    ),
    rescheduleUrl: getCalendlyActionUrl(
      payload.payload?.invitee?.reschedule_url ?? payload.payload?.reschedule_url,
    ),
    cancellationReason: payload.payload?.cancellation?.reason ?? null,
    matterId: payload.payload?.tracking?.utm_content?.trim() || null,
    oldInviteeUri: payload.payload?.invitee?.old_invitee ??
      payload.payload?.old_invitee ?? null,
    embeddedEventData,
    meetingLocationType: meetingLocation?.kind ?? meetingLocation?.type ?? null,
    meetingJoinUrl,
    inviteePhone: rawPhone?.trim() || null,
    meetingLocationDetails: meetingLocation?.additional_info?.trim() || null,
  };
}

export interface CalendlyEventDetails {
  name: string | null;
  startsAt: string | null;
  endsAt: string | null;
  meetingLocationType?: string | null;
  meetingJoinUrl?: string | null;
  inviteePhone?: string | null;
  meetingLocationDetails?: string | null;
}

export interface CalendlyBookingUpsertArgs {
  p_event_uri: string;
  p_invitee_uri: string;
  p_invitee_email: string | null;
  p_invitee_name: string | null;
  p_event_name: string;
  p_starts_at: string | null;
  p_ends_at: string | null;
  p_status: "scheduled" | "canceled";
  p_cancellation_reason: string | null;
  p_cancel_url: string | null;
  p_reschedule_url: string | null;
  p_matter_id: string | null;
  p_old_invitee_uri: string | null;
  p_meeting_location_type: string | null;
  p_meeting_join_url: string | null;
  p_invitee_phone: string | null;
  p_meeting_location_details: string | null;
}

export type BuildBookingUpsertResult =
  | { ok: true; args: CalendlyBookingUpsertArgs }
  | {
    ok: false;
    reason:
      | "unsupported_or_incomplete_event"
      | "incomplete_scheduled_event"
      | "invalid_matter_reference";
  };

export function buildCalendlyBookingUpsert(
  event: ClassifiedCalendlyEvent,
  details: CalendlyEventDetails,
): BuildBookingUpsertResult {
  if (!event.status || !event.eventUri || !event.inviteeUri) {
    return { ok: false, reason: "unsupported_or_incomplete_event" };
  }
  if (event.status === "scheduled" && !event.inviteeEmail) {
    return { ok: false, reason: "incomplete_scheduled_event" };
  }
  if (
    event.matterId &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      event.matterId,
    )
  ) {
    return { ok: false, reason: "invalid_matter_reference" };
  }

  return {
    ok: true,
    args: {
      p_event_uri: event.eventUri,
      p_invitee_uri: event.inviteeUri,
      p_invitee_email: event.inviteeEmail,
      p_invitee_name: event.inviteeName,
      p_event_name: details.name ?? "Calendly meeting",
      p_starts_at: details.startsAt,
      p_ends_at: details.endsAt,
      p_status: event.status,
      p_cancellation_reason: event.cancellationReason,
      p_cancel_url: event.cancelUrl,
      p_reschedule_url: event.rescheduleUrl,
      p_matter_id: event.matterId,
      p_old_invitee_uri: event.oldInviteeUri,
      p_meeting_location_type: event.meetingLocationType ?? details.meetingLocationType ?? null,
      p_meeting_join_url: event.meetingJoinUrl ?? details.meetingJoinUrl ?? null,
      p_invitee_phone: event.inviteePhone ?? details.inviteePhone ?? null,
      p_meeting_location_details: event.meetingLocationDetails ?? details.meetingLocationDetails ?? null,
    },
  };
}
