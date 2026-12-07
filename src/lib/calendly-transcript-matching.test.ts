import { describe, expect, it } from 'vitest';
import { matchCalendlyBooking } from '../../supabase/functions/_shared/calendly-notetaker-matching';

const eventUri = 'https://api.calendly.com/scheduled_events/FAKEEVENT123';

function booking(id: string, inviteeEmail: string) {
  return {
    id,
    calendly_event_uri: eventUri,
    matter_id: `fake-matter-${id}`,
    client_id: `fake-client-${id}`,
    invitee_email: inviteeEmail,
    event_name: 'Fictional Live Genie appointment',
  };
}

describe('Calendly transcript booking matching', () => {
  it('links the fictional invitee to the matching case when an event has multiple invitees', () => {
    const invitee = booking('case-a', 'client-a@example.test');
    const otherInvitee = booking('case-b', 'client-b@example.test');

    expect(matchCalendlyBooking(
      [invitee, otherInvitee],
      [
        { host: true, user_email: 'specialist@example.test' },
        { host: false, user_email: 'CLIENT-A@example.test' },
      ],
    )).toEqual(invitee);
  });

  it('leaves the transcript unmatched when the attendee does not identify exactly one case', () => {
    const first = booking('case-a', 'client-a@example.test');
    const second = booking('case-b', 'client-b@example.test');

    expect(matchCalendlyBooking(
      [first, second],
      [{ host: false, user_email: 'unrecognized@example.test' }],
    )).toBeNull();
  });

  it('does not link a single booking when the visible attendee conflicts', () => {
    const candidate = booking('case-a', 'client-a@example.test');

    expect(matchCalendlyBooking(
      [candidate],
      [{ host: false, user_email: 'someone-else@example.test' }],
    )).toBeNull();
  });
});
