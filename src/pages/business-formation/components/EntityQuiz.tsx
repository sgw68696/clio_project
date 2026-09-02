import { useState } from 'react';

type EntityType = 'llc' | 'scorp' | 'soleprop';
type EduEntityType = 'soleprop' | 'llc' | 'scorp' | 'ccorp';

interface QuizQuestion {
  id: string;
  question: string;
  options: { label: string; value: string; icon: string }[];
}

const questions: QuizQuestion[] = [
  {
    id: 'stage',
    question: 'Where are you in your business journey?',
    options: [
      { label: 'Just starting out / side hustle', value: 'starting', icon: 'ri-seedling-line' },
      { label: 'Already operating, need to formalize', value: 'operating', icon: 'ri-store-line' },
      { label: 'Growing fast, need more structure', value: 'growing', icon: 'ri-rocket-line' },
    ],
  },
  {
    id: 'liability',
    question: 'How important is protecting your personal assets?',
    options: [
      { label: 'Very important — I have assets to protect', value: 'high', icon: 'ri-shield-check-line' },
      { label: 'Somewhat — I want some protection', value: 'medium', icon: 'ri-shield-line' },
      { label: 'Not a priority right now', value: 'low', icon: 'ri-shield-cross-line' },
    ],
  },
  {
    id: 'income',
    question: "What's your expected annual business income?",
    options: [
      { label: 'Under $40,000', value: 'low', icon: 'ri-money-dollar-circle-line' },
      { label: '$40,000 – $100,000', value: 'mid', icon: 'ri-coins-line' },
      { label: 'Over $100,000', value: 'high', icon: 'ri-bank-line' },
    ],
  },
  {
    id: 'partners',
    question: 'Will you have business partners or investors?',
    options: [
      { label: 'No — just me', value: 'solo', icon: 'ri-user-line' },
      { label: 'Yes — 1 or 2 partners', value: 'small', icon: 'ri-group-line' },
      { label: 'Yes — multiple partners or investors', value: 'multi', icon: 'ri-team-line' },
    ],
  },
  {
    id: 'complexity',
    question: 'How much admin work are you willing to handle?',
    options: [
      { label: 'Minimal — keep it simple', value: 'minimal', icon: 'ri-leaf-line' },
      { label: 'Some — I can handle basic paperwork', value: 'some', icon: 'ri-file-list-line' },
      { label: 'Fine with it — I want maximum benefits', value: 'full', icon: 'ri-briefcase-line' },
    ],
  },
];

interface Result {
  entity: EntityType;
  title: string;
  subtitle: string;
  reasons: string[];
  caveat: string;
  icon: string;
  ctaLabel: string;
}

const getResult = (answers: Record<string, string>): Result => {
  let llcScore = 0;
  let scorpScore = 0;
  let solepropScore = 0;

  if (answers.stage === 'starting') solepropScore += 2;
  if (answers.stage === 'operating') llcScore += 2;
  if (answers.stage === 'growing') { llcScore += 1; scorpScore += 2; }

  if (answers.liability === 'high') { llcScore += 3; scorpScore += 2; }
  if (answers.liability === 'medium') { llcScore += 2; solepropScore += 1; }
  if (answers.liability === 'low') solepropScore += 3;

  if (answers.income === 'low') solepropScore += 3;
  if (answers.income === 'mid') llcScore += 3;
  if (answers.income === 'high') { scorpScore += 4; llcScore += 1; }

  if (answers.partners === 'solo') { solepropScore += 1; llcScore += 1; }
  if (answers.partners === 'small') llcScore += 3;
  if (answers.partners === 'multi') { llcScore += 2; scorpScore += 2; }

  if (answers.complexity === 'minimal') solepropScore += 3;
  if (answers.complexity === 'some') llcScore += 3;
  if (answers.complexity === 'full') { scorpScore += 3; llcScore += 1; }

  const max = Math.max(llcScore, scorpScore, solepropScore);

  if (max === solepropScore && solepropScore > llcScore) {
    return {
      entity: 'soleprop',
      title: 'Sole Proprietorship',
      subtitle: 'A common starting point for early-stage or low-overhead businesses.',
      reasons: [
        'Many early-stage or side-hustle owners consider this structure',
        'Lower administrative requirements to get started quickly',
        'Simple setup with minimal ongoing compliance',
        'A DBA allows operating under a separate business name',
      ],
      caveat: 'Keep in mind: sole props offer no personal liability protection. As your business grows, many people transition to an LLC — and we can help with that too.',
      icon: '🚀',
      ctaLabel: 'View Sole Prop Package Options',
    };
  }

  if (max === scorpScore && scorpScore > llcScore) {
    return {
      entity: 'scorp',
      title: 'S-Corp',
      subtitle: 'A structure commonly associated with tax efficiency at higher income levels.',
      reasons: [
        'Often considered by those with higher net profit seeking tax savings',
        'Allows splitting income between salary and distributions',
        'Associated with greater tax efficiency as a business scales',
        'Involves corporate formalities such as bylaws and meeting minutes',
      ],
      caveat: "S-Corp election is often considered when net profit exceeds $80K. If you're not there yet, an LLC is a common starting point — S-Corp status can be elected later.",
      icon: '🏛️',
      ctaLabel: 'View S-Corp Package Options',
    };
  }

  return {
    entity: 'llc',
    title: 'LLC',
    subtitle: 'The most commonly chosen structure — flexible and widely used.',
    reasons: [
      'Provides personal liability separation from business obligations',
      'Flexible for solo founders and multi-member arrangements',
      'Can be taxed as a sole prop, partnership, or S-Corp',
      'Generally fewer formalities than a corporation',
    ],
    caveat: 'An LLC is a common foundation for many businesses. Once net profit exceeds $80K, many owners consider S-Corp taxation on top of their LLC for additional savings.',
    icon: '🏢',
    ctaLabel: 'View LLC Package Options',
  };
};

// ─── Education Data (4 structures) ───────────────────────────────────────────
const ENTITY_EDUCATION: {
  id: EduEntityType;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  iconColor: string;
  badgeColor: string;
  tagline: string;
  overview: string;
  keyFacts: { icon: string; text: string }[];
  considerations: { icon: string; color: string; text: string }[];
  commonUses: string[];
  weOffer: boolean;
}[] = [
  {
    id: 'soleprop',
    name: 'Sole Proprietorship / DBA',
    shortName: 'Sole Prop',
    icon: 'ri-user-star-line',
    color: 'bg-orange-50 border-orange-100',
    iconColor: 'text-orange-500',
    badgeColor: 'bg-orange-100 text-orange-700',
    tagline: 'Simplest to start',
    weOffer: true,
    overview:
      'A sole proprietorship is the simplest business structure — you and your business are legally the same entity. No formal state registration is required beyond applicable business licenses. A DBA ("Doing Business As") lets you operate under a trade name without forming a separate entity.',
    keyFacts: [
      { icon: 'ri-check-line', text: 'No formal state entity registration required' },
      { icon: 'ri-check-line', text: 'Business income reported on personal tax return (Schedule C)' },
      { icon: 'ri-check-line', text: 'DBA registration lets you operate under a trade name' },
      { icon: 'ri-check-line', text: 'Minimal ongoing compliance requirements' },
    ],
    considerations: [
      { icon: 'ri-error-warning-line', color: 'text-orange-500', text: 'No liability separation — personal assets exposed to business debts and lawsuits' },
      { icon: 'ri-error-warning-line', color: 'text-orange-500', text: 'All net profit subject to self-employment tax (~15.3%)' },
      { icon: 'ri-error-warning-line', color: 'text-orange-500', text: 'May appear less formal to clients, banks, or vendors' },
    ],
    commonUses: ['Freelancers & consultants', 'Side hustles', 'Early-stage testing', 'Low-risk service businesses'],
  },
  {
    id: 'llc',
    name: 'LLC',
    shortName: 'LLC',
    icon: 'ri-building-4-line',
    color: 'bg-[#00cfff]/5 border-[#00cfff]/20',
    iconColor: 'text-[#00cfff]',
    badgeColor: 'bg-[#00cfff]/15 text-black',
    tagline: 'Most popular choice',
    weOffer: true,
    overview:
      'A Limited Liability Company (LLC) is a state-registered business entity that creates a legal separation between you and your business. It combines the liability protection of a corporation with the operational simplicity of a sole proprietorship, making it one of the most widely used structures.',
    keyFacts: [
      { icon: 'ri-check-line', text: 'Personal liability separation from business debts (when properly maintained)' },
      { icon: 'ri-check-line', text: 'Flexible tax treatment — can be taxed as sole prop, partnership, or S-Corp' },
      { icon: 'ri-check-line', text: 'Works for solo founders and multi-member setups' },
      { icon: 'ri-check-line', text: 'Requires an Operating Agreement and annual filings' },
    ],
    considerations: [
      { icon: 'ri-information-line', color: 'text-[#00cfff]', text: 'Protection can be lost ("piercing the veil") if personal and business finances are commingled' },
      { icon: 'ri-information-line', color: 'text-[#00cfff]', text: 'California LLCs pay an $800/year minimum franchise tax regardless of income' },
      { icon: 'ri-information-line', color: 'text-[#00cfff]', text: 'Annual Statement of Information required with CA Secretary of State' },
    ],
    commonUses: ['Small to mid-size businesses', 'Real estate holdings', 'Service businesses', 'Multi-member ventures'],
  },
  {
    id: 'scorp',
    name: 'S-Corporation',
    shortName: 'S-Corp',
    icon: 'ri-government-line',
    color: 'bg-emerald-50 border-emerald-100',
    iconColor: 'text-emerald-600',
    badgeColor: 'bg-emerald-100 text-emerald-700',
    tagline: 'Tax efficiency focus',
    weOffer: true,
    overview:
      'An S-Corporation is a federal tax election (IRS Form 2553) — not a standalone entity type. You form an LLC or Corporation first, then elect S-Corp tax treatment. This allows business profit to be split between owner salary and distributions, which may affect self-employment tax obligations at higher income levels.',
    keyFacts: [
      { icon: 'ri-check-line', text: 'Tax status elected via IRS Form 2553 after forming an LLC or Corp' },
      { icon: 'ri-check-line', text: 'Profit can be split into salary + distributions' },
      { icon: 'ri-check-line', text: 'Often considered when annual net profit exceeds $60K–$80K' },
      { icon: 'ri-check-line', text: 'Liability protection flows from the underlying LLC or Corp' },
    ],
    considerations: [
      { icon: 'ri-error-warning-line', color: 'text-emerald-600', text: 'Must pay yourself a "reasonable salary" — IRS scrutiny if set too low' },
      { icon: 'ri-error-warning-line', color: 'text-emerald-600', text: 'More compliance: payroll, annual minutes, bylaws, shareholder restrictions' },
      { icon: 'ri-error-warning-line', color: 'text-emerald-600', text: 'Limited to 100 shareholders; all must be U.S. citizens or permanent residents' },
    ],
    commonUses: ['Established businesses scaling revenue', 'Owners with high self-employment tax', 'Professionals — doctors, consultants, contractors'],
  },
  {
    id: 'ccorp',
    name: 'C-Corporation',
    shortName: 'C-Corp',
    icon: 'ri-building-2-line',
    color: 'bg-violet-50 border-violet-100',
    iconColor: 'text-violet-600',
    badgeColor: 'bg-violet-100 text-violet-700',
    tagline: 'Investor-ready structure',
    weOffer: true,
    overview:
      'A C-Corporation is a separate legal entity owned by shareholders. Unlike an LLC or S-Corp, a C-Corp is taxed at the corporate level — and shareholders also pay tax on dividends (often called "double taxation"). C-Corps are commonly associated with venture-backed startups and businesses seeking to raise institutional capital or issue stock options.',
    keyFacts: [
      { icon: 'ri-check-line', text: 'Strong liability protection for shareholders' },
      { icon: 'ri-check-line', text: 'Can issue multiple classes of stock (common, preferred)' },
      { icon: 'ri-check-line', text: 'No limit on number or type of shareholders' },
      { icon: 'ri-check-line', text: 'Eligible for qualified small business stock (QSBS) tax exclusions' },
    ],
    considerations: [
      { icon: 'ri-error-warning-line', color: 'text-violet-600', text: 'Subject to "double taxation" — corporate profits taxed at entity level, then dividends taxed to shareholders' },
      { icon: 'ri-error-warning-line', color: 'text-violet-600', text: 'Most compliance-heavy structure: board minutes, bylaws, annual meetings, stock records' },
      { icon: 'ri-error-warning-line', color: 'text-violet-600', text: 'Generally more complex and costly to maintain than an LLC or S-Corp' },
    ],
    commonUses: ['Venture-backed startups', 'Businesses seeking outside investors', 'Companies planning to issue stock options', 'High-growth technology companies'],
  },
];

// ─── Comparison table rows ────────────────────────────────────────────────────
const COMPARE_ROWS: {
  label: string;
  soleprop: string;
  llc: string;
  scorp: string;
  ccorp: string;
  highlight?: boolean;
}[] = [
  { label: 'Liability Protection', soleprop: 'None', llc: 'Yes — when maintained', scorp: 'Yes (via LLC/Corp)', ccorp: 'Yes — strong' },
  { label: 'Formation Complexity', soleprop: 'Minimal', llc: 'Low–Medium', scorp: 'Medium', ccorp: 'High' },
  { label: 'Tax Treatment', soleprop: 'Schedule C (personal)', llc: 'Pass-through (flexible)', scorp: 'Pass-through + salary split', ccorp: 'Corporate rate + dividends' },
  { label: 'Self-Employment Tax', soleprop: 'All net profit', llc: 'All net profit (default)', scorp: 'Salary portion only', ccorp: 'Not applicable (W-2)' },
  { label: 'Double Taxation Risk', soleprop: 'No', llc: 'No', scorp: 'No', ccorp: 'Yes — corporate + dividend' },
  { label: 'Ongoing Compliance', soleprop: 'Very low', llc: 'Low–Moderate', scorp: 'Moderate–High', ccorp: 'High' },
  { label: 'Number of Owners', soleprop: 'One only', llc: 'One or more', scorp: 'Up to 100 (U.S. only)', ccorp: 'Unlimited' },
  { label: 'Investor Friendly', soleprop: 'No', llc: 'Limited', scorp: 'Limited', ccorp: 'Yes — preferred by VCs' },
  { label: 'CA Min. Franchise Tax', soleprop: 'None', llc: '$800/year', scorp: '$800/year + 1.5% net income', ccorp: '8.84% net income (min $800)' },
  { label: 'We Prepare Documents', soleprop: 'Yes', llc: 'Yes', scorp: 'Yes', ccorp: 'Yes', highlight: true },
];

// ─── Deep dive data ───────────────────────────────────────────────────────────
const RESULT_DEEP_DIVE: Record<EntityType, { sections: { heading: string; body: string }[] }> = {
  soleprop: {
    sections: [
      {
        heading: 'How a Sole Prop / DBA works',
        body: 'You are your business. All income and expenses flow through your personal tax return (Schedule C). A DBA ("Doing Business As") lets you operate under a trade name — for example, "Jane Smith" could operate as "Sunrise Creative Studio" — but it does not create a separate legal entity.',
      },
      {
        heading: 'Taxes (general information only)',
        body: 'All net profit is generally subject to self-employment tax (approximately 15.3% on the first ~$168K) plus income tax. No separate business return is filed. Quarterly estimated tax payments may be required. This is general information — consult a CPA for your specific situation.',
      },
      {
        heading: 'Liability exposure',
        body: 'There is no legal wall between you and your business. If your business is sued or cannot pay its debts, your personal assets — savings, car, home — may be at risk. This is the primary reason many business owners transition to an LLC as they grow.',
      },
      {
        heading: 'California-specific notes',
        body: 'California requires DBA ("Fictitious Business Name") registration with your county clerk. The filing must typically be published in a local newspaper within 30 days. There is no annual franchise tax for sole proprietors, but local business license fees may apply.',
      },
    ],
  },
  llc: {
    sections: [
      {
        heading: 'How an LLC works',
        body: 'An LLC is formed by filing Articles of Organization with the California Secretary of State. Once approved, the LLC exists as a separate legal entity — it can enter contracts, own property, and be sued independently from its owners (called "members"). The Operating Agreement defines governance and member rights.',
      },
      {
        heading: 'Taxes (general information only)',
        body: 'By default, a single-member LLC is taxed as a sole proprietorship and a multi-member LLC as a partnership — profit flows to your personal return. You can elect S-Corp tax treatment (IRS Form 2553). California LLCs pay a minimum $800 franchise tax per year, plus an LLC fee on gross receipts above $250K. This is general information — consult a CPA for your specific situation.',
      },
      {
        heading: 'Liability protection',
        body: "Your personal assets are generally shielded from business debts and lawsuits — as long as you keep finances separate, maintain LLC formalities, and don't personally guarantee business debts. Courts can \"pierce the veil\" and hold members personally liable if the LLC is improperly maintained.",
      },
      {
        heading: 'California-specific notes',
        body: 'California LLCs must file a Statement of Information within 90 days of formation and every two years thereafter. The $800 minimum franchise tax is due by the 15th day of the 4th month after formation. California does not offer a first-year franchise tax waiver for LLCs.',
      },
    ],
  },
  scorp: {
    sections: [
      {
        heading: 'How an S-Corp works',
        body: 'S-Corp is a federal tax election, not a business entity type. You first form an LLC (or Corporation), then file IRS Form 2553 to elect S-Corp treatment. Once approved, the business is taxed as a pass-through entity — profit can be split between W-2 salary and distributions.',
      },
      {
        heading: 'The tax angle (general information only)',
        body: "Self-employment tax (15.3%) generally applies only to the salary portion of income — not to distributions. The actual savings depend on many variables including income level, reasonable salary determinations, and state tax rules. This is general educational information only — consult a licensed CPA or tax professional to evaluate your specific situation. We do not provide tax advice.",
      },
      {
        heading: 'Compliance requirements',
        body: 'S-Corps require significantly more ongoing compliance: payroll processing, quarterly payroll tax deposits, W-2 issuance, annual meeting minutes, bylaws, and shareholder restrictions. California levies a 1.5% franchise tax on S-Corp net income, with a minimum of $800/year.',
      },
      {
        heading: 'California-specific notes',
        body: 'California requires a separate CA S-Corp election (Form 3560) in addition to the federal Form 2553. S-Corp status must be elected within a specific window — generally within 75 days of the start of the tax year for which it is to be effective. Late elections may not be accepted.',
      },
    ],
  },
};

// ─── Disclaimer Banner ────────────────────────────────────────────────────────
const DisclaimerBanner = ({ compact = false }: { compact?: boolean }) => (
  <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3">
    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
      <i className="ri-error-warning-line text-amber-600 text-sm"></i>
    </div>
    <div className="flex flex-col gap-1">
      <p className="text-xs font-black text-amber-800 uppercase tracking-wide">Strictly Educational — Not Legal or Tax Advice</p>
      {!compact && (
        <p className="text-[11px] text-amber-700 leading-relaxed">
          All information on this page is provided for general educational purposes only. It does not constitute legal, tax, or financial advice and should not be relied upon as such. The Legal Document Genie is a Registered Legal Document Assistant (LDA #2018007072) — we prepare documents based on the option you select. We do not recommend, advise, or determine which business structure is appropriate for your situation. All decisions are solely your responsibility. Please consult a licensed attorney and/or CPA before making any business structure decisions.
        </p>
      )}
      {compact && (
        <p className="text-[11px] text-amber-700 leading-relaxed">
          General educational information only — not legal, tax, or financial advice. The Legal Document Genie (LDA #2018007072) does not advise on structure selection. Consult a licensed attorney or CPA.
        </p>
      )}
    </div>
  </div>
);

// ─── Comparison Table ─────────────────────────────────────────────────────────
const CompareTable = () => {
  const cols = [
    { key: 'soleprop', label: 'Sole Prop', icon: 'ri-user-star-line', color: 'text-orange-500' },
    { key: 'llc', label: 'LLC', icon: 'ri-building-4-line', color: 'text-[#00cfff]' },
    { key: 'scorp', label: 'S-Corp', icon: 'ri-government-line', color: 'text-emerald-600' },
    { key: 'ccorp', label: 'C-Corp', icon: 'ri-building-2-line', color: 'text-violet-600' },
  ] as const;

  return (
    <div className="flex flex-col gap-0 border border-gray-100 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gray-900 px-5 py-4 flex items-center gap-2.5">
        <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
          <i className="ri-bar-chart-grouped-line text-[#00cfff] text-sm"></i>
        </div>
        <p className="text-xs font-black text-white uppercase tracking-widest">Side-by-Side Comparison</p>
        <span className="ml-auto text-[10px] text-white/40 font-semibold">For educational purposes only</span>
      </div>
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="px-4 py-3 text-[10px] font-black text-gray-400 uppercase tracking-widest w-[28%]">Category</th>
              {cols.map((c) => (
                <th key={c.key} className="px-3 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-gray-100">
                      <i className={`${c.icon} text-sm ${c.color}`}></i>
                    </div>
                    <span className="text-[11px] font-black text-gray-700">{c.label}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {COMPARE_ROWS.map((row) => (
              <tr key={row.label} className={row.highlight ? 'bg-[#00cfff]/5' : 'bg-white hover:bg-gray-50/50 transition-colors'}>
                <td className="px-4 py-3">
                  <span className={`text-[11px] font-black ${row.highlight ? 'text-black' : 'text-gray-600'}`}>{row.label}</span>
                </td>
                {cols.map((c) => {
                  const val = row[c.key];
                  const isNo = val === 'None' || val === 'No' || val === 'Not at this time' || val === 'Not applicable (W-2)';
                  const isYes = val === 'Yes' || val.startsWith('Yes');
                  return (
                    <td key={c.key} className="px-3 py-3 text-center">
                      <span className={`text-[11px] leading-snug ${
                        row.highlight && val === 'Yes'
                          ? 'font-black text-emerald-700'
                          : row.highlight && (val === 'Not at this time')
                          ? 'font-semibold text-gray-400 italic'
                          : isYes
                          ? 'text-emerald-700 font-semibold'
                          : isNo
                          ? 'text-gray-400 font-semibold'
                          : 'text-gray-600 font-medium'
                      }`}>
                        {val}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
        <p className="text-[10px] text-gray-400 leading-relaxed">
          This comparison is for general educational purposes only and does not constitute legal, tax, or financial advice. Information is generalized — your actual situation may differ. The Legal Document Genie (LDA #2018007072) does not advise on which structure to select. Consult a licensed attorney or CPA.
        </p>
      </div>
    </div>
  );
};

// ─── Entity Education Panel ───────────────────────────────────────────────────
const EntityEducationPanel = ({ activeTab, onTabChange }: { activeTab: EduEntityType; onTabChange: (e: EduEntityType) => void }) => {
  const active = ENTITY_EDUCATION.find((e) => e.id === activeTab) ?? ENTITY_EDUCATION[1];

  return (
    <div className="flex flex-col gap-0 border border-gray-100 rounded-2xl overflow-hidden bg-white">
      {/* Tab bar */}
      <div className="grid grid-cols-4 border-b border-gray-100">
        {ENTITY_EDUCATION.map((ent) => {
          const isActive = active.id === ent.id;
          return (
            <button
              key={ent.id}
              type="button"
              onClick={() => onTabChange(ent.id)}
              className={`flex flex-col items-center gap-1 px-2 py-3.5 text-center cursor-pointer transition-all border-b-2 ${
                isActive ? 'border-black bg-white' : 'border-transparent bg-gray-50 hover:bg-white'
              }`}
            >
              <div className={`w-7 h-7 flex items-center justify-center rounded-lg ${isActive ? 'bg-black' : 'bg-gray-100'}`}>
                <i className={`${ent.icon} text-sm ${isActive ? 'text-[#00cfff]' : 'text-gray-400'}`}></i>
              </div>
              <span className={`text-[11px] font-black leading-tight ${isActive ? 'text-black' : 'text-gray-400'}`}>{ent.shortName}</span>
              {isActive && (
                <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${ent.badgeColor}`}>{ent.tagline}</span>
              )}
              {!ent.weOffer && (
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-400">Info only</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Panel body */}
      <div className="p-5 flex flex-col gap-5">
        {/* Overview */}
        <div>
          <h4 className="text-sm font-black text-black mb-2">{active.name} — Overview</h4>
          <p className="text-xs text-gray-600 leading-relaxed">{active.overview}</p>
        </div>

        {/* Two-col: key facts + considerations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Key Facts</p>
            <ul className="flex flex-col gap-2">
              {active.keyFacts.map((f) => (
                <li key={f.text} className="flex items-start gap-2">
                  <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className={`${f.icon} text-[11px] ${active.iconColor}`}></i>
                  </div>
                  <span className="text-[11px] text-gray-700 leading-snug">{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Things to Know</p>
            <ul className="flex flex-col gap-2">
              {active.considerations.map((c) => (
                <li key={c.text} className="flex items-start gap-2">
                  <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className={`${c.icon} text-[11px] ${c.color}`}></i>
                  </div>
                  <span className="text-[11px] text-gray-600 leading-snug">{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Common uses */}
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Commonly Used By</p>
          <div className="flex flex-wrap gap-1.5">
            {active.commonUses.map((u) => (
              <span key={u} className={`text-[11px] font-semibold px-3 py-1 rounded-full border ${active.color}`}>{u}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Result Deep Dive ─────────────────────────────────────────────────────────
const ResultDeepDive = ({ entity }: { entity: EntityType }) => {
  const [open, setOpen] = useState<number | null>(null);
  const { sections } = RESULT_DEEP_DIVE[entity];

  return (
    <div className="flex flex-col gap-0 border border-gray-100 rounded-2xl overflow-hidden">
      <div className="bg-gray-900 px-5 py-4 flex items-center gap-2.5">
        <div className="w-6 h-6 flex items-center justify-center flex-shrink-0">
          <i className="ri-book-open-line text-[#00cfff] text-sm"></i>
        </div>
        <p className="text-xs font-black text-white tracking-wide uppercase">Deep Dive — How This Structure Works</p>
        <span className="ml-auto text-[10px] text-white/40 font-semibold">Educational only</span>
      </div>
      <div className="divide-y divide-gray-100 bg-white">
        {sections.map((s, i) => (
          <div key={s.heading}>
            <button
              type="button"
              onClick={() => setOpen(open === i ? null : i)}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors text-left"
            >
              <span className="text-sm font-black text-black">{s.heading}</span>
              <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                {open === i
                  ? <i className="ri-arrow-up-s-line text-gray-400 text-base"></i>
                  : <i className="ri-arrow-down-s-line text-gray-400 text-base"></i>
                }
              </div>
            </button>
            {open === i && (
              <div className="px-5 pb-5">
                <p className="text-xs text-gray-600 leading-relaxed">{s.body}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
interface EntityQuizProps {
  onSelectEntity: (entity: EntityType) => void;
}

const EntityQuiz = ({ onSelectEntity }: EntityQuizProps) => {
  const [started, setStarted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [eduTab, setEduTab] = useState<EduEntityType>('llc');

  const handleAnswer = (questionId: string, value: string) => {
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);

    if (currentQ < questions.length - 1) {
      setTimeout(() => setCurrentQ(currentQ + 1), 280);
    } else {
      setTimeout(() => {
        const res = getResult(newAnswers);
        setResult(res);
        const summary = questions.map((q) => {
          const ans = newAnswers[q.id];
          const opt = q.options.find((o) => o.value === ans);
          return { question: q.question, answer: opt?.label ?? ans };
        });
        sessionStorage.setItem('bf_quiz_answers', JSON.stringify(summary));
        sessionStorage.setItem('bf_quiz_result', JSON.stringify({ entity: res.entity, title: res.title }));
        const tierMap: Record<string, string> = { llc: 'fullbuild', scorp: 'empire', soleprop: 'foundation' };
        sessionStorage.setItem('bf_suggested_tier', tierMap[res.entity] ?? 'fullbuild');
      }, 280);
    }
  };

  const reset = () => {
    setStarted(false);
    setCurrentQ(0);
    setAnswers({});
    setResult(null);
  };

  const progress = started ? Math.round(((currentQ + (result ? 1 : 0)) / questions.length) * 100) : 0;

  return (
    <div className="w-full px-6 lg:px-10 pb-16">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl overflow-hidden border-2 border-white/60">

          {/* Header */}
          <div className="bg-black px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 flex items-center justify-center">
                  <i className="ri-questionnaire-line text-[#00cfff] text-lg"></i>
                </div>
                <span className="text-xs font-black tracking-[0.2em] uppercase text-white/40">Entity Quiz</span>
              </div>
              <h2 className="text-2xl lg:text-3xl font-black text-white leading-tight">
                Compare Business Structure Options
              </h2>
              <p className="text-sm text-white/50 mt-0.5">
                5 quick questions &middot; General information only &middot; Not legal or tax advice
              </p>
            </div>
            {started && !result && (
              <div className="flex flex-col gap-1.5 min-w-[140px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-white/40 font-semibold">Question {currentQ + 1} of {questions.length}</span>
                  <span className="text-xs text-[#00cfff] font-black">{progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#00cfff] rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>

          {/* Body */}
          <div className="p-8 lg:p-10">

            {/* ── Not started ── */}
            {!started && (
              <div className="flex flex-col gap-10">
                {/* Top disclaimer */}
                <DisclaimerBanner />

                {/* Intro row */}
                <div className="flex flex-col lg:flex-row gap-10 items-center">
                  <div className="flex-1 flex flex-col gap-5">
                    <p className="text-base text-gray-600 leading-relaxed">
                      Not sure about the difference between an LLC, S-Corp, Sole Proprietorship, or C-Corp? Explore each structure below, then answer 5 quick questions to see which options are commonly associated with your scenario. All information is strictly educational.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { icon: 'ri-time-line', label: 'Takes 60 seconds' },
                        { icon: 'ri-shield-check-line', label: 'No signup required' },
                        { icon: 'ri-lightbulb-line', label: 'Strictly informational' },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-2.5 bg-black/5 rounded-xl px-4 py-3">
                          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                            <i className={`${item.icon} text-black text-base`}></i>
                          </div>
                          <span className="text-xs font-bold text-black/70">{item.label}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => setStarted(true)}
                      className="bg-black text-white font-black text-sm px-8 py-4 whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300 w-fit"
                      style={{ borderRadius: '0' }}
                    >
                      Start the Quiz &rarr;
                    </button>
                  </div>
                  <div className="flex-shrink-0 w-full max-w-[240px]">
                    <div className="w-full h-48 rounded-2xl overflow-hidden">
                      <img
                        src="https://readdy.ai/api/search-image?query=three%20small%20business%20owners%20each%20representing%20different%20business%20structures%20LLC%20corporation%20sole%20proprietor%20standing%20confidently%20in%20a%20bright%20minimal%20studio%20setting%2C%20clean%20white%20background%2C%20professional%20attire%2C%20diverse%20group%2C%20high%20quality%20photography&width=480&height=384&seq=entity-quiz-intro-2&orientation=portrait"
                        alt="Compare business structure options"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                </div>

                {/* ── Education Tabs ── */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 border-t border-gray-100"></div>
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-black rounded-full">
                      <div className="w-4 h-4 flex items-center justify-center">
                        <i className="ri-book-2-line text-[#00cfff] text-xs"></i>
                      </div>
                      <span className="text-[11px] font-black text-white tracking-widest uppercase">Structure Education</span>
                    </div>
                    <div className="flex-1 border-t border-gray-100"></div>
                  </div>
                  <p className="text-xs text-gray-400 text-center leading-relaxed">
                    Explore all four structures — including C-Corp. <strong className="text-gray-700">Strictly educational. Not legal or tax advice.</strong>
                  </p>
                  <EntityEducationPanel activeTab={eduTab} onTabChange={setEduTab} />
                </div>

                {/* ── Comparison Table ── */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 border-t border-gray-100"></div>
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-black rounded-full">
                      <div className="w-4 h-4 flex items-center justify-center">
                        <i className="ri-bar-chart-grouped-line text-[#00cfff] text-xs"></i>
                      </div>
                      <span className="text-[11px] font-black text-white tracking-widest uppercase">Side-by-Side Comparison</span>
                    </div>
                    <div className="flex-1 border-t border-gray-100"></div>
                  </div>
                  <CompareTable />
                </div>
              </div>
            )}

            {/* ── Active question ── */}
            {started && !result && (
              <div className="flex flex-col gap-6 max-w-2xl mx-auto">
                <div className="flex flex-col gap-2">
                  <div className="flex gap-1.5 mb-1">
                    {questions.map((_, i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-all duration-300 ${i < currentQ ? 'bg-black' : i === currentQ ? 'bg-[#00cfff]' : 'bg-black/10'}`}
                      ></div>
                    ))}
                  </div>
                  <h3 className="text-xl font-black text-black leading-snug">
                    {questions[currentQ].question}
                  </h3>
                </div>
                <div className="flex flex-col gap-3">
                  {questions[currentQ].options.map((opt) => {
                    const isSelected = answers[questions[currentQ].id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleAnswer(questions[currentQ].id, opt.value)}
                        className={`flex items-center gap-4 px-5 py-4 rounded-xl border-2 text-left cursor-pointer transition-all duration-200 group ${
                          isSelected
                            ? 'border-black bg-black text-white'
                            : 'border-black/10 bg-black/[0.02] hover:border-black hover:bg-black/5 text-black'
                        }`}
                      >
                        <div className={`w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${isSelected ? 'bg-white/10' : 'bg-black/5 group-hover:bg-black/10'}`}>
                          <i className={`${opt.icon} text-lg ${isSelected ? 'text-[#00cfff]' : 'text-black'}`}></i>
                        </div>
                        <span className="text-sm font-bold">{opt.label}</span>
                        {isSelected && (
                          <div className="ml-auto w-6 h-6 flex items-center justify-center flex-shrink-0">
                            <i className="ri-check-line text-[#00cfff] text-base font-black"></i>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={reset}
                  className="text-xs text-black/30 hover:text-black/60 cursor-pointer transition-colors w-fit"
                >
                  &larr; Start over
                </button>
              </div>
            )}

            {/* ── Result ── */}
            {result && (
              <div className="flex flex-col gap-7 max-w-2xl mx-auto">

                {/* Result header */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-[#00cfff]/20">
                      <i className="ri-check-double-line text-black text-base"></i>
                    </div>
                    <span className="text-xs font-black tracking-widest uppercase text-black/40">Based on Common Scenarios — Educational Only</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-5xl">{result.icon}</div>
                    <div>
                      <h3 className="text-3xl font-black text-black leading-tight">{result.title}</h3>
                      <p className="text-sm text-gray-500 mt-1">{result.subtitle}</p>
                    </div>
                  </div>
                </div>

                {/* Why this entity */}
                <div className="bg-black rounded-2xl p-6 flex flex-col gap-4">
                  <p className="text-xs font-black tracking-widest uppercase text-white/40">Common reasons people in similar situations consider this</p>
                  <ul className="flex flex-col gap-2.5">
                    {result.reasons.map((r) => (
                      <li key={r} className="flex items-start gap-3 text-sm text-white/80">
                        <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <i className="ri-check-line text-[#00cfff] font-black text-sm"></i>
                        </div>
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Caveat */}
                <div className="flex items-start gap-3 bg-black/5 rounded-xl px-5 py-4">
                  <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i className="ri-information-line text-black/40 text-base"></i>
                  </div>
                  <p className="text-xs text-black/50 leading-relaxed">{result.caveat}</p>
                </div>

                {/* Deep dive */}
                <ResultDeepDive entity={result.entity} />

                {/* Full disclaimer */}
                <DisclaimerBanner />

                {/* Answer summary */}
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-black tracking-widest uppercase text-black/30">Your answers</p>
                  <div className="flex flex-wrap gap-2">
                    {questions.map((q) => {
                      const ans = answers[q.id];
                      const opt = q.options.find((o) => o.value === ans);
                      return opt ? (
                        <span key={q.id} className="flex items-center gap-1.5 text-xs bg-black/5 text-black/60 font-semibold px-3 py-1.5 rounded-full whitespace-nowrap">
                          <i className={`${opt.icon} text-xs`}></i>
                          {opt.label}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>

                {/* CTAs */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    onClick={() => {
                      onSelectEntity(result.entity);
                      const el = document.getElementById('packages');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex-1 bg-black text-white font-black text-sm py-4 px-6 whitespace-nowrap cursor-pointer hover:bg-[#00cfff] hover:text-black transition-all duration-300 text-center"
                    style={{ borderRadius: '0' }}
                  >
                    {result.ctaLabel} &rarr;
                  </button>
                  <button
                    onClick={reset}
                    className="flex items-center justify-center gap-2 border-2 border-black/20 text-black/60 font-bold text-sm py-4 px-6 whitespace-nowrap cursor-pointer hover:border-black hover:text-black transition-all duration-300"
                    style={{ borderRadius: '0' }}
                  >
                    <i className="ri-refresh-line text-sm"></i>
                    Retake Quiz
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EntityQuiz;
