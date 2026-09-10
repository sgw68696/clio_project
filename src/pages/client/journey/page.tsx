import { CheckCircle } from 'lucide-react';

/* ── Mock data ───────────────────────────────────────────────────── */
const journeyStages = [
  { id: 1, name: 'Genie Welcome',     status: 'completed' as const, description: 'Welcome email and intake link sent.', date: 'Aug 15, 2025' },
  { id: 2, name: 'Genie Discovery',   status: 'completed' as const, description: 'Intake form completed.', date: 'Aug 17, 2025' },
  { id: 3, name: 'Genie Received',    status: 'completed' as const, description: 'Intake submitted, confirmation sent.', date: 'Aug 17, 2025' },
  { id: 4, name: 'Genie Gold Review', status: 'completed' as const, description: 'Quality assurance review completed.', date: 'Aug 20, 2025' },
  { id: 5, name: 'Genie Follow-Up',   status: 'completed' as const, description: 'Additional information provided.', date: 'Aug 22, 2025' },
  { id: 6, name: 'Genie Workshop',    status: 'current' as const,   description: 'Documents are being prepared.', date: undefined },
  { id: 7, name: 'Genie Final Check', status: 'upcoming' as const,  description: 'Final quality review before delivery.', date: undefined },
  { id: 8, name: 'Genie Portal',      status: 'upcoming' as const,  description: 'Documents delivered through Client Portal.', date: undefined },
  { id: 9, name: 'Wish Granted',      status: 'upcoming' as const,  description: 'Matter completed, thank-you sent.', date: undefined },
];

const stageColors: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  current:   { bg: 'bg-[#00cfff]/10', text: 'text-cyan-700', border: 'border-[#00cfff]/40', dot: 'bg-[#00cfff]' },
  upcoming:  { bg: 'bg-gray-50', text: 'text-gray-400', border: 'border-gray-200', dot: 'bg-gray-300' },
};

/* ── Component ───────────────────────────────────────────────────── */
const ClientJourney = () => {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-black text-gray-900">My Journey</h1>
        <p className="text-xs text-gray-500">Track your document preparation progress from start to finish.</p>
      </div>

      {/* ── Current stage highlight ── */}
      <div className="bg-[#00cfff]/5 border border-[#00cfff]/20 rounded-xl p-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-[#00cfff] flex items-center justify-center flex-shrink-0">
            <span className="w-3 h-3 bg-black rounded-full animate-pulse"></span>
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#009ab8]">Current Stage</p>
            <p className="text-lg font-black text-gray-900">Genie Workshop</p>
            <p className="text-sm text-gray-600 mt-0.5">Documents are being prepared by your Care Team.</p>
          </div>
        </div>
      </div>

      {/* ── Timeline ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-black text-gray-900">Journey Timeline</h2>
        </div>
        <div className="px-5 py-6">
          <div className="flex flex-col gap-0">
            {journeyStages.map((stage, i) => {
              const colors = stageColors[stage.status];
              const isLast = i === journeyStages.length - 1;

              return (
                <div key={stage.id} className="flex gap-4">
                  {/* Left: line + dot */}
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className={`w-4 h-4 rounded-full flex-shrink-0 mt-1 ${
                      stage.status === 'completed'
                        ? 'bg-emerald-500'
                        : stage.status === 'current'
                        ? 'bg-[#00cfff] ring-4 ring-[#00cfff]/20'
                        : 'bg-gray-300'
                    }`}>
                      {stage.status === 'completed' && (
                        <CheckCircle className="w-4 h-4 text-white" />
                      )}
                    </div>
                    {!isLast && (
                      <div className={`w-px flex-1 min-h-[40px] ${
                        stage.status === 'completed' ? 'bg-emerald-300' : 'bg-gray-200'
                      }`}></div>
                    )}
                  </div>

                  {/* Right: content */}
                  <div className={`flex-1 pb-6 ${isLast ? 'pb-0' : ''}`}>
                    <div className={`rounded-lg border ${colors.border} ${colors.bg} p-4 ${
                      stage.status === 'current' ? 'ring-1 ring-[#00cfff]/20' : ''
                    }`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm font-black ${colors.text}`}>{stage.name}</p>
                        {stage.date && (
                          <span className="text-[11px] text-gray-400 font-medium">{stage.date}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">{stage.description}</p>
                      {stage.status === 'current' && (
                        <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-bold text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 bg-[#00cfff] rounded-full animate-pulse"></span>
                          In Progress
                        </span>
                      )}
                      {stage.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-bold text-emerald-600">
                          <CheckCircle className="w-3 h-3" />
                          Completed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientJourney;
