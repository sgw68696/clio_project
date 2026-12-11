import { supabase } from '@/lib/supabase';
import type { ServiceTier } from '@/lib/service-tier';

export interface CalendlySchedulingUrls {
  thirtyMinute: string;
  sixtyMinute: string;
  signature: string;
}

export function getCalendlySchedulingUrl(
  tier: ServiceTier | null,
  urls: CalendlySchedulingUrls,
): string {
  if (tier === 'Essential') return urls.thirtyMinute;
  if (tier === 'Plus') return urls.sixtyMinute;
  if (tier === 'Signature') return urls.signature;
  return '';
}

export function addCalendlyMatterTracking(urlValue: string, matterId: string): string {
  const url = new URL(urlValue);
  url.searchParams.set('utm_content', matterId);
  return url.toString();
}

export function isValidCalendlySchedulingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'calendly.com' || url.hostname.endsWith('.calendly.com'))
    );
  } catch {
    return false;
  }
}

export interface CalendlyBooking {
  id: string;
  client_id: string | null;
  matter_id: string | null;
  calendly_event_uri: string;
  calendly_invitee_uri: string;
  invitee_email: string | null;
  invitee_name: string | null;
  event_name: string;
  starts_at: string | null;
  ends_at: string | null;
  status: 'scheduled' | 'canceled' | 'completed';
  cancellation_reason: string | null;
  cancel_url: string | null;
  reschedule_url: string | null;
  meeting_location_type: string | null;
  meeting_join_url: string | null;
  invitee_phone: string | null;
  meeting_location_details: string | null;
  created_at: string;
  updated_at: string;
}

export function isValidCalendlyActionUrl(value: string | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'calendly.com' || url.hostname.endsWith('.calendly.com')) &&
      !url.username &&
      !url.password &&
      !url.port
    );
  } catch {
    return false;
  }
}

export interface ClientCalendlyBookingState {
  latestBooking: CalendlyBooking | null;
  activeBooking: CalendlyBooking | null;
  historyBookings: CalendlyBooking[];
}

export function getCompletedCalendlyBookingForMatter(
  bookings: Array<Pick<CalendlyBooking, 'id' | 'matter_id' | 'status' | 'starts_at'>>,
  matterId: string | null,
): Pick<CalendlyBooking, 'id' | 'matter_id' | 'status' | 'starts_at'> | null {
  if (!matterId) return null;
  return bookings.find((booking) =>
    booking.matter_id === matterId && booking.status === 'completed',
  ) ?? null;
}

export function hasCalendlyBookingEnded(
  booking: Pick<CalendlyBooking, 'status' | 'starts_at' | 'ends_at'>,
  now = Date.now(),
): boolean {
  if (booking.status === 'completed') return true;
  if (booking.status !== 'scheduled') return false;
  const end = booking.ends_at ?? booking.starts_at;
  if (!end) return false;
  const endTime = new Date(end).getTime();
  return Number.isFinite(endTime) && endTime <= now;
}

export function canManuallyCompleteCalendlyBooking(
  booking: Pick<CalendlyBooking, 'status' | 'starts_at' | 'ends_at'>,
  now = Date.now(),
): boolean {
  return booking.status === 'scheduled' && hasCalendlyBookingEnded(booking, now);
}

export async function completeCalendlyBooking(bookingId: string): Promise<void> {
  const { error } = await supabase.rpc('complete_calendly_booking', {
    p_booking_id: bookingId,
  });
  if (error) throw error;
}

export async function fetchClientCalendlyBookingState(
  clientId: string,
  matterId: string,
): Promise<ClientCalendlyBookingState> {
  const [matterLatestResult, matterActiveResult, legacyActiveResult, historyResult] = await Promise.all([
    supabase
      .from('calendly_bookings')
      .select('*')
      .eq('matter_id', matterId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('calendly_bookings')
      .select('*')
      .eq('matter_id', matterId)
      .eq('status', 'scheduled')
      .order('created_at', { ascending: false }),
    // Older bookings may not have a matter association. Keep one visible as
    // a blocker until it is canceled rather than letting the client double-book.
    supabase
      .from('calendly_bookings')
      .select('*')
      .eq('client_id', clientId)
      .is('matter_id', null)
      .eq('status', 'scheduled')
      .order('created_at', { ascending: false }),
    supabase
      .from('calendly_bookings')
      .select('*')
      .or(`matter_id.eq.${matterId},matter_id.is.null,client_id.eq.${clientId}`)
      .order('created_at', { ascending: false }),
  ]);

  if (matterLatestResult.error) throw matterLatestResult.error;
  if (matterActiveResult.error) throw matterActiveResult.error;
  if (legacyActiveResult.error) throw legacyActiveResult.error;
  if (historyResult.error) throw historyResult.error;

  const matterActives = (matterActiveResult.data ?? []) as CalendlyBooking[];
  const legacyActives = (legacyActiveResult.data ?? []) as CalendlyBooking[];
  const activeBooking = [...matterActives, ...legacyActives]
    .filter((booking) => !hasCalendlyBookingEnded(booking))
    .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ?? null;
  const matterLatest = (matterLatestResult.data as CalendlyBooking | null) ?? null;
  const historyBookings = ((historyResult.data ?? []) as CalendlyBooking[])
    .filter((booking) =>
      booking.client_id === clientId ||
      booking.matter_id === matterId ||
      booking.matter_id === null
    );

  return {
    latestBooking: activeBooking ?? matterLatest,
    activeBooking,
    historyBookings,
  };
}

export async function fetchAdminCalendlyBookings(): Promise<CalendlyBooking[]> {
  const { data, error } = await supabase
    .from('calendly_bookings')
    .select('*')
    .order('starts_at', { ascending: false, nullsFirst: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as CalendlyBooking[];
}

/** Bookings for cases assigned to this staff user; RLS scopes both reads. */
export async function fetchMyAssignedCalendlyBookings(
  userId: string,
  roles: Array<'intake_agent' | 'approver'>,
): Promise<CalendlyBooking[]> {
  if (roles.length === 0) return [];
  const { data: assignments, error: assignmentError } = await supabase
    .from('case_assignments')
    .select('matter_id')
    .eq('user_id', userId)
    .in('role', roles)
    .eq('is_active', true);
  if (assignmentError) throw assignmentError;

  const matterIds = Array.from(new Set((assignments ?? []).map((row) => row.matter_id).filter(Boolean)));
  if (matterIds.length === 0) return [];

  const { data, error } = await supabase
    .from('calendly_bookings')
    .select('*')
    .in('matter_id', matterIds)
    .order('starts_at', { ascending: true, nullsFirst: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as CalendlyBooking[];
}

export async function fetchMyIntakeCalendlyBookings(userId: string): Promise<CalendlyBooking[]> {
  return fetchMyAssignedCalendlyBookings(userId, ['intake_agent']);
}

export async function fetchAdminClientCalendlyBookings(clientId: string): Promise<CalendlyBooking[]> {
  const { data, error } = await supabase
    .from('calendly_bookings')
    .select('*')
    .eq('client_id', clientId)
    .order('starts_at', { ascending: false, nullsFirst: false });

  if (error) throw error;
  return (data ?? []) as CalendlyBooking[];
}
