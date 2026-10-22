import { useCallback, useEffect, useMemo, useState } from 'react';
import { Phone, Clock, Loader2, ChevronRight, CheckCircle2 } from 'lucide-react';
import { fetchAdminCallbackRequests, updateCallbackRequestStatus, type AdminCallbackRequestRow } from '@/lib/admin-requests';

const timeAgo = (iso: string | null): string => {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return `${Math.floor(days / 30)} mo ago`;
};

const statusLabel = (status: AdminCallbackRequestRow['status']) => {
  switch (status) {
    case 'open':
      return 'Open';
    case 'in_progress':
      return 'In Progress';
    case 'completed':
      return 'Completed';
    default:
      return status;
  }
};

const nextStatus = (status: AdminCallbackRequestRow['status']): AdminCallbackRequestRow['status'] | null => {
  if (status === 'open') return 'in_progress';
  if (status === 'in_progress') return 'completed';
  return null;
};

const AdminCallbacks = () => {
  const [rows, setRows] = useState<AdminCallbackRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchAdminCallbackRequests({ status: ['open', 'in_progress', 'completed'] });
    setRows(res.rows);
    setError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)),
    [rows]
  );

  const handleAdvance = async (id: string, current: AdminCallbackRequestRow['status']) => {
    const ns = nextStatus(current);
    if (!ns) return;
    setUpdatingId(id);
    const { error } = await updateCallbackRequestStatus(id, ns);
    setUpdatingId(null);
    if (error) {
      setError(error);
      return;
    }
    await load();
  };

  const clientName = (r: AdminCallbackRequestRow) => {
    const c = r.clients;
    if (c?.display_name) return c.display_name;
    if (c?.first_name || c?.last_name) return `${c.first_name || ''} ${c.last_name || ''}`.trim();
    return 'Unknown Client';
  };

  const clientEmail = (r: AdminCallbackRequestRow) => r.clients?.email ?? null;
  const clientPhone = (r: AdminCallbackRequestRow) => r.clients?.phone ?? r.phone ?? null;
  const preferredLanguage = (r: AdminCallbackRequestRow) => r.clients?.preferred_language ?? null;
  const servicePurchased = (r: AdminCallbackRequestRow) => r.matters?.service_name ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Callback Requests</h1>
          <p className="text-xs text-gray-500">
            Requests submitted by clients through the Client Portal.
          </p>
        </div>
        <span className="text-xs font-bold text-gray-500">
          {rows.length} total
        </span>
      </div>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </p>
      )}

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-50">
          {loading && (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin inline" />
            </p>
          )}
          {!loading && sorted.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-gray-400">
              No callback requests yet. Client submissions appear here.
            </p>
          )}
          {sorted.map((cb) => {
            const name  = clientName(cb);
            const email = clientEmail(cb);
            const phone = clientPhone(cb);
            const lang  = preferredLanguage(cb);
            const svc   = servicePurchased(cb);
            const ns    = nextStatus(cb.status);
            const isUpdating = updatingId === cb.id;

            return (
              <div key={cb.id} className="flex flex-col gap-3 px-4 py-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* Avatar */}
                  <span className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-black flex-shrink-0">
                    {name.charAt(0).toUpperCase()}
                  </span>

                  {/* Body */}
                  <div className="min-w-0 flex-1">
                    {/* Name + badges */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-gray-900">{name}</p>
                      {lang && (
                        <span className="text-xs font-black px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 uppercase">
                          {lang}
                        </span>
                      )}
                      <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                        cb.status === 'open'        ? 'bg-amber-50 text-amber-700'   :
                        cb.status === 'in_progress' ? 'bg-blue-50 text-blue-700'     :
                                                      'bg-emerald-50 text-emerald-700'
                      }`}>
                        {statusLabel(cb.status)}
                      </span>
                    </div>

                    {/* Summary */}
                    <p className="text-sm text-gray-700 mt-1 break-words">{cb.summary}</p>

                    {/* Detail chips */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
                      {email && (
                        <span>
                          <span className="text-gray-400">Email:</span> {email}
                        </span>
                      )}
                      {phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {phone}
                        </span>
                      )}
                      {cb.preferred_date && (
                        <span>
                          <span className="text-gray-400">Date:</span> {cb.preferred_date}
                        </span>
                      )}
                      {cb.preferred_time && (
                        <span>
                          <span className="text-gray-400">Time:</span> {cb.preferred_time}
                        </span>
                      )}
                      {svc && (
                        <span className="truncate max-w-[220px]">
                          <span className="text-gray-400">Service:</span> {svc}
                        </span>
                      )}
                      {cb.resolved_at && (
                        <span>
                          <span className="text-gray-400">Resolved:</span>{' '}
                          {new Date(cb.resolved_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right-side controls */}
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    {cb.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-black px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                      </span>
                    ) : ns ? (
                      <button
                        type="button"
                        id={`advance-${cb.id}`}
                        onClick={() => handleAdvance(cb.id, cb.status)}
                        disabled={isUpdating}
                        className="inline-flex items-center gap-1.5 text-xs font-black px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isUpdating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : ns === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        {ns === 'completed' ? 'Mark Completed' : 'Mark In Progress'}
                      </button>
                    ) : null}

                    <div className="text-right text-xs text-gray-400 flex items-center gap-1 justify-end">
                      <Clock className="w-3 h-3" /> {timeAgo(cb.updated_at)}
                    </div>
                    <div className="text-right text-xs text-gray-400 flex items-center gap-1 justify-end">
                      <Phone className="w-3 h-3" /> via Client Portal
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminCallbacks;
