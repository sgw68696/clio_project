import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, CheckCircle, ArrowLeft, AlertTriangle, Clock, ChevronRight, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useClientJourney } from '@/hooks/useClientJourney';
import { getLocalDateInputValue, logCallbackRequest, fetchClientCallbackRequests, type ClientCallbackRequestRow } from '@/lib/client-journey';

/* ── Helpers ─────────────────────────────────────────────────────── */
const STATUS_META: Record<ClientCallbackRequestRow['status'], { label: string; classes: string }> = {
  open:        { label: 'Open',        classes: 'bg-amber-50 text-amber-700' },
  in_progress: { label: 'In Progress', classes: 'bg-blue-50 text-blue-700' },
  completed:   { label: 'Completed',   classes: 'bg-emerald-50 text-emerald-700' },
};

const timeAgo = (iso: string): string => {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
};

const CALLBACK_CACHE_FRESHNESS_MS = 30_000;
const cachedClientCallbackRows = new Map<
  string,
  { rows: ClientCallbackRequestRow[]; fetchedAt: number }
>();
const clientCallbackRequests = new Map<string, Promise<ClientCallbackRequestRow[]>>();

/* ── Component ───────────────────────────────────────────────────── */
const ClientCallback = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { profile, activeMatter } = useClientJourney();

  const displayName =
    profile?.display_name || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || '';

  const [form, setForm] = useState({
    name: displayName,
    phone: profile?.phone ?? '',
    preferredDate: '',
    preferredTime: '',
    reason: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── History list ──────────────────────────────────────────────────
  const [requests, setRequests] = useState<ClientCallbackRequestRow[]>(
    () => (userId ? cachedClientCallbackRows.get(userId)?.rows : undefined) ?? []
  );
  const [loadingHistory, setLoadingHistory] = useState(
    () => !userId || !cachedClientCallbackRows.has(userId)
  );

  const loadHistory = useCallback(async (force = false) => {
    if (!userId) {
      setLoadingHistory(false);
      return;
    }

    const cached = cachedClientCallbackRows.get(userId);
    if (cached) {
      setRequests(cached.rows);
      setLoadingHistory(false);
    } else {
      setLoadingHistory(true);
    }

    if (!force && cached && Date.now() - cached.fetchedAt < CALLBACK_CACHE_FRESHNESS_MS) {
      return;
    }

    let request = clientCallbackRequests.get(userId);
    if (!request || force) {
      request = fetchClientCallbackRequests();
      clientCallbackRequests.set(userId, request);
    }
    try {
      const rows = await request;
      if (clientCallbackRequests.get(userId) !== request) return;
      cachedClientCallbackRows.set(userId, { rows, fetchedAt: Date.now() });
      setRequests(rows);
    } finally {
      if (clientCallbackRequests.get(userId) === request) {
        clientCallbackRequests.delete(userId);
        setLoadingHistory(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (form.preferredDate && form.preferredDate < getLocalDateInputValue()) {
      setError('Please choose today or a future date.');
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await logCallbackRequest(user.id, activeMatter?.id, form);
    if (ok) {
      setBusy(false);
      setSubmitted(true);
      void loadHistory(true); // refresh list in background
    } else {
      setBusy(false);
      setError("Couldn't submit your request. Please try again.");
    }
  };

  if (submitted) {
    return (
      <div className="grid w-full grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 bg-white border border-gray-100 rounded-xl shadow-sm p-8 text-center">
          <span className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </span>
          <h1 className="text-lg font-black text-gray-900 mb-2">Callback Requested</h1>
          <p className="text-sm text-gray-500 mb-6">
            Your callback has been requested and sent to your Care Team. We will reach out within 1 business day.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button
              onClick={() => setSubmitted(false)}
              className="inline-flex items-center justify-center gap-2 bg-[#00cfff] text-black text-sm font-black px-5 py-3 rounded-lg hover:bg-[#00b8e6] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              View My Requests
            </button>
            <button
              onClick={() => navigate('/client/dashboard')}
              className="inline-flex items-center justify-center gap-2 bg-gray-100 text-gray-700 text-sm font-black px-5 py-3 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </div>

        {/* Show refreshed history right on the success screen */}
        <RequestHistory rows={requests} loading={loadingHistory} />
      </div>
    );
  }

  return (
    <div className="grid w-full grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="xl:col-span-2">
        <h1 className="text-lg font-black text-gray-900">Request a Callback</h1>
        <p className="text-xs text-gray-500">Fill in the form below and our team will call you back.</p>
      </div>

      <div className="min-w-0 bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
          <Phone className="w-4 h-4 text-[#00cfff]" />
          <h2 className="text-sm font-black text-gray-900">Callback Details</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Your Name</span>
            <input
              type="text"
              value={form.name}
              readOnly
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Phone Number</span>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="(555) 000-0000"
              required
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Preferred Date</span>
              <input
                type="date"
                value={form.preferredDate}
                min={getLocalDateInputValue()}
                onChange={(e) => setForm((p) => ({ ...p, preferredDate: e.target.value }))}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500">Preferred Time</span>
              <select
                value={form.preferredTime}
                onChange={(e) => setForm((p) => ({ ...p, preferredTime: e.target.value }))}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#00cfff] transition-colors"
              >
                <option value="">Select...</option>
                <option value="morning">Morning (9am–12pm)</option>
                <option value="afternoon">Afternoon (12pm–4pm)</option>
                <option value="evening">Evening (4pm–6pm)</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-gray-500">Reason for Call</span>
            <textarea
              value={form.reason}
              onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
              placeholder="Briefly describe what you'd like to discuss..."
              rows={3}
              required
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors resize-none"
            />
          </label>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2.5 text-sm">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg cursor-pointer hover:bg-[#00b8e6] transition-colors mt-1 disabled:opacity-50"
          >
            {busy ? 'Submitting...' : 'Request Callback'}
          </button>
        </form>
      </div>

      {/* Previous / open requests */}
      <RequestHistory rows={requests} loading={loadingHistory} />
    </div>
  );
};

/* ── Request history sub-component ──────────────────────────────── */
const RequestHistory = ({
  rows,
  loading,
}: {
  rows: ClientCallbackRequestRow[];
  loading: boolean;
}) => {
  if (!loading && rows.length === 0) return null;

  return (
    <div className="min-w-0 bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden xl:max-h-[calc(100vh-6rem)] xl:flex xl:flex-col">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-black text-gray-900">Your Requests</h2>
        {!loading && (
          <span className="text-xs text-gray-400">{rows.length} total</span>
        )}
      </div>

      {loading ? (
        <div className="px-5 py-6 flex justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
        </div>
      ) : (
        <ul className="divide-y divide-gray-50 xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
          {rows.map((r) => {
            const meta = STATUS_META[r.status];
            return (
              <li key={r.id} className="px-4 py-3 flex items-start gap-3">
                {/* Status dot */}
                <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                  r.status === 'open'        ? 'bg-amber-400'  :
                  r.status === 'in_progress' ? 'bg-blue-400'   :
                                               'bg-emerald-400'
                }`} />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-black px-2 py-0.5 rounded-full ${meta.classes}`}>
                      {meta.label}
                    </span>
                    {r.preferred_date && (
                      <span className="text-xs text-gray-500">{r.preferred_date}</span>
                    )}
                    {r.preferred_time && (
                      <span className="text-xs text-gray-400">· {r.preferred_time}</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mt-0.5 line-clamp-2">{r.summary}</p>
                  {r.resolved_at && (
                    <p className="text-xs text-emerald-600 mt-0.5">
                      Resolved {new Date(r.resolved_at).toLocaleDateString()}
                    </p>
                  )}
                </div>

                <div className="flex-shrink-0 flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                  <Clock className="w-3 h-3" />
                  {timeAgo(r.created_at)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default ClientCallback;