import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw, Search } from 'lucide-react';
import {
  JOURNEY_SEQUENCE,
  STAGE_BADGE,
  currentStageForMatter,
  stageLabelKey,
} from '@/lib/journey-status';
import type { AdminMatterRecord, AdminMissingItem } from '@/lib/admin-journey-actions';
import type { JourneyStageRow, StageName } from '@/lib/client-journey';
import { getServiceTierDisplayName } from '@/lib/service-tier';
import { useAdminData } from '../context/AdminDataContext';
import { useOpsRoles } from '@/hooks/useOpsRoles';
import { fetchMyOpsWork } from '@/lib/my-work-actions';

type StatusFilter = 'all' | 'none' | StageName;

const EMPTY_MATTERS: AdminMatterRecord[] = [];
const EMPTY_STAGES: JourneyStageRow[] = [];
const EMPTY_MISSING_ITEMS: AdminMissingItem[] = [];

const clientName = (matter: AdminMatterRecord): string => {
  const client = matter.clients;
  if (!client) return '—';
  if (client.display_name) return client.display_name;
  if (client.first_name || client.last_name) {
    return [client.first_name, client.last_name].filter(Boolean).join(' ');
  }
  return client.email ?? '—';
};

const serviceLabel = (matter: AdminMatterRecord): string =>
  matter.service_name ?? matter.matter_type ?? '—';

const prettyDate = (iso: string | null | undefined, locale: string): string => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function AdminJourney() {
  const { t, i18n } = useTranslation();
  const { journey } = useAdminData();
  const { roles: myOpsRoles, loading: opsRolesLoading } = useOpsRoles();
  const matters = journey.data?.matters ?? EMPTY_MATTERS;
  const stages = journey.data?.stages ?? EMPTY_STAGES;
  const missing = journey.data?.missing ?? EMPTY_MISSING_ITEMS;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [assignedToMeOnly, setAssignedToMeOnly] = useState(false);
  const [myMatterIds, setMyMatterIds] = useState<Set<string>>(new Set());
  const [myWorkLoading, setMyWorkLoading] = useState(false);
  const [myWorkError, setMyWorkError] = useState<string | null>(null);
  const hasOpsRole = !opsRolesLoading && myOpsRoles.length > 0;

  useEffect(() => {
    let cancelled = false;
    if (!hasOpsRole) {
      setAssignedToMeOnly(false);
      setMyMatterIds(new Set());
      setMyWorkError(null);
      setMyWorkLoading(false);
      return () => { cancelled = true; };
    }
    setMyWorkLoading(true);
    setMyWorkError(null);
    void fetchMyOpsWork('mine')
      .then((rows) => { if (!cancelled) setMyMatterIds(new Set(rows.map((row) => row.matter_id))); })
      .catch((cause: unknown) => {
        if (!cancelled) setMyWorkError(cause instanceof Error ? cause.message : 'Could not load cases assigned to you.');
      })
      .finally(() => { if (!cancelled) setMyWorkLoading(false); });
    return () => { cancelled = true; };
  }, [hasOpsRole]);

  const stageByMatter = useMemo(() => {
    const result = new Map<string, StageName | null>();
    for (const matter of matters) {
      result.set(
        matter.id,
        currentStageForMatter(
          stages.filter((stage) => stage.matter_id === matter.id),
          matter.created_at,
          missing.some(
            (item) =>
              item.matter_id === matter.id &&
              (item.status === 'pending' || item.status === 'submitted'),
          ),
          matter.workflow_version,
        ),
      );
    }
    return result;
  }, [matters, stages, missing]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return matters.filter((matter) => {
      const reached = stageByMatter.get(matter.id) ?? null;
      if (filter === 'none' && reached) return false;
      if (filter !== 'all' && filter !== 'none' && reached !== filter) return false;
      if (assignedToMeOnly && !myMatterIds.has(matter.id)) return false;
      if (!search) return true;
      return [
        clientName(matter),
        matter.clients?.email ?? '',
        matter.clients?.phone ?? '',
        serviceLabel(matter),
      ]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });
  }, [matters, query, filter, stageByMatter, assignedToMeOnly, myMatterIds]);

  const refresh = () => void journey.refetch(true);
  const filterOptions: StatusFilter[] = ['all', 'none', ...JOURNEY_SEQUENCE];

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('adminJourney.title')}</h1>
          <p className="text-xs text-gray-500">{t('adminJourney.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={journey.refreshing}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-black text-gray-600 transition-colors hover:border-gray-300 disabled:opacity-40 sm:self-auto"
        >
          {journey.refreshing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {t('adminJourney.refresh')}
        </button>
      </header>

      {journey.data?.warning && (
        <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Order links are temporarily unavailable: {journey.data.warning}
        </p>
      )}

      {myWorkError && hasOpsRole && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{myWorkError}</p>
      )}

      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('adminJourney.searchPlaceholder')}
            className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-lg py-1.5 text-14px font-black transition-colors ${
                option === 'all' || option === 'none' ? 'px-4' : 'px-3'
              } ${
                filter === option
                  ? 'bg-gray-900 text-white'
                  : 'border border-gray-200 bg-white text-gray-600 hover:border-gray-300'
              }`}
            >
              {t(
                option === 'all' || option === 'none'
                  ? `adminJourney.filter.${option}`
                  : stageLabelKey(option),
              )}
            </button>
          ))}
          {hasOpsRole && (
            <button
              type="button"
              onClick={() => setAssignedToMeOnly((current) => !current)}
              disabled={myWorkLoading || Boolean(myWorkError)}
              aria-pressed={assignedToMeOnly}
              className={`rounded-lg border px-3 py-1.5 text-14px font-black transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                assignedToMeOnly
                  ? 'border-cyan-800 bg-cyan-800 text-white'
                  : 'border-cyan-200 bg-white text-cyan-800 hover:border-cyan-400'
              }`}
            >
              {myWorkLoading ? 'Loading assignments…' : 'Assigned to me'}
            </button>
          )}
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        {journey.loading ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            {t('adminJourney.loading')}
          </p>
        ) : journey.data?.error ? (
          <p className="px-5 py-10 text-center text-sm text-red-500">{journey.data.error}</p>
        ) : filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            {assignedToMeOnly
              ? 'No cases are assigned to you yet.'
              : matters.length === 0 ? t('adminJourney.empty') : t('adminJourney.noMatch')}
          </p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3">{t('adminJourney.col.client')}</th>
                  <th className="hidden px-5 py-3 md:table-cell">{t('adminJourney.col.service')}</th>
                  <th className="px-5 py-3">{t('adminJourney.col.status')}</th>
                  <th className="hidden px-5 py-3 lg:table-cell">{t('adminJourney.col.created')}</th>
                  <th className="px-5 py-3 text-right">{t('adminJourney.col.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((matter) => {
                  const reached = stageByMatter.get(matter.id) ?? null;
                  const name = clientName(matter);
                  const pending = missing.filter(
                    (item) =>
                      item.matter_id === matter.id &&
                      (item.status === 'pending' || item.status === 'submitted'),
                  ).length;

                  return (
                    <tr key={matter.id} className="transition-colors hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-black text-white">
                            {name.charAt(0).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-gray-900">{name}</p>
                            <p className="truncate text-xs text-gray-500">
                              {matter.clients?.email ?? '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-5 py-3 md:table-cell">
                        <p className="whitespace-nowrap font-medium text-gray-800">
                          {serviceLabel(matter)}
                        </p>
                        {matter.service_tier && (
                          <p className="text-xs text-gray-400">
                            {getServiceTierDisplayName(matter.service_tier) ?? matter.service_tier}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {reached ? (
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-14px font-black ${STAGE_BADGE[reached]}`}
                          >
                            {t(stageLabelKey(reached))}
                          </span>
                        ) : (
                          <span className="inline-flex whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-1 text-14px font-black text-gray-500">
                            {t('adminJourney.status.none')}
                          </span>
                        )}
                        {pending > 0 && (
                          <p className="mt-1 text-14px font-bold text-amber-600">
                            {pending} pending
                          </p>
                        )}
                      </td>
                      <td className="hidden whitespace-nowrap px-5 py-3 text-gray-500 lg:table-cell">
                        {prettyDate(matter.created_at, i18n.language)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/admin/journey/${matter.id}`}
                          className="inline-flex items-center rounded-lg bg-[#009ab8]/10 px-2.5 py-1.5 text-14px font-black text-[#009ab8] hover:bg-[#009ab8]/20"
                        >
                          {t('adminJourney.action.open')}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
