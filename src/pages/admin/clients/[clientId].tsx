import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock3, FileCheck2, Loader2 } from 'lucide-react';
import {
  fetchAdminClientCalendlyBookings,
  type CalendlyBooking,
} from '@/lib/calendly-bookings';
import CompleteMeetingButton from '../meetings/CompleteMeetingButton';
import {
  fetchAdminClientLdaAgreementAcceptances,
  type LdaAgreementAcceptance,
} from '@/lib/lda-agreements';
import type { AdminMatterRecord } from '@/lib/admin-journey-actions';
import { getServiceTierDisplayName, normalizeServiceTier } from '@/lib/service-tier';
import { useAdminData } from '../context/AdminDataContext';

type MeetingGroup = 'ongoing' | 'scheduled' | 'past';

function formatDate(value: string | null): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString(undefined, {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
        hour: 'numeric', minute: '2-digit',
      });
}

function meetingGroup(booking: CalendlyBooking, now: number): MeetingGroup {
  if (booking.status !== 'scheduled') return 'past';
  const start = booking.starts_at ? new Date(booking.starts_at).getTime() : Number.NaN;
  const end = booking.ends_at ? new Date(booking.ends_at).getTime() : start;
  if (Number.isFinite(start) && start <= now && Number.isFinite(end) && end >= now) return 'ongoing';
  if (!Number.isFinite(start) || start > now) return 'scheduled';
  return 'past';
}

const statusClasses: Record<MeetingGroup, string> = {
  ongoing: 'bg-blue-50 text-blue-700',
  scheduled: 'bg-emerald-50 text-emerald-700',
  past: 'bg-gray-100 text-gray-600',
};

const groupLabels: Record<MeetingGroup, string> = {
  ongoing: 'Ongoing',
  scheduled: 'Scheduled',
  past: 'Past history',
};

function clientName(matter: AdminMatterRecord): string {
  const client = matter.clients;
  if (!client) return 'Client';
  if (client.display_name?.trim()) return client.display_name;
  const name = [client.first_name, client.last_name].filter(Boolean).join(' ').trim();
  return name || client.email || 'Client';
}

export default function AdminClientDetails() {
  const { clientId } = useParams<{ clientId: string }>();
  const { clients, journey } = useAdminData();
  const [meetings, setMeetings] = useState<CalendlyBooking[]>([]);
  const [meetingsLoading, setMeetingsLoading] = useState(true);
  const [meetingsError, setMeetingsError] = useState<string | null>(null);
  const [agreements, setAgreements] = useState<LdaAgreementAcceptance[]>([]);
  const [agreementsLoading, setAgreementsLoading] = useState(true);
  const [agreementsError, setAgreementsError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    if (!clientId) return;
    setMeetingsLoading(true);
    setMeetingsError(null);
    void fetchAdminClientCalendlyBookings(clientId)
      .then((rows) => { if (active) setMeetings(rows); })
      .catch(() => { if (active) setMeetingsError('Could not load this client’s meeting history.'); })
      .finally(() => { if (active) setMeetingsLoading(false); });
    return () => { active = false; };
  }, [clientId]);

  useEffect(() => {
    let active = true;
    if (!clientId) return;
    setAgreementsLoading(true);
    setAgreementsError(null);
    void fetchAdminClientLdaAgreementAcceptances(clientId)
      .then((rows) => { if (active) setAgreements(rows); })
      .catch(() => { if (active) setAgreementsError('Could not load this client’s agreement history.'); })
      .finally(() => { if (active) setAgreementsLoading(false); });
    return () => { active = false; };
  }, [clientId]);

  const client = clients.data?.rows.find((row) => row.userId === clientId) ?? null;
  const matters = useMemo(
    () => (journey.data?.matters ?? []).filter((matter) => matter.clients?.user_id === clientId),
    [journey.data?.matters, clientId],
  );
  const groupedMeetings = useMemo(() => ({
    ongoing: meetings.filter((meeting) => meetingGroup(meeting, now) === 'ongoing'),
    scheduled: meetings.filter((meeting) => meetingGroup(meeting, now) === 'scheduled'),
    past: meetings.filter((meeting) => meetingGroup(meeting, now) === 'past'),
  }), [meetings, now]);

  if ((clients.loading && !clients.data) || (journey.loading && !journey.data)) {
    return <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading client details...</div>;
  }

  if (!client) {
    return (
      <div className="flex flex-col gap-4">
        <Link to="/admin/clients" className="inline-flex items-center gap-2 text-sm font-bold text-[#009ab8]"><ArrowLeft className="h-4 w-4" />Back to clients</Link>
        <p className="rounded-xl border border-gray-100 bg-white p-8 text-center text-sm text-gray-500">{clients.data?.error ?? 'Client not found.'}</p>
      </div>
    );
  }

  function formatDateWithTimeZone(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Date unavailable'
      : date.toLocaleString(undefined, {
          weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
          hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
        });
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <Link to="/admin/clients" className="inline-flex w-fit items-center gap-2 text-xs font-bold text-[#009ab8] hover:text-[#007a94]"><ArrowLeft className="h-3.5 w-3.5" />Back to clients</Link>

      <section className="rounded-2xl bg-gradient-to-br from-gray-950 via-gray-900 to-[#064e5e] p-5 text-white shadow-lg sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-[#00cfff] text-lg font-black text-gray-950">{client.name.charAt(0).toUpperCase()}</span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-black">{client.name}</h1>
              <p className="mt-1 truncate text-sm text-gray-300">{client.email}</p>
              <p className="mt-1 text-sm text-gray-300">{client.phone || 'Phone unavailable'}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{client.currentStage ?? client.stage ?? 'No journey stage'}</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{client.matterCount} matter{client.matterCount === 1 ? '' : 's'}</span>
            {client.tier && <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold">{getServiceTierDisplayName(normalizeServiceTier(client.tier) ?? client.tier)}</span>}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
          <CalendarDays className="h-4 w-4 text-[#009ab8]" />
          <div>
            <h2 className="text-sm font-black text-gray-900">Client meetings</h2>
            <p className="text-xs text-gray-500">Upcoming appointments and complete booking history.</p>
          </div>
        </div>
        {meetingsLoading ? (
          <div className="px-5 py-10 text-center text-sm text-gray-400"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading meetings...</div>
        ) : meetingsError ? (
          <p className="px-5 py-8 text-center text-sm text-red-600">{meetingsError}</p>
        ) : meetings.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No meetings recorded for this client.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {(['ongoing', 'scheduled', 'past'] as const).map((group) => (
              <div key={group}>
                <h3 className="bg-gray-50 px-5 py-2.5 text-xs font-black uppercase tracking-wide text-gray-500">{groupLabels[group]} <span className="ml-1 font-semibold">({groupedMeetings[group].length})</span></h3>
                {groupedMeetings[group].length === 0 ? (
                  <p className="px-5 py-3 text-xs text-gray-400">No {group === 'past' ? 'past' : group} meetings.</p>
                ) : groupedMeetings[group].map((meeting) => (
                  <article key={meeting.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-gray-900">{meeting.event_name}</h4>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-gray-600"><Clock3 className="h-3.5 w-3.5" />{formatDate(meeting.starts_at)}{meeting.ends_at ? ` – ${formatDate(meeting.ends_at)}` : ''}</p>
                      {meeting.status === 'canceled' && <p className="mt-1 text-xs text-gray-500">Canceled{meeting.cancellation_reason ? `: ${meeting.cancellation_reason}` : ''}</p>}
                    </div>
                    <span className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${statusClasses[group]}`}>
                      {meeting.status === 'canceled' ? 'Canceled' : meeting.status === 'completed' ? 'Completed' : groupLabels[group]}
                    </span>
                    <CompleteMeetingButton
                      booking={meeting}
                      onCompleted={(bookingId) => {
                        setMeetings((current) => current.map((item) =>
                          item.id === bookingId ? { ...item, status: 'completed' } : item,
                        ));
                      }}
                    />
                  </article>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
          <FileCheck2 className="h-4 w-4 text-[#009ab8]" />
          <div>
            <h2 className="text-sm font-black text-gray-900">Agreement consent history</h2>
            <p className="text-xs text-gray-500">Recorded agreement acceptances and server timestamp.</p>
          </div>
        </div>
        {agreementsLoading ? (
          <div className="px-5 py-10 text-center text-sm text-gray-400"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Loading agreements...</div>
        ) : agreementsError ? (
          <p className="px-5 py-8 text-center text-sm text-red-600">{agreementsError}</p>
        ) : agreements.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No agreement acceptances recorded for this client.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {agreements.map((agreement) => (
              <article key={agreement.id} className="px-5 py-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {agreement.all_terms_accepted ? 'All required terms accepted' : 'Terms not fully accepted'}
                    </h3>
                    <p className="mt-1 text-xs text-gray-600">Signed by {agreement.signer_name}</p>
                    <p className="mt-1 text-xs text-gray-600">
                      Accepted at {formatDateWithTimeZone(agreement.signed_at)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">Agreement version: {agreement.agreement_version}</p>
                    {agreement.shopify_order_id && (
                      <p className="mt-1 text-xs text-gray-500">Shopify order: {agreement.shopify_order_id}</p>
                    )}
                  </div>
                  {agreement.all_terms_accepted && (
                    <span className="self-start rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      Accepted
                    </span>
                  )}
                </div>
                <ul className="mt-3 space-y-2">
                  {agreement.agreement_snapshot.acknowledgments.map((acknowledgment) => (
                    <li key={acknowledgment.key} className="flex gap-2 text-xs leading-relaxed text-gray-600">
                      <span className="font-bold text-emerald-700">{acknowledgment.accepted ? 'Accepted:' : 'Not accepted:'}</span>
                      <span>{acknowledgment.label}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
                  {agreement.agreement_snapshot.service} · {agreement.agreement_snapshot.package}
                  {agreement.agreement_snapshot.forms_selected && ` · ${agreement.agreement_snapshot.forms_selected}`}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="text-sm font-black text-gray-900">Client matters</h2>
          <p className="text-xs text-gray-500">Open a matter to review its journey details.</p>
        </div>
        {matters.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No matters linked to this client yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {matters.map((matter) => (
              <div key={matter.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{matter.service_name ?? matter.matter_type}</p>
                  <p className="mt-1 text-xs text-gray-500">{clientName(matter)} · Started {formatDate(matter.created_at)}</p>
                </div>
                <Link to={`/admin/journey/${encodeURIComponent(matter.id)}`} className="inline-flex w-fit items-center rounded-lg bg-[#009ab8] px-3 py-2 text-xs font-bold text-white hover:bg-[#007a94]">Open journey details</Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
