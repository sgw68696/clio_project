import { describe, expect, it } from 'vitest';
import {
  canManuallyCompleteCalendlyBooking,
  getCompletedCalendlyBookingForMatter,
  hasCalendlyBookingEnded,
  getCalendlySchedulingUrl,
  isValidCalendlyActionUrl,
  isValidCalendlySchedulingUrl,
} from './calendly-bookings';
import type { CalendlyBooking, CalendlySchedulingUrls } from './calendly-bookings';

const urls: CalendlySchedulingUrls = {
  thirtyMinute: 'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone-1',
  sixtyMinute: 'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone',
  signature: 'https://calendly.com/client/3hour',
};

describe('getCalendlySchedulingUrl', () => {
  it('uses the confirmed 30-minute event for Essential', () => {
    expect(getCalendlySchedulingUrl('Essential', urls)).toBe(
      'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone-1',
    );
  });

  it('uses the confirmed 60-minute event for Plus', () => {
    expect(getCalendlySchedulingUrl('Plus', urls)).toBe(urls.sixtyMinute);
    expect(urls.sixtyMinute).toBe(
      'https://calendly.com/thelegaldocumentgenie-info/intake-meeting-clone',
    );
  });

  it('uses the three-hour event for Signature', () => {
    expect(getCalendlySchedulingUrl('Signature', urls)).toBe(urls.signature);
  });

  it('does not select an event for an unknown tier', () => {
    expect(getCalendlySchedulingUrl(null, urls)).toBe('');
  });

  it('preserves missing Signature configuration for the existing help message', () => {
    expect(getCalendlySchedulingUrl('Signature', { ...urls, signature: '' })).toBe('');
  });
});

describe('isValidCalendlySchedulingUrl', () => {
  it('accepts HTTPS Calendly event URLs', () => {
    expect(isValidCalendlySchedulingUrl('https://calendly.com/team/consultation')).toBe(true);
    expect(isValidCalendlySchedulingUrl('https://team.calendly.com/consultation')).toBe(true);
  });

  it('rejects insecure, malformed, and lookalike URLs', () => {
    expect(isValidCalendlySchedulingUrl('http://calendly.com/team/consultation')).toBe(false);
    expect(isValidCalendlySchedulingUrl('https://calendly.com.attacker.test/event')).toBe(false);
    expect(isValidCalendlySchedulingUrl('https://example.com/event')).toBe(false);
    expect(isValidCalendlySchedulingUrl('not-a-url')).toBe(false);
  });
});

describe('isValidCalendlyActionUrl', () => {
  it('accepts secure Calendly invitee action links', () => {
    expect(
      isValidCalendlyActionUrl('https://calendly.com/cancellations/abc123'),
    ).toBe(true);
    expect(
      isValidCalendlyActionUrl('https://team.calendly.com/reschedule/abc123'),
    ).toBe(true);
  });

  it('rejects non-Calendly and unsafe URLs', () => {
    expect(isValidCalendlyActionUrl(null)).toBe(false);
    expect(isValidCalendlyActionUrl('http://calendly.com/cancel/abc')).toBe(false);
    expect(isValidCalendlyActionUrl('https://calendly.com.attacker.test/cancel')).toBe(false);
    expect(isValidCalendlyActionUrl('https://user@calendly.com/cancel')).toBe(false);
    expect(isValidCalendlyActionUrl('https://calendly.com:8443/cancel')).toBe(false);
  });
});

describe('hasCalendlyBookingEnded', () => {
  const now = Date.parse('2026-11-18T15:00:00.000Z');

  it('uses the meeting end time when available', () => {
    expect(hasCalendlyBookingEnded({
      status: 'scheduled',
      starts_at: '2026-11-18T14:00:00.000Z',
      ends_at: '2026-11-18T15:30:00.000Z',
    }, now)).toBe(false);
    expect(hasCalendlyBookingEnded({
      status: 'scheduled',
      starts_at: '2026-11-18T13:00:00.000Z',
      ends_at: '2026-11-18T14:00:00.000Z',
    }, now)).toBe(true);
  });

  it('falls back to start time and keeps unknown dates blocking', () => {
    expect(hasCalendlyBookingEnded({
      status: 'scheduled',
      starts_at: '2026-11-18T14:00:00.000Z',
      ends_at: null,
    }, now)).toBe(true);
    expect(hasCalendlyBookingEnded({
      status: 'scheduled',
      starts_at: null,
      ends_at: null,
    }, now)).toBe(false);
  });

  it('treats completed rows as ended regardless of timestamps', () => {
    expect(hasCalendlyBookingEnded({
      status: 'completed',
      starts_at: null,
      ends_at: null,
    }, now)).toBe(true);
  });
});

describe('canManuallyCompleteCalendlyBooking', () => {
  const now = Date.parse('2026-11-18T15:00:00.000Z');

  it('allows only scheduled bookings whose end time has passed', () => {
    expect(canManuallyCompleteCalendlyBooking({
      status: 'scheduled',
      starts_at: '2026-11-18T14:00:00.000Z',
      ends_at: '2026-11-18T14:30:00.000Z',
    }, now)).toBe(true);
    expect(canManuallyCompleteCalendlyBooking({
      status: 'scheduled',
      starts_at: '2026-11-18T14:00:00.000Z',
      ends_at: '2026-11-18T15:30:00.000Z',
    }, now)).toBe(false);
  });

  it('does not allow canceled, completed, or undated bookings', () => {
    for (const status of ['canceled', 'completed'] as const) {
      expect(canManuallyCompleteCalendlyBooking({
        status,
        starts_at: '2026-11-18T14:00:00.000Z',
        ends_at: '2026-11-18T14:30:00.000Z',
      }, now)).toBe(false);
    }
    expect(canManuallyCompleteCalendlyBooking({
      status: 'scheduled',
      starts_at: null,
      ends_at: null,
    }, now)).toBe(false);
  });
});

describe('getCompletedCalendlyBookingForMatter', () => {
  const bookings = [
    {
      id: 'completed-other-matter',
      matter_id: 'matter-2',
      status: 'completed',
      starts_at: null,
    },
    {
      id: 'completed-this-matter',
      matter_id: 'matter-1',
      status: 'completed',
      starts_at: null,
    },
    {
      id: 'scheduled-this-matter',
      matter_id: 'matter-1',
      status: 'scheduled',
      starts_at: null,
    },
  ] satisfies Array<Pick<CalendlyBooking, 'id' | 'matter_id' | 'status' | 'starts_at'>>;

  it('finds a completed booking only for the selected matter', () => {
    expect(getCompletedCalendlyBookingForMatter(bookings, 'matter-1')?.id)
      .toBe('completed-this-matter');
    expect(getCompletedCalendlyBookingForMatter(bookings, 'matter-3')).toBeNull();
    expect(getCompletedCalendlyBookingForMatter(bookings, null)).toBeNull();
  });
});
