import { useState } from 'react';
import type { DocumentItem } from '../types';

interface EvictionResultDocumentsProps {
  documents: DocumentItem[];
  onToggle: (id: string) => void;
  role: 'landlord' | 'tenant';
}

const DocumentRow = ({
  doc,
  onToggle,
}: {
  doc: DocumentItem;
  onToggle: (id: string) => void;
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`rounded-xl border transition-all duration-200 ${
        doc.selected ? 'border-[#00cfff]/40 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'
      }`}
    >
      <div className="flex items-start gap-4 p-4">
        {/* Checkbox */}
        <button
          onClick={() => !doc.alwaysRequired && onToggle(doc.id)}
          className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center flex-shrink-0 border-2 transition-colors cursor-pointer ${
            doc.selected
              ? 'bg-[#00cfff] border-[#00cfff]'
              : 'bg-white border-gray-300'
          } ${doc.alwaysRequired ? 'opacity-70 cursor-not-allowed' : ''}`}
          title={doc.alwaysRequired ? 'Required for all cases' : undefined}
        >
          {doc.selected && <i className="ri-check-line text-white text-xs font-black"></i>}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-[#00cfff] bg-[#00cfff]/10 px-2 py-0.5 rounded-md whitespace-nowrap">
              {doc.code}
            </span>
            {doc.alwaysRequired && (
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                Required
              </span>
            )}
          </div>
          <p className="text-sm font-black text-gray-900 mt-1 leading-snug">{doc.name}</p>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">{doc.description}</p>

          {expanded && (
            <div className="mt-3 p-3 bg-[#f8fffe] rounded-lg border border-[#00cfff]/20">
              <p className="text-xs text-gray-600 leading-relaxed">{doc.learnMore}</p>
            </div>
          )}

          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#00cfff] hover:text-[#00b8e6] cursor-pointer transition-colors whitespace-nowrap"
          >
            <i className={`ri-${expanded ? 'arrow-up-s' : 'arrow-down-s'}-line text-sm`}></i>
            {expanded ? 'Show less' : 'Learn more'}
          </button>
        </div>
      </div>
    </div>
  );
};

const EvictionResultDocuments = ({ documents, onToggle, role }: EvictionResultDocumentsProps) => {
  const selectedCount = documents.filter((d) => d.selected).length;

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
          <h3 className="text-lg font-black text-gray-900">Your Document Checklist</h3>
          <span className="text-sm font-semibold text-[#00cfff] bg-[#00cfff]/10 px-3 py-1 rounded-full whitespace-nowrap">
            {selectedCount} selected
          </span>
        </div>
        <p className="text-sm text-gray-500 leading-relaxed">
          These documents are pre-selected based on your answers.{' '}
          <strong className="text-gray-700 font-semibold">You can review and adjust before we prepare anything.</strong>
        </p>
        <p className="text-xs text-gray-400 mt-2 flex items-center gap-1.5">
          <i className="ri-government-line text-[#00cfff]"></i>
          Based on publicly available California Courts information
        </p>
        {role === 'tenant' && (
          <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-100 flex items-start gap-2">
            <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className="ri-alarm-warning-line text-amber-500 text-sm"></i>
            </div>
            <p className="text-xs text-amber-700 leading-relaxed">
              <strong>Time-sensitive:</strong> If you received an Unlawful Detainer, you typically have only 5 business days to file your Answer. Acting quickly preserves your options.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {documents.map((doc) => (
          <DocumentRow key={doc.id} doc={doc} onToggle={onToggle} />
        ))}
      </div>

      <p className="mt-5 text-xs text-gray-400 leading-relaxed">
        Documents marked &ldquo;Required&rdquo; are needed in all California eviction cases and cannot be deselected. Other documents may apply based on your specific situation.
      </p>
    </div>
  );
};

export default EvictionResultDocuments;
