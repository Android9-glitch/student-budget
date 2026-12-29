import { useEffect, useState, type FormEvent } from 'react';
import { formatMoney, formatNumberInput } from '../../core/format';
import { computeCardCalibrationDiff } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import { Modal } from '../common/Modal';

interface CardCalibrationModalProps {
  open: boolean;
  onClose: () => void;
}

export function CardCalibrationModal({ open, onClose }: CardCalibrationModalProps) {
  const { state, metrics, calibrateCardBalance } = useBudget();
  const { currency } = state.budgetCycle;

  const [actualInput, setActualInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActualInput('');
    setError(null);
  }, [open]);

  const parsed = formatNumberInput(actualInput);
  const preview =
    actualInput.trim() !== '' && Number.isFinite(parsed)
      ? computeCardCalibrationDiff(metrics.expectedWalletCash, parsed)
      : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError('Укажи текущий остаток (0 или больше).');
      return;
    }
    calibrateCardBalance(parsed);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Сверить с картой">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-[#F8F7F4] dark:bg-[#232926] p-3.5 flex items-baseline justify-between gap-3">
          <span className="text-sm text-[#5F6562] dark:text-[#9CA39F]">По расчёту сейчас</span>
          <span className="text-lg font-bold tabular-nums">
            {formatMoney(metrics.expectedWalletCash, currency)}
          </span>
        </div>

        <div>
          <label htmlFor="cal-actual" className="block text-sm font-medium mb-1.5">
            Сколько сейчас на карте?
          </label>
          <input
            id="cal-actual"
            type="text"
            inputMode="decimal"
            value={actualInput}
            onChange={(e) => {
              setActualInput(e.target.value);
              setError(null);
            }}
            placeholder={String(Math.max(0, Math.round(metrics.expectedWalletCash)))}
            autoFocus
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
          />
        </div>

        {preview && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-sm tabular-nums ${
              preview.kind === 'match'
                ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#CBE3D6] dark:border-[#274D3C] text-[#1E7A56] dark:text-[#66C79F]'
                : preview.kind === 'income'
                  ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#CBE3D6] dark:border-[#274D3C] text-[#181B19] dark:text-[#F2F3F2]'
                  : 'bg-[#FEF6E7] dark:bg-[#2B2212] border-[#F3D8A8] dark:border-[#523E1B] text-[#9A5B02] dark:text-[#E6A948]'
            }`}
          >
            {preview.kind === 'match' && 'Цифры совпадают — корректировка не нужна.'}
            {preview.kind === 'expense' &&
              `Неучтённая трата: ${formatMoney(preview.amount, currency)}. Добавим запись «Корректировка баланса».`}
            {preview.kind === 'income' &&
              `На карте больше на ${formatMoney(preview.amount, currency)}. Добавим доход «Корректировка баланса».`}
          </div>
        )}

        {error && (
          <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
        >
          Применить сверку
        </button>
      </form>
    </Modal>
  );
}
