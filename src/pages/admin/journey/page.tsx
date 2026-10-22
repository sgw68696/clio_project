import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { History, Loader2, RefreshCw, Search, X } from 'lucide-react';
import {
  loadAdminJourneyData,
  type AdminMatterRecord,
  type AdminMissingItem,
} from '@/lib/admin-journey-actions';
import {
  JOURNEY_SEQUENCE,
  STAGE_BADGE,
  currentStageForMatter,
  latestPerStage,
  stageLabelKey,
} from '@/lib/journey-status';
import type { JourneyStageRow, StageName } from '@/lib/client-journey';
import JourneyActions from './JourneyActions';
import Modal from './Modal';
import StatusHistory from './StatusHistory';

type StatusFilter = 'all' | 'none' | StageName;

const prettyDate = (iso: string | null | undefined, locale: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
};

const clientName = (m: AdminMatterRecord): string => {
  const c = m.clients;
  if (!c) return '—';
  if (c.display_name) return c.display_name;
  if (c.first_name || c.last_name) return [c.first_name, c.last_name].filter(Boolean).join(' ');
  return c.email ?? '—';
};

const serviceLabel = (m: AdminMatterRecord): string => m.service_name ?? m.matter_type ?? '—';

/* ── Resizable workbench panel ──────────────────────────────────
   The panel's width is a per-screen preference, not a layout constant: staff
   who paste long Clio Draft links want it wide, staff who work the outstanding
   items list want it tall-and-narrow. So it is draggable, and the choice is
   remembered rather than reset on every reload. */

const PANEL_MIN_PX = 480; // 30rem — below this the stage hints wrap badly
const PANEL_MAX_RATIO = 0.55; // never let the panel eat the matter list
const PANEL_DEFAULT_PX = 512; // 32rem
const PANEL_NUDGE_PX = 16;
const PANEL_WIDTH_KEY = 'admin_journey_panel_width';

/**
 * Clamp to [min, 55% of the viewport]. Read from `window` on every call rather
 * than cached, so a drag started at a wide window and finished after a resize
 * still lands on a legal width.
 */
const clampPanelWidth = (width: number): number => {
  const max = Math.max(PANEL_MIN_PX, Math.round(window.innerWidth * PANEL_MAX_RATIO));
  return Math.min(Math.max(Math.round(width), PANEL_MIN_PX), max);
};

const AdminJourney = () => {
  const { t, i18n } = useTranslation();
  
  const [matters, setMatters] = useState<AdminMatterRecord[]>([]);
  const [stages, setStages] = useState<JourneyStageRow[]>([]);
  const [missing, setMissing] = useState<AdminMissingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [panelWidth, setPanelWidth] = useState<number>(() => {
    try {
      const stored = Number(window.localStorage.getItem(PANEL_WIDTH_KEY));
      return stored > 0 ? clampPanelWidth(stored) : PANEL_DEFAULT_PX;
    } catch {
      // Private browsing, or storage disabled. A per-session panel width is a
      // perfectly good fallback.
      return PANEL_DEFAULT_PX;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(PANEL_WIDTH_KEY, String(panelWidth));
    } catch {
      /* Preference is not worth failing a render over. */
    }
  }, [panelWidth]);

  // Drag state lives in a ref, not state: these values change on every pointer
  // move, and re-rendering the whole workbench (a matter table plus the full
  // action panel) at that rate is what makes a drag feel laggy.
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const [resizing, setResizing] = useState(false);

  const beginResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // Stops the browser from starting a text selection or an image drag under
    // the cursor, both of which otherwise fight the resize.
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startWidth: panelWidth };
    setResizing(true);
  };

  const moveResize = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    // The panel is the RIGHT-hand column, so dragging left grows it.
    setPanelWidth(clampPanelWidth(drag.startWidth + (drag.startX - e.clientX)));
  };

  const endResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setResizing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const nudgePanel = (delta: number) => setPanelWidth((w) => clampPanelWidth(w + delta));

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const result = await loadAdminJourneyData();
    setMatters(result.matters);
    setStages(result.stages);
    setMissing(result.missing);
    setError(result.error);
    setWarning(result.warning);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const rowsByMatter = useMemo(() => {
    const grouped = new Map<string, JourneyStageRow[]>();
    for (const stage of stages) {
      const bucket = grouped.get(stage.matter_id);
      if (bucket) bucket.push(stage);
      else grouped.set(stage.matter_id, [stage]);
    }
    return grouped;
  }, [stages]);

  // The badge and the filter must read the same value, so both go through this
  // one map. A matter with an empty log still resolves to Genie Welcome.
  const stageByMatter = useMemo(() => {
    const result = new Map<string, StageName | null>();
    for (const m of matters) {
      result.set(
        m.id,
        currentStageForMatter(
          rowsByMatter.get(m.id) ?? [],
          m.created_at,
          missing.some(
            (x) => x.matter_id === m.id && (x.status === 'pending' || x.status === 'submitted')
          )
        )
      );
    }
    return result;
  }, [matters, rowsByMatter, missing]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matters.filter((m) => {
      const reached = stageByMatter.get(m.id) ?? null;

      if (filter === 'none' && reached) return false;
      if (filter !== 'all' && filter !== 'none' && reached !== filter) return false;

      if (!q) return true;
      const c = m.clients;
      return [
        clientName(m),
        c?.email ?? '',
        c?.phone ?? '',
        serviceLabel(m),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [matters, query, filter, stageByMatter]);

  const selected = matters.find((m) => m.id === selectedId) ?? null;
  const selectedStages = useMemo(
    () => (selectedId ? stages.filter((s) => s.matter_id === selectedId) : []),
    [stages, selectedId]
  );
  const selectedMissing = useMemo(
    () => (selectedId ? missing.filter((m) => m.matter_id === selectedId) : []),
    [missing, selectedId]
  );
  const selectedLatest = useMemo(
    () => (selectedId ? latestPerStage(selectedStages) : latestPerStage([])),
    [selectedStages, selectedId]
  );

  const filterOptions: StatusFilter[] = ['all', 'none', ...JOURNEY_SEQUENCE];

  return (
    // `xl:h-[calc(100vh-6rem)]` + `xl:overflow-hidden` is what stops the page
    // itself scrolling; the grid below inherits the leftover height and each
    // column scrolls inside itself. 3.5rem = top bar, 2.5rem = main padding.
    <div className="flex flex-col gap-4 xl:h-[calc(100vh-6rem)] xl:overflow-hidden">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">{t('adminJourney.title')}</h1>
          <p className="text-xs text-gray-500">{t('adminJourney.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-black text-gray-600 bg-white border border-gray-200 hover:border-gray-300 disabled:opacity-40 transition-colors"
          >
            {refreshing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            {t('adminJourney.refresh')}
          </button>
        </div>
      </div>

      {warning && (
        <p role="status" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
          Order and Clio links are temporarily unavailable: {warning}
        </p>
      )}

      {/* ── Search + status filter ── */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('adminJourney.searchPlaceholder')}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#009ab8]/40 placeholder:text-gray-400"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              /* "All" and "Not started" are the two coarse filters and read as
                 the row's primary scope, so they get wider inline padding than
                 the nine stage chips beside them. Scoped to `all`/`none` rather
                 than a blanket px change so the stage chips keep their rhythm. */
              className={`py-1.5 rounded-lg text-14px font-black transition-colors ${
                option === 'all' || option === 'none' ? 'px-4' : 'px-3'
              } ${
                filter === option
                  ? 'bg-gray-900 text-white'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
              }`}
            >
              {t(
                option === 'all' || option === 'none'
                  ? `adminJourney.filter.${option}`
                  : stageLabelKey(option)
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── List + detail ──
          The detail panel is the staff workbench: the intake URL input, the
          send/correct/clear buttons, the matter-type editor, the outstanding-item
          list and the status history all live here. It was one column of an equal
          3-way split, so at 1280px it got ~400px minus padding and long links
          wrapped mid-token, the two-line stage hints broke awkwardly, and the
          history timestamps wrapped onto a second line.

          The panel's width is now a draggable preference (`--panel-w`), clamped to
          30rem–55% of the viewport and remembered in localStorage, rather than a
          fixed track.

          The grid is pinned to the remaining viewport height instead of growing with
          its content. The page itself must not scroll: staff drive this screen
          all day, and a scrollbar that walks up and down on every filter change
          moves the thing they are clicking. So the height is fixed at `100vh`
          minus the top bar and main padding, and scrolling moves INTO the two
          columns — the matter list and the action panel each scroll inside a
          fixed box, while the header and filter row stay put.

          `100vh - 6rem` rather than `h-full`: the admin shell is `min-h-screen`
          with an auto-height `<main>`, so `h-full` resolves against an
          indefinite height and silently falls back to content height, which
          brings the page-level scrolling straight back. 3.5rem is the top bar,
          2.5rem is main's `lg:p-5`. This is viewport-relative on purpose —
          `100vh` is what the admin shell's own height is measured in. */}
      <div
        className="grid grid-cols-1 gap-3 items-start xl:grid-cols-[minmax(0,1fr)_var(--panel-w,32rem)] xl:items-stretch xl:flex-1 xl:min-h-0 xl:overflow-hidden"
        style={{ '--panel-w': `${panelWidth}px` } as React.CSSProperties}
      >
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden xl:flex xl:flex-col xl:min-h-0">
          {loading ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              {t('adminJourney.loading')}
            </p>
          ) : error ? (
            <p className="px-5 py-10 text-center text-sm text-red-500">{error}</p>
          ) : filtered.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              {matters.length === 0 ? t('adminJourney.empty') : t('adminJourney.noMatch')}
            </p>
          ) : (
            // Scrolls inside the fixed-height card, so the header and filter row
            // above it never move. `flex-1 min-h-0` is required: a flex child
            // defaults to `min-height: auto`, which refuses to shrink below its
            // content and pushes the card back to full height, reintroducing
            // the page-level scroll this is meant to remove.
            <div className="overflow-auto xl:flex-1 xl:min-h-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-14px font-black uppercase tracking-wider text-gray-500">
                    <th className="px-5 py-3">{t('adminJourney.col.client')}</th>
                    <th className="px-5 py-3 hidden md:table-cell">
                      {t('adminJourney.col.service')}
                    </th>
                    <th className="px-5 py-3">{t('adminJourney.col.status')}</th>
                    <th className="px-5 py-3 hidden lg:table-cell">
                      {t('adminJourney.col.created')}
                    </th>
                    <th className="px-5 py-3 text-right">{t('adminJourney.col.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((m) => {
                    const reached = stageByMatter.get(m.id) ?? null;
                    const name = clientName(m);
                    const pending = missing.filter(
                      (x) =>
                        x.matter_id === m.id &&
                        (x.status === 'pending' || x.status === 'submitted')
                    ).length;

                    return (
                      <tr
                        key={m.id}
                        onClick={() => setSelectedId(m.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedId === m.id ? 'bg-[#00cfff]/5' : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
                              {name.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-gray-900 truncate">{name}</p>
                              <p className="text-xs text-gray-500 truncate">
                                {m.clients?.email ?? '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 hidden md:table-cell">
                          <p className="text-gray-800 font-medium whitespace-nowrap">
                            {serviceLabel(m)}
                          </p>
                          {m.service_tier && (
                            <p className="text-xs text-gray-400">{m.service_tier}</p>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {reached ? (
                            <span
                              className={`inline-flex items-center text-14px font-black px-2.5 py-1 rounded-full whitespace-nowrap ${
                                STAGE_BADGE[reached]
                              }`}
                            >
                              {t(stageLabelKey(reached))}
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-14px font-black px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 whitespace-nowrap">
                              {t('adminJourney.status.none')}
                            </span>
                          )}
                          {pending > 0 && (
                            <p className="text-14px text-amber-600 font-bold mt-1">
                              {pending} pending
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 hidden lg:table-cell text-gray-500 whitespace-nowrap">
                          {prettyDate(m.created_at, i18n.language)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <span className="inline-flex items-center text-14px font-black px-2.5 py-1.5 rounded-lg bg-[#009ab8]/10 text-[#009ab8]">
                            {t('adminJourney.action.open')}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Detail panel ──
              The resizer stays OUTSIDE the card so the card's own background
              and border do not paint over the grab target.

The panel is no longer `sticky`. Once the workbench has a fixed
              height, sticky is meaningless — the panel already fills the
              column — and it was the reason the panel could not scroll: a
              sticky element taller than the window pins its top and never
              scrolls, so its lower half was unreachable.

              `min-h-0` again matters here. Same reason as the table: without it
              this flex child refuses to shrink and grows the row past the
              viewport. */}
        <div className="relative min-h-0">
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={t('adminJourney.panel.resize')}
            aria-valuenow={panelWidth}
            aria-valuemin={PANEL_MIN_PX}
            tabIndex={0}
            onPointerDown={beginResize}
            onPointerMove={moveResize}
            onPointerUp={endResize}
            onPointerCancel={endResize}
            onDoubleClick={() => setPanelWidth(PANEL_DEFAULT_PX)}
            onKeyDown={(e) => {
              // Keyboard equivalent, because a mouse-only divider is unusable
              // with a keyboard and invisible to a screen reader otherwise.
              if (e.key === 'ArrowLeft') nudgePanel(PANEL_NUDGE_PX);
              else if (e.key === 'ArrowRight') nudgePanel(-PANEL_NUDGE_PX);
              else if (e.key === 'Home') setPanelWidth(PANEL_MIN_PX);
              else if (e.key === 'End') setPanelWidth(clampPanelWidth(Number.MAX_SAFE_INTEGER));
              else return;
              e.preventDefault();
            }}
            className="group absolute -left-[0.875rem] top-0 z-10 hidden h-full w-4 cursor-col-resize touch-none select-none xl:block"
          >
            {/* Sits in the gutter BETWEEN the two widgets, not on either card's border.
                `-left-[0.875rem]` is not arbitrary: the grid gap is 0.75rem, and
                the grab target is 1rem wide, so this centres the target on the
                gutter's midpoint (0.375rem + half the target). The mark is then
                centred inside it. Anchoring to the panel's own border put the
                handle on top of the card edge, where it read as a border
                decoration rather than a divider between two panels.

                3.75rem tall and 4px wide (`w-1`), rounded: a handle, not a
                rule. Grey at rest so it does not compete with the actions panel
                it separates; brand blue while dragging or keyboard-focused. The
                1rem target is far wider than the visible mark — the target is
                invisible and forgiving to hit, the mark only draws attention
                near it. */}
            <span
              aria-hidden
              className={`absolute left-1/2 top-1/2 h-[3.75rem] w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors ${
                resizing
                  ? 'bg-[#009ab8]'
                  : 'bg-gray-300 group-hover:bg-gray-400 group-focus-visible:bg-[#009ab8]'
              }`}
            />
          </div>
          {/* `panel-scrollbar` is scoped CSS (src/index.css) rather than utility classes:
              ::-webkit-scrollbar pseudo-elements have no Tailwind equivalent, and
              the rules need `background-clip: padding-box` alongside the thumb
              border, which is not expressible inline. */}
          <div className="panel-scrollbar bg-white border border-gray-100 rounded-xl shadow-sm p-4 xl:h-full xl:overflow-y-auto">
          {!selected ? (
            <p className="text-sm text-gray-400 py-6 text-center">
              {t('adminJourney.action.selectHint')}
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-black text-gray-900 truncate">{clientName(selected)}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {selected.clients?.email ?? '—'}
                  </p>
                  <p className="text-14px text-gray-400 mt-1">
                    {serviceLabel(selected)}
                    {selected.clients?.preferred_language
                      ? ` · ${selected.clients.preferred_language.toUpperCase()}`
                      : ''}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedId(null)}
                  className="text-gray-400 hover:text-gray-600 cursor-pointer flex-shrink-0"
                  aria-label={t('adminJourney.close')}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* The log lives behind a button so the sidebar stays focused on
                  what to do next. It is reference material, not the task. */}
              <button
                onClick={() => setHistoryOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-black text-[#009ab8] bg-[#009ab8]/[0.06] border border-[#009ab8]/25 hover:bg-[#009ab8]/[0.12] transition-colors"
              >
                <History className="w-3.5 h-3.5 flex-shrink-0" />
                {t('adminJourney.history.title')}
                {selectedStages.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#009ab8]/15 text-[#009ab8] text-13px">
                    {selectedStages.length}
                  </span>
                )}
              </button>

              <div className="border-t border-gray-100 pt-4">
                {/* `key` is load-bearing, not a remount optimisation. JourneyActions
                    seeds `link` and `matterType` from the matter prop via useState,
                    and useState only runs on mount — React reuses the component
                    instance when you select a different matter, so without this the
                    previous client's intake URL stayed in the input and the next
                    Send would have written it onto the wrong matter.

                    It also clears `pendingStage` and `busy` on switch, which is what
                    we want: an open "record this stage?" confirmation must never
                    survive a change of client. */}
                <JourneyActions
                  key={selected.id}
                  matter={selected}
                  latest={selectedLatest}
                  missingItems={selectedMissing}
                  onChanged={() => void load(true)}
                />
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {historyOpen && selected && (
        <Modal onClose={() => setHistoryOpen(false)} title={t('adminJourney.history.title')}>
          <StatusHistory rows={selectedStages} />
        </Modal>
      )}
    </div>
  );
};

export default AdminJourney;
