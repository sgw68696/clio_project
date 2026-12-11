import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildCalendlyBookingUpsert,
  type CalendlyBookingUpsertArgs,
  classifyCalendlyEvent,
  decodeCalendlyPayload,
  MAX_SIGNATURE_AGE_SECONDS,
  type CalendlyWebhookPayload,
  verifyCalendlySignature,
} from '../../supabase/functions/_shared/calendly-webhook';
import { handleCalendlyWebhook } from '../../supabase/functions/_shared/calendly-webhook-handler';

const SIGNING_KEY = 'test-only-signing-key-0123456789';
const NOW = 1_700_000_000;
const encoder = new TextEncoder();
const EVENT_URI =
  'https://api.calendly.com/scheduled_events/11111111-1111-1111-1111-111111111111';
const INVITEE_URI = `${EVENT_URI}/invitees/22222222-2222-2222-2222-222222222222`;

function sign(body: string, timestamp: number, key = SIGNING_KEY): string {
  return createHmac('sha256', key)
    .update(`${timestamp}.`)
    .update(body, 'utf8')
    .digest('hex');
}

function verify(
  body: string,
  header: string | null,
  options: { key?: string; nowSeconds?: number } = {},
) {
  return verifyCalendlySignature({
    rawBody: encoder.encode(body),
    header,
    signingKey: options.key ?? SIGNING_KEY,
    nowSeconds: options.nowSeconds ?? NOW,
  });
}

function asTimestamp(value: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

const createdPayload: CalendlyWebhookPayload = {
  event: 'invitee.created',
  payload: {
    event: {
      uri: EVENT_URI,
      name: 'Consultation',
      start_time: '2026-11-10T15:00:00.000000Z',
      end_time: '2026-11-10T15:30:00.000000Z',
    },
    invitee: {
      uri: INVITEE_URI,
      email: ' Client@Example.COM ',
      name: '  Jane Doe  ',
      cancel_url: 'https://calendly.com/cancellations/cancel-token',
      reschedule_url: 'https://calendly.com/reschedulings/reschedule-token',
    },
  },
};

const createdBody = JSON.stringify(createdPayload);

const canceledPayload: CalendlyWebhookPayload = {
  event: 'invitee.canceled',
  payload: {
    event: {
      uri: EVENT_URI,
      name: 'Consultation',
      start_time: '2026-11-10T15:00:00.000000Z',
      end_time: '2026-11-10T15:30:00.000000Z',
    },
    invitee: {
      uri: INVITEE_URI,
      email: 'client@example.com',
      name: 'Jane Doe',
    },
    cancellation: { reason: 'Schedule conflict' },
  },
};

function buildUpsert(payload: CalendlyWebhookPayload) {
  const event = classifyCalendlyEvent(payload);
  const embedded = event.embeddedEventData;
  const details = embedded
    ? {
        name: embedded.name,
        startsAt: asTimestamp(embedded.startTime),
        endsAt: asTimestamp(embedded.endTime),
      }
    : { name: null, startsAt: null, endsAt: null };
  return buildCalendlyBookingUpsert(event, details);
}

function applyUpsert(
  store: Map<string, CalendlyBookingUpsertArgs>,
  args: CalendlyBookingUpsertArgs,
) {
  const existing = store.get(args.p_invitee_uri);
  store.set(args.p_invitee_uri, {
    ...args,
    p_invitee_email: args.p_invitee_email ?? existing?.p_invitee_email ?? null,
    p_invitee_name: args.p_invitee_name ?? existing?.p_invitee_name ?? null,
    p_event_name: args.p_event_name || existing?.p_event_name || 'Calendly meeting',
    p_starts_at: args.p_starts_at ?? existing?.p_starts_at ?? null,
    p_ends_at: args.p_ends_at ?? existing?.p_ends_at ?? null,
    p_cancel_url: args.p_status === 'canceled'
      ? null
      : args.p_cancel_url ?? existing?.p_cancel_url ?? null,
    p_reschedule_url: args.p_status === 'canceled'
      ? null
      : args.p_reschedule_url ?? existing?.p_reschedule_url ?? null,
  });
}

describe('Calendly signature verification', () => {
  it('accepts a valid signature', async () => {
    const result = await verify(createdBody, `t=${NOW},v1=${sign(createdBody, NOW)}`);

    expect(result).toMatchObject({
      valid: true,
      reason: 'valid',
      headerPresent: true,
      timestamp: NOW,
      signatureCount: 1,
    });
  });

  it('rejects an incorrect signing key', async () => {
    const result = await verify(
      createdBody,
      `t=${NOW},v1=${sign(createdBody, NOW)}`,
      { key: 'different-test-signing-key' },
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('mismatch');
  });

  it('rejects a modified request body', async () => {
    const signature = sign(createdBody, NOW);
    const modifiedBody = createdBody.replace('Jane Doe', 'John Doe');
    const result = await verify(modifiedBody, `t=${NOW},v1=${signature}`);

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('mismatch');
  });

  it('rejects an incorrect signature', async () => {
    const result = await verify(createdBody, `t=${NOW},v1=${'0'.repeat(64)}`);

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('mismatch');
  });

  it('rejects a missing signature header', async () => {
    const result = await verify(createdBody, null);

    expect(result).toMatchObject({
      valid: false,
      reason: 'missing_header',
      headerPresent: false,
    });
  });

  it('rejects a header missing the timestamp or signature field', async () => {
    const signature = sign(createdBody, NOW);
    const missingTimestamp = await verify(createdBody, `v1=${signature}`);
    const missingSignature = await verify(createdBody, `t=${NOW}`);

    expect(missingTimestamp.reason).toBe('invalid_header');
    expect(missingSignature.reason).toBe('invalid_header');
  });

  it('rejects an expired timestamp', async () => {
    const expiredAt = NOW - MAX_SIGNATURE_AGE_SECONDS - 1;
    const result = await verify(
      createdBody,
      `t=${expiredAt},v1=${sign(createdBody, expiredAt)}`,
    );

    expect(result.valid).toBe(false);
    expect(result.reason).toBe('stale');
  });

  it('rejects a timestamp too far in the future', async () => {
    const futureAt = NOW + MAX_SIGNATURE_AGE_SECONDS + 1;
    const result = await verify(
      createdBody,
      `t=${futureAt},v1=${sign(createdBody, futureAt)}`,
    );

    expect(result.reason).toBe('stale');
  });

  it('accepts any matching v1 value when multiple are present', async () => {
    const result = await verify(
      createdBody,
      `t=${NOW},v1=${'a'.repeat(64)},v1=${sign(createdBody, NOW)}`,
    );

    expect(result).toMatchObject({ valid: true, signatureCount: 2 });
  });

  it('rejects when no signing key is configured', async () => {
    const result = await verify(createdBody, `t=${NOW},v1=${sign(createdBody, NOW)}`, {
      key: '',
    });

    expect(result.reason).toBe('not_configured');
  });

  it('returns HTTP 400 semantics for invalid JSON only after a valid signature', async () => {
    const invalidJson = 'this is not json';
    const result = await verify(
      invalidJson,
      `t=${NOW},v1=${sign(invalidJson, NOW)}`,
    );

    expect(result.valid).toBe(true);
    expect(decodeCalendlyPayload(encoder.encode(invalidJson)).ok).toBe(false);
  });

  it('rejects invalid JSON when the signature does not match', async () => {
    const invalidJson = 'this is not json';
    const result = await verify(invalidJson, `t=${NOW},v1=${'b'.repeat(64)}`);

    expect(result.valid).toBe(false);
  });
});

describe('Calendly booking synchronization', () => {
  it('maps invitee.created to a scheduled upsert', () => {
    const result = buildUpsert(createdPayload);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.args).toMatchObject({
      p_event_uri: EVENT_URI,
      p_invitee_uri: INVITEE_URI,
      p_invitee_email: 'client@example.com',
      p_invitee_name: 'Jane Doe',
      p_event_name: 'Consultation',
      p_starts_at: '2026-11-10T15:00:00.000Z',
      p_ends_at: '2026-11-10T15:30:00.000Z',
      p_status: 'scheduled',
      p_cancellation_reason: null,
      p_cancel_url: 'https://calendly.com/cancellations/cancel-token',
      p_reschedule_url: 'https://calendly.com/reschedulings/reschedule-token',
    });
  });

  it('stores a video join URL while leaving phone fields nullable', () => {
    const result = buildUpsert({
      event: 'invitee.created',
      payload: {
        event: EVENT_URI,
        uri: INVITEE_URI,
        email: 'client@example.com',
        scheduled_event: {
          uri: EVENT_URI,
          name: 'Video consultation',
          location: { kind: 'google_conference', join_url: 'https://meet.google.com/abc-defg-hij' },
        },
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.args).toMatchObject({
      p_meeting_location_type: 'google_conference',
      p_meeting_join_url: 'https://meet.google.com/abc-defg-hij',
      p_invitee_phone: null,
      p_meeting_location_details: null,
    });
  });

  it('stores a phone number for a call booking while leaving join URL nullable', () => {
    const result = buildUpsert({
      event: 'invitee.created',
      payload: {
        event: EVENT_URI,
        uri: INVITEE_URI,
        email: 'client@example.com',
        scheduled_event: {
          uri: EVENT_URI,
          name: 'Phone consultation',
          location: { kind: 'outbound_call', location: '+1 555 010 2000' },
        },
      },
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.args).toMatchObject({
      p_meeting_location_type: 'outbound_call',
      p_meeting_join_url: null,
      p_invitee_phone: '+1 555 010 2000',
      p_meeting_location_details: null,
    });
  });

  it('maps Calendly flat reschedule payload fields to the replacement booking', () => {
    const matterId = '33333333-3333-4333-8333-333333333333';
    const oldInviteeUri = `${EVENT_URI}/invitees/00000000-0000-4000-8000-000000000000`;
    const replacementInviteeUri = `${EVENT_URI}/invitees/44444444-4444-4444-8444-444444444444`;
    const rescheduledPayload: CalendlyWebhookPayload = {
      event: 'invitee.created',
      payload: {
        cancel_url: 'https://calendly.com/cancellations/new-token',
        email: 'client@example.com',
        event: EVENT_URI,
        name: 'Jane Doe',
        old_invitee: oldInviteeUri,
        reschedule_url: 'https://calendly.com/reschedulings/new-token',
        scheduled_event: {
          uri: EVENT_URI,
          name: 'Replacement consultation',
          start_time: '2026-11-12T15:00:00.000000Z',
          end_time: '2026-11-12T15:30:00.000000Z',
        },
        tracking: { utm_content: matterId },
        uri: replacementInviteeUri,
      },
    };

    const result = buildUpsert(rescheduledPayload);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.args).toMatchObject({
      p_invitee_uri: replacementInviteeUri,
      p_old_invitee_uri: oldInviteeUri,
      p_matter_id: matterId,
      p_event_name: 'Replacement consultation',
      p_starts_at: '2026-11-12T15:00:00.000Z',
      p_ends_at: '2026-11-12T15:30:00.000Z',
      p_cancel_url: 'https://calendly.com/cancellations/new-token',
      p_reschedule_url: 'https://calendly.com/reschedulings/new-token',
    });
  });

  it('maps invitee.canceled to a canceled upsert', () => {
    const result = buildUpsert(canceledPayload);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.args).toMatchObject({
      p_invitee_uri: INVITEE_URI,
      p_status: 'canceled',
      p_cancellation_reason: 'Schedule conflict',
      p_cancel_url: null,
      p_reschedule_url: null,
    });
  });

  it('does not persist invitee action links outside Calendly', () => {
    const unsafePayload: CalendlyWebhookPayload = {
      ...createdPayload,
      payload: {
        ...createdPayload.payload,
        invitee: {
          ...createdPayload.payload?.invitee,
          cancel_url: 'https://calendly.com.attacker.test/cancel',
          reschedule_url: 'http://calendly.com/reschedule',
        },
      },
    };

    const result = buildUpsert(unsafePayload);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.args.p_cancel_url).toBeNull();
    expect(result.args.p_reschedule_url).toBeNull();
  });

  it('handles duplicate deliveries without creating a duplicate booking', () => {
    const created = buildUpsert(createdPayload);
    const canceled = buildUpsert(canceledPayload);
    expect(created.ok).toBe(true);
    expect(canceled.ok).toBe(true);
    if (!created.ok || !canceled.ok) return;

    const store = new Map<string, CalendlyBookingUpsertArgs>();
    applyUpsert(store, created.args);
    applyUpsert(store, created.args);

    expect(store.size).toBe(1);
    expect(store.get(INVITEE_URI)?.p_status).toBe('scheduled');

    applyUpsert(store, canceled.args);

    expect(store.size).toBe(1);
    expect(store.get(INVITEE_URI)?.p_status).toBe('canceled');
    expect(store.get(INVITEE_URI)?.p_cancellation_reason).toBe(
      'Schedule conflict',
    );
  });

  it('rejects a scheduled event without an invitee email', () => {
    const withoutEmail: CalendlyWebhookPayload = {
      ...createdPayload,
      payload: {
        ...createdPayload.payload,
        invitee: {
          uri: INVITEE_URI,
          name: 'Jane Doe',
        },
      },
    };

    const result = buildUpsert(withoutEmail);
    expect(result).toEqual({
      ok: false,
      reason: 'incomplete_scheduled_event',
    });
  });
});

describe('Calendly webhook HTTP handler', () => {
  const silentLogger = {
    info: () => {},
    warn: () => {},
    error: () => {},
  };

  function request(
    body: string | undefined,
    header: string | null | undefined,
    method = 'POST',
  ) {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (header !== null && header !== undefined) {
      headers['Calendly-Webhook-Signature'] = header;
    }
    return new Request(
      'https://example.test/functions/v1/calendly-webhook',
      { method, headers, body },
    );
  }

  function createDeps(
    store = new Map<string, CalendlyBookingUpsertArgs>(),
    fetchEventDetails: (
      eventUri: string,
    ) => Promise<
      { name: string | null; startsAt: string | null; endsAt: string | null }
    > = async () => ({ name: null, startsAt: null, endsAt: null }),
  ) {
    return {
      store,
      deps: {
        signingKey: SIGNING_KEY,
        fetchEventDetails,
        upsertBooking: async (args: CalendlyBookingUpsertArgs) => {
          applyUpsert(store, args);
          return { error: null };
        },
        logger: silentLogger,
      },
    };
  }

  function signedHeader(
    body: string,
    timestamp = Math.floor(Date.now() / 1000),
  ) {
    return `t=${timestamp},v1=${sign(body, timestamp)}`;
  }

  it('accepts a valid invitee.created and upserts the booking', async () => {
    const { deps, store } = createDeps();
    const response = await handleCalendlyWebhook(
      request(createdBody, signedHeader(createdBody)),
      deps,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(store.size).toBe(1);
    expect(store.get(INVITEE_URI)?.p_status).toBe('scheduled');
  });

  it('acknowledges bookings rejected because the matter already has a completed meeting', async () => {
    const { deps } = createDeps();
    const lockedDeps = {
      ...deps,
      upsertBooking: async () => ({
        error: {
          code: 'PT409',
          message: 'This matter already has a completed Calendly meeting.',
        },
      }),
    };
    const response = await handleCalendlyWebhook(
      request(createdBody, signedHeader(createdBody)),
      lockedDeps,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      ignored: 'matter_meeting_completed',
    });
  });

  it('accepts a valid invitee.canceled and updates the booking status', async () => {
    const { deps, store } = createDeps();
    await handleCalendlyWebhook(
      request(createdBody, signedHeader(createdBody)),
      deps,
    );

    const canceledBody = JSON.stringify(canceledPayload);
    const response = await handleCalendlyWebhook(
      request(canceledBody, signedHeader(canceledBody)),
      deps,
    );

    expect(response.status).toBe(200);
    expect(store.size).toBe(1);
    expect(store.get(INVITEE_URI)?.p_status).toBe('canceled');
  });

  it('handles duplicate delivery without creating duplicate bookings', async () => {
    const { deps, store } = createDeps();
    const header = signedHeader(createdBody);

    const first = await handleCalendlyWebhook(request(createdBody, header), deps);
    const second = await handleCalendlyWebhook(request(createdBody, header), deps);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(store.size).toBe(1);
  });

  it('returns HTTP 400 for invalid JSON with a valid signature', async () => {
    const invalidJson = 'this is not json';
    const { deps } = createDeps();
    const response = await handleCalendlyWebhook(
      request(invalidJson, signedHeader(invalidJson)),
      deps,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'invalid_json' });
  });

  it('returns HTTP 401 when the signature header is missing', async () => {
    const { deps, store } = createDeps();
    const response = await handleCalendlyWebhook(request(createdBody, null), deps);

    expect(response.status).toBe(401);
    expect(store.size).toBe(0);
  });

  it('returns HTTP 401 when the signing key does not match', async () => {
    const { deps, store } = createDeps();
    const response = await handleCalendlyWebhook(
      request(createdBody, signedHeader(createdBody)),
      { ...deps, signingKey: 'different-test-signing-key' },
    );

    expect(response.status).toBe(401);
    expect(store.size).toBe(0);
  });

  it('returns HTTP 405 for non-POST methods', async () => {
    const { deps } = createDeps();
    const response = await handleCalendlyWebhook(
      request(undefined, null, 'GET'),
      deps,
    );

    expect(response.status).toBe(405);
  });

  it('uses the PAT event-detail lookup when the payload has only an event URI', async () => {
    const payload: CalendlyWebhookPayload = {
      event: 'invitee.created',
      payload: {
        event: EVENT_URI,
        invitee: {
          uri: INVITEE_URI,
          email: 'client@example.com',
          name: 'Jane Doe',
        },
      },
    };
    const body = JSON.stringify(payload);
    const lookedUp: string[] = [];
    const { deps, store } = createDeps(
      undefined,
      async (eventUri) => {
        lookedUp.push(eventUri);
        return {
          name: 'Looked up meeting',
          startsAt: '2026-11-10T15:00:00.000Z',
          endsAt: '2026-11-10T15:30:00.000Z',
        };
      },
    );

    const response = await handleCalendlyWebhook(
      request(body, signedHeader(body)),
      deps,
    );

    expect(response.status).toBe(200);
    expect(lookedUp).toEqual([EVENT_URI]);
    expect(store.get(INVITEE_URI)?.p_event_name).toBe('Looked up meeting');
  });
});
