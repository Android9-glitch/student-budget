import { Check } from 'lucide-react';
import { formatRussianDate } from '../../core/dates';
import { formatMoney } from '../../core/format';
import { useBudget } from '../../state/BudgetContext';
import { Modal } from '../common/Modal';

interface OwedDebtsModalProps {
  open: boolean;
  onClose: () => void;
}

export function OwedDebtsModal({ open, onClose }: OwedDebtsModalProps) {
  const { state, metrics, unsettledExpenses, settleOwedExpense, settleAllOwed } = useBudget();
  const { currency } = state.budgetCycle;

  const handleSettleAll = () => {
    settleAllOwed();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Мне должны">
      {unsettledExpenses.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#5F6562] dark:text-[#9CA39F]">
          Открытых долгов нет — всё возвращено.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#FEF6E7] dark:bg-[#2B2212] px-3.5 py-2.5 flex items-baseline justify-between gap-2 text-[#9A5B02] dark:text-[#E6A948]">
            <span className="text-sm font-medium">Всего к возврату</span>
            <span className="text-lg font-bold tabular-nums">
              {formatMoney(metrics.unsettledOwed, currency)}
            </span>
          </div>

          <div className="divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
            {unsettledExpenses.map((exp) => (
              <div key={exp.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{exp.name}</p>
                  <p className="text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                    {formatRussianDate(exp.date)} · чек {formatMoney(exp.price, currency)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold tabular-nums text-[#9A5B02] dark:text-[#E6A948]">
                    {formatMoney(exp.owedAmount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => settleOwedExpense(exp.id)}
                    className="min-h-[44px] px-3 rounded-xl bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] text-sm font-medium flex items-center gap-1 active:scale-95 transition"
                  >
                    <Check className="w-4 h-4" />
                    <span>Вернули</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {unsettledExpenses.length > 1 && (
            <button
              type="button"
              onClick={handleSettleAll}
              className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
            >
              Вернули всё
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
