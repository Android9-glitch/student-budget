import { useEffect, useState, type FormEvent } from 'react';
import { formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import type { IncomeDestination } from '../../types/budget';
import { Modal } from '../common/Modal';

interface IncomeModalProps {
  open: boolean;
  onClose: () => void;
}

export function IncomeModal({ open, onClose }: IncomeModalProps) {
  const { state, addIncome } = useBudget();
  const { currency } = state.budgetCycle;

  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [destination, setDestination] = useState<IncomeDestination>('daily');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmountInput('');
    setNote('');
    setDestination('daily');
    setError(null);
  }, [open]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const num = formatNumberInput(amountInput);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Укажи сумму больше нуля.');
      return;
    }
    addIncome(round2(num), note, destination);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Добавить доход">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="inc-amount" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
            Сумма, {currency}
          </label>
          <input
            id="inc-amount"
            type="text"
            inputMode="decimal"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="2000"
            autoFocus
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
        </div>

        <div>
          <label htmlFor="inc-note" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
            Откуда (необязательно)
          </label>
          <input
            id="inc-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Подработка, перевод, стипендия"
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
            Куда направить
          </label>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setDestination('daily')}
              className={`w-full min-h-[52px] rounded-xl border p-3 text-left transition ${
                destination === 'daily'
                  ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                  : 'bg-[#F8F7F4] dark:bg-[#111413] border-[#E7E4DC] dark:border-[#2A302D]'
              }`}
            >
              <p className="text-sm font-medium">Распределить по дням</p>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
                Увеличит доступный лимит на оставшиеся дни периода
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDestination('savings')}
              className={`w-full min-h-[52px] rounded-xl border p-3 text-left transition ${
                destination === 'savings'
                  ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                  : 'bg-[#F8F7F4] dark:bg-[#111413] border-[#E7E4DC] dark:border-[#2A302D]'
              }`}
            >
              <p className="text-sm font-medium">В отложенное</p>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
                Пойдёт прямо в копилку, не меняя дневной лимит
              </p>
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
        >
          Записать доход
        </button>
      </form>
    </Modal>
  );
}
