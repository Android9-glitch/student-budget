import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { useBudget } from '../../state/BudgetContext';

interface AppShellProps {
  children: ReactNode;
  hideBottomPadding?: boolean;
}

export function AppShell({ children, hideBottomPadding = false }: AppShellProps) {
  const { storageWarning } = useBudget();

  return (
    <div className="min-h-[100dvh] bg-[#F8F7F4] dark:bg-[#111413] text-[#181B19] dark:text-[#F2F3F2] transition-colors">
      <div
        className={`max-w-md mx-auto px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] ${
          hideBottomPadding
            ? 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(5.75rem+env(safe-area-inset-bottom))]'
        }`}
      >
        {storageWarning && (
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-[#F3D8A8] dark:border-[#523E1B] bg-[#FEF6E7] dark:bg-[#2B2212] px-3.5 py-2.5 text-sm text-[#9A5B02] dark:text-[#E6A948]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{storageWarning}</span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
