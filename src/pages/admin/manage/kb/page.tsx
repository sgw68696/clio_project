import { BookOpen, Codesandbox } from 'lucide-react';

const TOPICS = [
  { name: 'company', desc: 'Identity, credentials, service area, stats', tokens: '~100' },
  { name: 'services', desc: 'All 6 services, packages, pricing, process', tokens: '~1,200' },
  { name: 'products', desc: 'Shopify store overview and categories', tokens: '~150' },
  { name: 'pricing', desc: 'Flat-fee model, court fees, BNPL', tokens: '~400' },
  { name: 'faq', desc: '16 Q&As across 5 categories', tokens: '~700' },
  { name: 'purchase_flow', desc: 'Buying journey and post-checkout', tokens: '~300' },
  { name: 'payments', desc: 'Payment methods, tracking, refunds', tokens: '~250' },
    { name: 'accounts', desc: 'Accounts, login, client portal', tokens: '~120' },
  { name: 'support', desc: 'Contact info, hours, escalation rules', tokens: '~150' },
  { name: 'policies', desc: 'Published policy summaries', tokens: '~300' },
  { name: 'navigation', desc: 'Question-type to page mapping', tokens: '~150' },
];

const AdminKB = () => {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-[#00cfff]/10 border border-[#00cfff]/30 rounded-xl px-4 py-3 flex items-center gap-3">
        <Codesandbox className="w-5 h-5 text-[#009ab8] flex-shrink-0" />
        <p className="text-xs text-gray-700">
          These are the topic modules the Genie selects from based on the user's query. Topic-based selection
          keeps each request around <strong>1,500-2,000 tokens</strong> instead of the full KB.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {TOPICS.map((t) => (
          <div key={t.name} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-900 text-[#00cfff] flex-shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <p className="text-sm font-black text-gray-900 font-mono">{t.name}</p>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">{t.desc}</p>
            <p className="text-14px text-gray-400 font-bold mt-auto pt-2">≈ {t.tokens} tokens</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-400 text-center">
        Editing is read-only in the UI for now. Manage content directly in{' '}
        <code className="bg-gray-100 px-1.5 py-0.5 rounded">supabase/functions/_shared/genie/kb/</code>
        {' '}(live editing coming soon).
      </p>
    </div>
  );
};

export default AdminKB;
