import { useEffect, useState, type FormEvent } from 'react';
import { addLocalDays, getLocalToday } from '../../core/dates';
import { formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import { Modal } from '../common/Modal';

interface NewCycleModalProps {
  open: boolean;
  onClose: () => void;
}

const PRESET_DAYS = [14, 30, 45] as const;

export function NewCycleModal({ open, onClose }: NewCycleModalProps) {
  const { state, archiveAndStartNewCycle } = useBudget();
  const { currency, totalInitial, savingsGoal } = state.budgetCycle;
  const today = getLocalToday();

  const [initialInput, setInitialInput] = useState(String(totalInitial));
  const [savingsInput, setSavingsInput] = useState(String(savingsGoal));
  const [endDate, setEndDate] = useState(addLocalDays(today, 29));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setInitialInput(String(totalInitial));
    setSavingsInput(String(savingsGoal));
    setEndDate(addLocalDays(getLocalToday(), 29));
    setError(null);
  }, [open, totalInitial, savingsGoal]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextInit = formatNumberInput(initialInput);
    const nextSav = savingsInput.trim() === '' ? 0 : formatNumberInput(savingsInput);

    if (!Number.isFinite(nextInit) || nextInit <= 0) {
      setError('Укажи стартовую сумму больше нуля.');
      return;
    }
    if (!Number.isFinite(nextSav) || nextSav < 0) {
      setError('Цель накоплений не может быть отрицательной.');
      return;
    }
    if (endDate < today) {
      setError('Дата окончания не может быть в прошлом.');
      return;
    }

    archiveAndStartNewCycle({
      totalInitial: round2(nextInit),
      savingsGoal: round2(nextSav),
      endDate,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Новый период">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-[#5F6562] dark:text-[#9CA39F]">
          Прошлый период аккуратно сохранится в архиве аналитики.
        </p>

        <div>
          <label htmlFor="nc-init" className="block text-sm font-medium mb-1">
            Сколько денег на старт? ({currency})
          </label>
          <input
            id="nc-init"
            type="text"
            inputMode="decimal"
            value={initialInput}
            onChange={(e) => setInitialInput(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
        </div>

        <div>
          <label htmlFor="nc-sav" className="block text-sm font-medium mb-1">
            Сколько хочешь отложить? ({currency})
          </label>
          <input
            id="nc-sav"
            type="text"
            inputMode="decimal"
            value={savingsInput}
            onChange={(e) => setSavingsInput(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
        </div>

        <div>
          <label htmlFor="nc-end" className="block text-sm font-medium mb-1">
            До какого числа
          </label>
          <input
            id="nc-end"
            type="date"
            min={today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
          <div className="mt-2 flex gap-2">
            {PRESET_DAYS.map((days) => {
              const target = addLocalDays(today, days - 1);
              const active = endDate === target;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setEndDate(target)}
                  className={`flex-1 min-h-[44px] rounded-xl text-sm font-medium tabular-nums border transition ${
                    active
                      ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] border-[#1E7A56]/30 dark:border-[#2F9E72]/40'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#5F6562] dark:text-[#9CA39F] border-[#E7E4DC] dark:border-[#2A302D]'
                  }`}
                >
                  {days} дней
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
        >
          Начать период
        </button>
      </form>
    </Modal>
  );
}
