import { useState } from 'react';
import type { FamilyForm, FormStage } from '@/components/feature/family-law/types';

interface FormLibrarySectionProps {
  title: string;
  intro: string;
  stages: FormStage[];
  forms: FamilyForm[];
  checkedIds: string[];
  onToggle: (form: FamilyForm) => void;
  customForms: string[];
  onAddCustom: (value: string) => void;
  onRemoveCustom: (index: number) => void;
  addCustomLabel?: string;
}

const FormLibrarySection = ({
  title,
  intro,
  stages,
  forms,
  checkedIds,
  onToggle,
  customForms,
  onAddCustom,
  onRemoveCustom,
  addCustomLabel = 'Add a form not listed here',
}: FormLibrarySectionProps) => {
  const [customValue, setCustomValue] = useState('');
  const [openStageId, setOpenStageId] = useState<string | null>(stages[0]?.id ?? null);

  const handleAddCustom = () => {
    const trimmed = customValue.trim();
    if (!trimmed) return;
    onAddCustom(trimmed);
    setCustomValue('');
  };

  return (
    <div>
      <div className="mb-5 pb-4 border-b border-gray-100">
        <h3 className="text-lg lg:text-xl font-black text-gray-900 leading-snug mb-1.5">
          {title}
        </h3>
        <p className="text-xs text-gray-600 leading-relaxed max-w-2xl">{intro}</p>
      </div>

      <div className="flex flex-col gap-3">
        {stages.map((stage) => {
          const stageForms = forms.filter((form) => form.stage === stage.id);
          if (!stageForms.length) return null;

          const isOpen = openStageId === stage.id;
          const selectedCount = stageForms.filter((form) => checkedIds.includes(form.id)).length;

          return (
            <div
              key={stage.id}
              className="rounded-xl border bg-white overflow-hidden"
              style={{ borderColor: isOpen ? '#00cfff' : '#eef0f3' }}
            >
              <button
                type="button"
                onClick={() => setOpenStageId(isOpen ? null : stage.id)}
                aria-expanded={isOpen}
                className="w-full flex items-start justify-between gap-4 px-5 py-4 text-left cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-2 transition-colors ${
                      isOpen ? 'bg-[#00cfff]' : 'bg-gray-300'
                    }`}
                  ></span>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-gray-900 leading-snug">{stage.title}</p>
                    <p className="text-[11px] text-gray-500 leading-relaxed mt-0.5">
                      {stage.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {stageForms.length} form{stageForms.length === 1 ? '' : 's'}
                      </span>
                      {selectedCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-[#009ab8] bg-[#00cfff]/15 px-2 py-0.5 rounded-full">
                          <i className="ri-check-line"></i>
                          {selectedCount} chosen
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div
                  className={`w-7 h-7 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${
                    isOpen ? 'bg-[#00cfff] text-gray-900' : 'bg-gray-50 text-gray-500'
                  }`}
                >
                  <i className={`${isOpen ? 'ri-subtract-line' : 'ri-add-line'} text-sm`}></i>
                </div>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-4 flex flex-col gap-2.5 border-t border-gray-100 pt-4">
                  {stageForms.map((form) => {
                    const checked = checkedIds.includes(form.id);
                    return (
                      <div
                        key={form.id}
                        className={`rounded-lg border bg-white transition-colors ${
                          checked ? 'border-[#00cfff]' : 'border-gray-100'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 p-4">
                          <button
                            type="button"
                            onClick={() => onToggle(form)}
                            aria-pressed={checked}
                            aria-label={`${checked ? 'Uncheck' : 'Check'} ${form.code}`}
                            className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border-2 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#00cfff] border-[#00cfff]'
                                : 'bg-white border-gray-300 hover:border-gray-400'
                            }`}
                          >
                            {checked && (
                              <i className="ri-check-line text-white text-xs font-black"></i>
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <span className="inline-block text-[11px] font-black text-[#009ab8] bg-[#00cfff]/10 px-2 py-0.5 rounded-md">
                              {form.code}
                            </span>
                            <p className="text-sm font-black text-gray-900 mt-1.5 leading-snug">
                              {form.name}
                            </p>
                            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                              {form.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Custom form */}
      <div className="mt-7 rounded-lg border border-dashed border-gray-200 bg-[#fafcff] p-5">
        <h3 className="text-sm font-black text-gray-900 mb-1">{addCustomLabel}</h3>
        <p className="text-xs text-gray-500 mb-3 leading-relaxed">
          Enter the form exactly as you chose it and we&apos;ll include it with your request.
        </p>
        <label
          htmlFor="custom-form-input"
          className="block text-xs font-semibold text-gray-700 mb-2"
        >
          Form number and name, exactly as you chose it.
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="custom-form-input"
            type="text"
            value={customValue}
            maxLength={120}
            onChange={(e) => setCustomValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            placeholder="e.g. FL-105 Declaration Under UCCJEA"
            className="flex-1 min-w-0 text-sm px-3.5 py-2.5 rounded-md border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#00cfff] transition-colors"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            disabled={!customValue.trim()}
            className="flex-shrink-0 bg-gray-900 text-white text-sm font-black px-5 py-2.5 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add form
          </button>
        </div>

        {customForms.length > 0 && (
          <ul className="flex flex-wrap gap-2 mt-4">
            {customForms.map((custom, index) => (
              <li
                key={`${custom}-${index}`}
                className="flex items-center gap-2 bg-white border border-gray-200 rounded-full pl-3 pr-1.5 py-1"
              >
                <span className="text-xs text-gray-700 max-w-[220px] truncate">{custom}</span>
                <button
                  type="button"
                  onClick={() => onRemoveCustom(index)}
                  aria-label={`Remove ${custom}`}
                  className="w-5 h-5 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer transition-colors"
                >
                  <i className="ri-close-line text-xs"></i>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default FormLibrarySection;