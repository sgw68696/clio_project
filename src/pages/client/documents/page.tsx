/* ── Mock data ───────────────────────────────────────────────────── */
const documents = [
  { name: 'Intake Form',              type: 'Form',         status: 'Completed' as const, lastUpdated: 'Aug 17, 2025' },
  { name: 'Government-Issued ID',     type: 'Verification', status: 'Completed' as const, lastUpdated: 'Aug 18, 2025' },
  { name: 'Proof of Residence',       type: 'Verification', status: 'Completed' as const, lastUpdated: 'Aug 20, 2025' },
  { name: 'Divorce Petition Draft',   type: 'Document',     status: 'In Progress' as const, lastUpdated: 'Aug 28, 2025' },
  { name: 'Final Divorce Documents',  type: 'Document',     status: 'Pending' as const, lastUpdated: undefined },
];

const statusBadge: Record<string, string> = {
  'Completed': 'bg-emerald-50 text-emerald-700',
  'In Progress': 'bg-amber-50 text-amber-700',
  'Pending': 'bg-gray-100 text-gray-500',
};

const typeBadge: Record<string, string> = {
  'Form': 'bg-blue-50 text-blue-700',
  'Verification': 'bg-purple-50 text-purple-700',
  'Document': 'bg-indigo-50 text-indigo-700',
};

/* ── Component ───────────────────────────────────────────────────── */
const ClientDocuments = () => {
  const completed = documents.filter((d) => d.status === 'Completed').length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-gray-900">Documents</h1>
          <p className="text-xs text-gray-500">Status of all documents related to your case.</p>
        </div>
        <span className="text-xs font-bold text-gray-500">
          {completed} of {documents.length} completed
        </span>
      </div>

      {/* ── Progress bar ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500">Document Progress</span>
          <span className="text-xs font-bold text-gray-600">{Math.round((completed / documents.length) * 100)}%</span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#00cfff] rounded-full transition-all"
            style={{ width: `${(completed / documents.length) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-[11px] font-black uppercase tracking-wider text-gray-500">
                <th className="px-5 py-3">Document</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 hidden sm:table-cell">Last Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {documents.map((doc, i) => (
                <tr key={i} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-gray-900">{doc.name}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-black px-2 py-0.5 rounded ${typeBadge[doc.type]}`}>
                      {doc.type}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-black px-2.5 py-1 rounded-full ${statusBadge[doc.status]}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 hidden sm:table-cell text-xs text-gray-400">
                    {doc.lastUpdated ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientDocuments;
