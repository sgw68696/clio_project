import { Link } from 'react-router-dom';
import {
  Route,
  FileText,
  Users,
  Phone,
  MessageSquare,
  CheckCircle,
  Clock,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import StatCard from '../../admin/components/StatCard';

/* ── Mock data ───────────────────────────────────────────────────── */
const JOURNEY_STAGES = [
  'Genie Welcome',
  'Genie Discovery',
  'Genie Received',
  'Genie Gold Review',
  'Genie Follow-Up',
  'Genie Workshop',
  'Genie Final Check',
  'Genie Portal',
  'Wish Granted',
] as const;

type Stage = (typeof JOURNEY_STAGES)[number];

const currentStage: Stage = 'Genie Workshop';
const currentStageIndex = JOURNEY_STAGES.indexOf(currentStage);

const completedStages = JOURNEY_STAGES.slice(0, currentStageIndex);
const upcomingStages = JOURNEY_STAGES.slice(currentStageIndex + 1);

const intakeStatus = 'Completed';
const serviceTier = 'Concierge';
const assignedTo = 'Sarah G.';
const nextStep = 'Documents are being prepared by your Care Team';
const estimatedNextUpdate = 'Within 2 business days';
const missingInformation: string[] = [];

const stageBadge: Record<Stage, string> = {
  'Genie Welcome': 'bg-purple-50 text-purple-700',
  'Genie Discovery': 'bg-indigo-50 text-indigo-700',
  'Genie Received': 'bg-blue-50 text-blue-700',
  'Genie Gold Review': 'bg-amber-50 text-amber-700',
  'Genie Follow-Up': 'bg-red-50 text-red-600',
  'Genie Workshop': 'bg-cyan-50 text-cyan-700',
  'Genie Final Check': 'bg-teal-50 text-teal-700',
  'Genie Portal': 'bg-emerald-50 text-emerald-700',
  'Wish Granted': 'bg-green-50 text-green-700',
};

function stageStepClass(isCurrent: boolean, isCompleted: boolean): string {
  if (isCurrent) return 'bg-[#00cfff]/10 text-cyan-700 border border-[#00cfff]/30';
  if (isCompleted) return 'bg-emerald-50 text-emerald-700';
  return 'bg-gray-50 text-gray-400';
}

/* ── Dashboard ───────────────────────────────────────────────────── */
const ClientDashboard = () => {
  return (
    <div className="flex flex-col gap-6">
      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Current Stage" value="Workshop" icon={Route} accent="bg-cyan-100" />
        <StatCard label="Intake Status" value={intakeStatus} icon={FileText} accent="bg-emerald-100" />
        <StatCard label="Service Tier" value={serviceTier} icon={Users} accent="bg-amber-100" />
        <StatCard label="Assigned To" value={assignedTo} icon={Users} accent="bg-indigo-100" />
      </div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* ── Left: Journey Progress + Next Steps ── */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          {/* Journey Progress */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-900">Journey Progress</h2>
              <Link
                to="/client/journey"
                className="flex items-center gap-1.5 text-sm font-bold text-[#009ab8] hover:text-[#007a94] cursor-pointer transition-colors"
              >
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="px-5 py-5">
              <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {JOURNEY_STAGES.map((stage, i) => {
                  const isCompleted = i < currentStageIndex;
                  const isCurrent = i === currentStageIndex;
                  const isUpcoming = i > currentStageIndex;

                  return (
                    <div key={stage} className="flex items-center gap-1 flex-shrink-0">
                      <div
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${stageStepClass(isCurrent, isCompleted)}`}
                      >
                        {isCompleted && <CheckCircle className="w-3.5 h-3.5" />}
                        {isCurrent && <span className="w-2 h-2 bg-[#00cfff] rounded-full animate-pulse" />}
                        {isUpcoming && <span className="w-2 h-2 bg-gray-300 rounded-full" />}
                        <span className="hidden sm:inline">{stage}</span>
                        <span className="sm:hidden">{i + 1}</span>
                      </div>
                      {i < JOURNEY_STAGES.length - 1 && (
                        <div className={`w-4 h-px flex-shrink-0 ${isCompleted ? 'bg-emerald-300' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Next Steps */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-black text-gray-900">What Happens Next</h2>
            </div>
            <div className="px-5 py-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#00cfff]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-4 h-4 text-[#009ab8]" />
                </span>
                <div>
                  <p className="text-sm font-bold text-gray-900">{nextStep}</p>
                  <p className="text-xs text-gray-500 mt-1">Estimated next update: {estimatedNextUpdate}</p>
                </div>
              </div>
              <Link
                to="/client/genie"
                className="flex items-center justify-center gap-2 bg-[#00cfff] text-black text-sm font-black px-4 py-3 rounded-lg hover:bg-[#00b8e6] transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Ask the Genie
              </Link>
            </div>
          </div>
        </div>

        {/* ── Right column ── */}
        <div className="flex flex-col gap-6">
          {/* Missing Information */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-orange-500" /> Missing Information
              </h2>
            </div>
            <div className="px-5 py-5">
              {missingInformation.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-bold">None at this time</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {missingInformation.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-red-600 font-medium">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full flex-shrink-0"></span>
                      {item}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900">Quick Actions</h2>
            </div>
            <div className="px-5 py-4 flex flex-col gap-2">
              <Link
                to="/client/genie"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#00cfff]" />
                Ask the Genie
              </Link>
              <Link
                to="/client/callback"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Phone className="w-4 h-4 text-amber-500" />
                Request a Call
              </Link>
              <Link
                to="/client/documents"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FileText className="w-4 h-4 text-blue-500" />
                View Documents
              </Link>
              <a
                href="https://clients.clio.com/login"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-indigo-500" />
                Open Clio Portal
              </a>
            </div>
          </div>

          {/* Care Team Mini Card */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h2 className="text-sm font-black text-gray-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-500" /> Your Care Team
              </h2>
            </div>
            <div className="px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-black flex-shrink-0">
                  SG
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900">Sarah Garcia</p>
                  <p className="text-xs text-gray-500">Genie Concierge</p>
                </div>
              </div>
              <Link
                to="/client/care-team"
                className="mt-3 flex items-center justify-center gap-2 border border-gray-200 text-gray-700 text-xs font-bold px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
