import type { ChosenForm } from '@/components/feature/family-law/types';

interface FormsChosenPanelProps {
  chosen: ChosenForm[];
  onRemove: (id: string) => void;
  onContinue: () => void;
  packageName?: string | null;
  packageNote?: string;
  /**
   * Pass true while the product catalog is still loading or has errored.
   * Disables the "Continue to Step 3" button so users can't proceed to
   * checkout before we know whether the package can be resolved.
   */
  catalogLoading?: boolean;
}

const FormsChosenPanel = ({
  chosen,
  onRemove,
  onContinue,
  packageName = null,
  packageNote = 'Choose a package above to continue.',
  catalogLoading = false,
}: FormsChosenPanelProps) => {
  const isEmpty = chosen.length === 0;
  const canContinue = !isEmpty && Boolean(packageName) && !catalogLoading;

  return (
    <aside className="rounded-lg border border-gray-100 bg-white p-5 lg:sticky lg:top-28">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-7 h-7 flex items-center justify-center rounded-full bg-[#00cfff]/10 flex-shrink-0">
          <i className="ri-file-list-3-line text-sm text-[#009ab8]"></i>
        </div>
        <h3 className="text-base font-black text-gray-900">Forms you chose</h3>
      </div>

      <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
        We cannot tell you which forms to file or whether a form applies to you. We prepare exactly
        what you choose.
      </p>

      {isEmpty ? (
        <div className="rounded-md border border-dashed border-gray-200 px-3 py-6 text-center">
          <p className="text-xs text-gray-400 leading-relaxed">
            No forms chosen yet. Check a form in the library to add it here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2 mb-4">
          {chosen.map((form) => (
            <li
              key={form.id}
              className="flex items-start gap-2 rounded-md bg-[#fafcff] border border-gray-100 px-3 py-2"
            >
              <div className="flex-1 min-w-0">
                {!form.isCustom && (
                  <span className="block text-[10px] font-black text-[#009ab8] tracking-wide">
                    {form.code}
                  </span>
                )}
                <span className="block text-xs text-gray-700 leading-snug">{form.name}</span>
              </div>
              <button
                type="button"
                onClick={() => onRemove(form.id)}
                aria-label={`Remove ${form.name}`}
                className="w-5 h-5 flex items-center justify-center rounded-full text-gray-300 hover:text-gray-700 hover:bg-white cursor-pointer transition-colors flex-shrink-0"
              >
                <i className="ri-close-line text-xs"></i>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="rounded-md bg-gray-50 border border-gray-100 px-3 py-2.5 mb-2">
        <div className="flex items-center gap-1.5 mb-1">
          <i className="ri-user-heart-line text-[11px] text-[#009ab8]"></i>
          <p className="text-[10px] font-black tracking-widest uppercase text-gray-400">
            Your Genie
          </p>
        </div>
        <p className="text-xs font-bold text-gray-900 leading-snug">
          {packageName || 'No package selected yet'}
        </p>
      </div>
      <p className="text-[10px] text-gray-400 leading-relaxed mb-3">
        {packageName
          ? 'Kept with your documents — you will not be asked to choose again.'
          : 'Pick your package first; your forms stay saved here while you do.'}
      </p>

      {!packageName && (
        <a
          href="#packages"
          className="w-full mb-3 inline-flex items-center justify-center gap-2 bg-gray-900 text-white font-black text-xs py-2.5 rounded-md whitespace-nowrap cursor-pointer hover:bg-gray-800 transition-colors"
        >
          <i className="ri-arrow-up-line"></i>
          Go to Step 1 — Choose Your Genie
        </a>
      )}

      <button
        type="button"
        onClick={onContinue}
        disabled={!canContinue}
        className="w-full bg-[#00cfff] text-gray-900 font-black text-[12px] py-3 px-3 rounded-md whitespace-nowrap cursor-pointer hover:bg-[#00b8e6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        {catalogLoading && Boolean(packageName) ? (
          <>
            <span className="w-3.5 h-3.5 border-2 border-gray-900 border-t-transparent rounded-full animate-spin"></span>
            Loading packages…
          </>
        ) : (
          <>
            Continue to Step 3: Review &amp; Checkout
            <i className="ri-arrow-right-line"></i>
          </>
        )}
      </button>
      <p className="text-[11px] text-gray-400 text-center mt-2.5 leading-relaxed">
        {canContinue
          ? 'Next: your order summary, agreement signature and secure checkout.'
          : packageNote}
      </p>
    </aside>
  );
};

export default FormsChosenPanel;