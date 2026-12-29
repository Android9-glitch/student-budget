import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 dark:bg-black/65 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] text-[#181B19] dark:text-[#F2F3F2] shadow-xl pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 pt-3 pb-2.5 bg-white dark:bg-[#1A1E1C] border-b border-[#E7E4DC] dark:border-[#2A302D]">
          <h2 className="text-lg font-semibold leading-tight truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5F6562] dark:text-[#9CA39F] hover:bg-[#F8F7F4] dark:hover:bg-[#232926] active:scale-95 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-4 pt-3.5">{children}</div>
      </div>
    </div>
  );
}
