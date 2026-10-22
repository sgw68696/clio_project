import { useTranslation } from 'react-i18next';
import { Scale } from 'lucide-react';
import { prettyDate, type Matter } from '@/lib/client-journey';

interface MatterSelectorProps {
  matters: Matter[];
  selectedMatterId: string | null;
  onSelect: (matterId: string) => void;
}

/**
 * Matters picker shown on the Dashboard and My Journey pages so a client with
 * several purchased services can choose which one the page describes.
 *
 * Props-based on purpose: it must NOT call useClientJourney() itself — every
 * extra hook instance is another full set of Supabase round trips (the same
 * reasoning documented in journey/page.tsx about the Discovery widget).
 * Renders nothing for single-matter accounts, which is every account today.
 */
const MatterSelector = ({ matters, selectedMatterId, onSelect }: MatterSelectorProps) => {
  const { t } = useTranslation();

  if (matters.length < 2) return null;

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5">
      <label
        htmlFor="matter-switcher"
        className="flex items-center gap-2 text-sm font-black text-gray-900 flex-shrink-0"
      >
        <span className="w-7 h-7 rounded-lg bg-[#00cfff]/10 flex items-center justify-center">
          <Scale className="w-4 h-4 text-[#009ab8]" />
        </span>
        {t('journey.matterswitch.label')}
      </label>
      <select
        id="matter-switcher"
        value={selectedMatterId ?? ''}
        onChange={(e) => {
          if (e.target.value) onSelect(e.target.value);
        }}
        className="flex-1 min-w-0 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold text-gray-900 cursor-pointer hover:border-[#00cfff] focus:border-[#00cfff] focus:outline-none transition-colors"
      >
        {matters.map((m) => {
          const name = m.service_name ?? m.matter_type;
          const purchased = prettyDate(m.created_at);
          return (
            <option key={m.id} value={m.id}>
              {purchased ? `${name} — ${purchased}` : name}
            </option>
          );
        })}
      </select>
    </div>
  );
};

export default MatterSelector;
