export interface CalendlyMeetingAttendee {
  host?: boolean;
  user_email?: string | null;
}

export interface CalendlyBookingCandidate {
  id: string;
  calendly_event_uri: string;
  matter_id: string | null;
  client_id: string | null;
  invitee_email: string | null;
  event_name: string;
}

function normalizeEmail(value: string | null | undefined): string | null {
  return value?.trim().toLowerCase() || null;
}

/** Return a booking only when the scheduled event and attendee identify one case. */
export function matchCalendlyBooking(
  bookings: CalendlyBookingCandidate[],
  attendees: CalendlyMeetingAttendee[] | null | undefined,
): CalendlyBookingCandidate | null {
  const nonHostEmails = (attendees ?? [])
    .filter((attendee) => attendee.host !== true)
    .map((attendee) => normalizeEmail(attendee.user_email))
    .filter((email): email is string => Boolean(email));

  if (bookings.length === 1) {
    const candidate = bookings[0];
    const inviteeEmail = normalizeEmail(candidate.invitee_email);
    if (nonHostEmails.length === 0) return candidate;
    return inviteeEmail && nonHostEmails.includes(inviteeEmail) ? candidate : null;
  }

  if (bookings.length > 1) {
    const matches = bookings.filter((candidate) => {
      const inviteeEmail = normalizeEmail(candidate.invitee_email);
      return Boolean(inviteeEmail && nonHostEmails.includes(inviteeEmail));
    });
    if (matches.length === 1) return matches[0];
  }

  return null;
}
