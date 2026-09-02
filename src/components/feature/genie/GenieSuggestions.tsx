import { useTranslation } from 'react-i18next';

interface GenieSuggestionsProps {
  onSuggest: (text: string) => void;
  disabled?: boolean;
}

const SUGGESTION_KEYS = [
  'genie.suggestion.services',
  'genie.suggestion.divorceProcess',
  'genie.suggestion.cost',
  'genie.suggestion.getStarted',
] as const;

const GenieSuggestions = ({ onSuggest, disabled = false }: GenieSuggestionsProps) => {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTION_KEYS.map((key) => {
        const suggestion = t(key);
        return (
          <button
            key={key}
            onClick={() => onSuggest(suggestion)}
            disabled={disabled}
            className="px-3 py-2 bg-white border border-gray-200 rounded-full text-xs font-bold text-gray-700 text-left cursor-pointer hover:border-[#00cfff] hover:text-gray-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {suggestion}
          </button>
        );
      })}
    </div>
  );
};

export default GenieSuggestions;
