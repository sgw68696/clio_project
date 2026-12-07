import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

interface ModalProps {
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Constrains the body width; the confirm variant is narrow by design. */
  size?: 'md' | 'sm';
}

/**
 * Shared modal for the workbench overlays.
 *
 * Handles the three things a hand-rolled dialog usually misses: Escape to
 * close, a focus trap so Tab cannot wander into the inert page behind, and
 * restoring focus to whatever opened it. Body scroll is locked for the life of
 * the dialog, and every listener is removed on unmount.
 */
const Modal = ({ onClose, title, children, size = 'md' }: ModalProps) => {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    restoreTo.current = document.activeElement as HTMLElement | null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Move focus in without scrolling the page behind the overlay. Respect an
    // autoFocus target (or anything already focused) inside the dialog.
    if (!panelRef.current?.contains(document.activeElement)) {
      panelRef.current?.querySelector<HTMLElement>('button, [href], input')?.focus();
    }

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreTo.current?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${
          size === 'sm' ? 'max-w-sm' : 'max-w-lg'
        } max-h-[85vh] flex flex-col bg-white rounded-xl shadow-xl border border-gray-100`}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-sm font-black text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 cursor-pointer flex-shrink-0"
            aria-label={t('adminJourney.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-4 py-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
