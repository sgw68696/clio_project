import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_INPUT_LENGTH } from './genieService';

interface GenieInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
}

const GenieInput = ({ onSend, disabled = false }: GenieInputProps) => {
  const { t } = useTranslation();
  const [value, setValue] = useState('');

  const canSend = !disabled && value.trim().length > 0;

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value.slice(0, MAX_INPUT_LENGTH));
  };

  const handleSubmit = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue('');
    document.getElementById('genie-input')?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-gray-100 bg-white px-3 py-3">
      <div className="flex items-end gap-2">
        <textarea
          id="genie-input"
          rows={1}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={t('genie.placeholder')}
          maxLength={MAX_INPUT_LENGTH}
          aria-label={t('genie.messageAria')}
          className="flex-1 resize-none overflow-hidden border border-gray-200 rounded-xl px-3.5 py-2.5 text-[14px] leading-5 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
        />
        <button
          onClick={handleSubmit}
          disabled={!canSend}
          aria-label={t('genie.sendAria')}
          className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-[#00cfff] text-gray-900 rounded-full cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <i className="ri-send-plane-2-fill text-base"></i>
        </button>
      </div>
      {value.length >= MAX_INPUT_LENGTH - 200 && (
        <p className="text-13px text-gray-400 text-right mt-1">
          {value.length}/{MAX_INPUT_LENGTH}
        </p>
      )}
    </div>
  );
};

export default GenieInput;
