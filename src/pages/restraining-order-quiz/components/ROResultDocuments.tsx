import { useState } from 'react';
import type { DocumentItem } from '../types';

interface ROResultDocumentsProps {
  documents: DocumentItem[];
  onToggle: (id: string) => void;
}

const ROResultDocuments = ({ documents, onToggle }: ROResultDocumentsProps) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const selectedCount = documents.filter((d) => d.selected).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-black text-gray-900">
          {selectedCount} document{selectedCount !== 1 ? 's' : ''} recommended for your situation
        </p>
        <span className="text-xs text-gray-400 bg-gray-50 border border-gray-100 px-3 py-1 rounded-full">
          Toggle to customize
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {documents.map((doc) => {
          const isExpanded = expandedId === doc.id;
          return (
            <div
              key={doc.id}
              className={`rounded-xl border-2 overflow-hidden transition-all ${
                doc.selected ? 'border-gray-900 bg-white' : 'border-gray-100 bg-gray-50'
              }`}
            >
              <div className="flex items-start gap-4 p-4">
                {/* Toggle */}
                <button
                  onClick={() => !doc.alwaysRequired && onToggle(doc.id)}
                  className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded flex items-center justify-center transition-colors ${
                    doc.selected
                      ? 'bg-gray-900 border-2 border-gray-900'
                      : 'border-2 border-gray-300 bg-white'
                  } ${doc.alwaysRequired ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                  title={doc.alwaysRequired ? 'Required — cannot be removed' : undefined}
                >
                  {doc.selected && <i className="ri-check-line text-white text-xs"></i>}
                </button>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-[#00cfff] bg-[#00cfff]/10 px-2 py-0.5 rounded-md">
                      {doc.code}
                    </span>
                    {doc.alwaysRequired && (
                      <span className="text-xs font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-md">
                        Required
                      </span>
                    )}
                  </div>
                  <p className={`text-sm font-black mt-1 ${doc.selected ? 'text-gray-900' : 'text-gray-400'}`}>
                    {doc.name}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{doc.description}</p>
                </div>

                {/* Learn more toggle */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                  className="flex-shrink-0 text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1 mt-0.5"
                >
                  {isExpanded ? 'Less' : 'More'}
                  <i className={`${isExpanded ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
                </button>
              </div>

              {isExpanded && (
                <div className="px-4 pb-4 pt-0 border-t border-gray-100 mt-0">
                  <p className="text-xs text-gray-500 leading-relaxed pt-3">{doc.learnMore}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ROResultDocuments;
