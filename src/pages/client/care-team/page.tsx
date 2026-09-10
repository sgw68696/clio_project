import { Link } from 'react-router-dom';
import { Phone, MessageSquare, Globe } from 'lucide-react';

/* ── Mock data ───────────────────────────────────────────────────── */
const careTeamMember = {
  name: 'Sarah Garcia',
  initials: 'SG',
  role: 'Genie Concierge',
  phone: '(555) 123-4567',
  email: 'sarah@thelegaldocumentgenie.com',
  languages: ['English', 'Spanish'],
};

/* ── Component ───────────────────────────────────────────────────── */
const ClientCareTeam = () => {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-black text-gray-900">Care Team</h1>
        <p className="text-xs text-gray-500">Your dedicated support team for your case.</p>
      </div>

      {/* ── Care Team Member Card ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden max-w-lg">
        <div className="px-6 py-6">
          <div className="flex items-center gap-4">
            <span className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl font-black flex-shrink-0">
              {careTeamMember.initials}
            </span>
            <div>
              <p className="text-lg font-black text-gray-900">{careTeamMember.name}</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full mt-1">
                {careTeamMember.role}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <a href={`tel:${careTeamMember.phone}`} className="text-sm font-semibold text-gray-700 hover:text-[#009ab8] transition-colors">
                {careTeamMember.phone}
              </a>
            </div>
            <div className="flex items-center gap-3">
              <MessageSquare className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <a href={`mailto:${careTeamMember.email}`} className="text-sm font-semibold text-gray-700 hover:text-[#009ab8] transition-colors">
                {careTeamMember.email}
              </a>
            </div>
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-gray-400 flex-shrink-0" />
              <div className="flex gap-1.5">
                {careTeamMember.languages.map((lang) => (
                  <span key={lang} className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 px-6 py-4 flex gap-3">
          <Link
            to="/client/callback"
            className="flex-1 flex items-center justify-center gap-2 bg-[#00cfff] text-black text-sm font-black px-4 py-2.5 rounded-lg hover:bg-[#00b8e6] transition-colors"
          >
            <Phone className="w-4 h-4" />
            Request a Callback
          </Link>
          <Link
            to="/client/genie"
            className="flex-1 flex items-center justify-center gap-2 border border-gray-200 text-gray-700 text-sm font-bold px-4 py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Send a Message
          </Link>
        </div>
      </div>

      {/* ── What to Expect ── */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden max-w-lg">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-black text-gray-900">What to Expect</h2>
        </div>
        <div className="px-5 py-4 flex flex-col gap-3 text-sm text-gray-600">
          <p>Your Genie Concierge is your dedicated point of contact throughout your case.</p>
          <p>As a <strong className="text-gray-900">Concierge</strong> client, you receive:</p>
          <ul className="flex flex-col gap-1.5 ml-4 list-disc text-gray-600">
            <li>Personal welcome call after purchase</li>
            <li>Proactive calls at important milestones</li>
            <li>Priority callbacks and support</li>
            <li>Document-ready call to confirm access</li>
            <li>Completion/thank-you call</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ClientCareTeam;
