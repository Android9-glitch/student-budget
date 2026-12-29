import { X } from 'lucide-react';
import { REASON_TAGS } from '../../data/defaults';
import { useBudget } from '../../state/BudgetContext';

export function Toast() {
  const { toast, dismissToast, deleteExpense, attachReasonToExpense } = useBudget();

  if (!toast) return null;

  const isWarning = toast.variant === 'warning' || toast.variant === 'error';
  const isSuccess = toast.variant === 'success';

  const containerTone = isWarning
    ? 'bg-[#FEF6E7] dark:bg-[#2B2212] text-[#9A5B02] dark:text-[#E6A948] border-[#F3D8A8] dark:border-[#523E1B]'
    : isSuccess
      ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#181B19] dark:text-[#F2F3F2] border-[#CBE3D6] dark:border-[#274D3C]'
      : 'bg-[#181B19] dark:bg-[#242A27] text-[#F8F7F4] dark:text-[#F2F3F2] border-[#2A302D] dark:border-[#39423D]';

  const isLightSurface = isWarning || isSuccess;

  return (
    <div
      className="fixed left-0 right-0 z-40 px-3 pointer-events-none bottom-[calc(4.5rem+env(safe-area-inset-bottom))]"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto max-w-md mx-auto rounded-2xl border shadow-lg px-3.5 py-2.5 transition-all ${containerTone}`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium leading-snug tabular-nums flex-1">
            {toast.message}
          </p>

          <div className="flex items-center gap-1 shrink-0">
            {toast.undoExpenseId && (
              <button
                type="button"
                onClick={() => deleteExpense(toast.undoExpenseId!, { silent: true })}
                className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold active:scale-95 transition ${
                  isLightSurface
                    ? 'bg-[#1E7A56]/10 text-[#1E7A56] dark:bg-[#2F9E72]/20 dark:text-[#66C79F]'
                    : 'bg-white/15 text-[#66C79F] hover:bg-white/25'
                }`}
              >
                Отменить
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Скрыть уведомление"
              className={`min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl active:scale-95 transition ${
                isLightSurface
                  ? 'text-[#5F6562] dark:text-[#9CA39F]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {toast.reasonExpenseId && (
          <div className="mt-1.5 pt-2 border-t border-current/10">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-xs shrink-0 mr-0.5 ${
                  isLightSurface ? 'text-[#5F6562] dark:text-[#9CA39F]' : 'text-white/60'
                }`}
              >
                Почему:
              </span>
              {REASON_TAGS.map((tag) => {
                const selected = toast.selectedReason === tag.id;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      attachReasonToExpense(
                        toast.reasonExpenseId!,
                        selected ? undefined : tag.id
                      )
                    }
                    className={`shrink-0 min-h-[44px] px-3 rounded-full text-xs font-medium whitespace-nowrap active:scale-95 transition ${
                      selected
                        ? 'bg-[#1E7A56] text-white dark:bg-[#2F9E72]'
                        : isLightSurface
                          ? 'bg-white/80 dark:bg-[#1A1E1C] text-[#181B19] dark:text-[#F2F3F2] border border-[#E7E4DC] dark:border-[#2A302D]'
                          : 'bg-white/10 text-white/90 hover:bg-white/20'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
