import { useState } from 'react';
import { CalendarCheck2, ShieldAlert } from 'lucide-react';
import { formatRussianDate } from '../../core/dates';
import { formatMoney } from '../../core/format';
import { useBudget } from '../../state/BudgetContext';
import type { Expense, Shortcut } from '../../types/budget';
import { CardCalibrationModal } from './CardCalibrationModal';
import { DailyLimitCard } from './DailyLimitCard';
import { IncomeModal } from './IncomeModal';
import { ManualExpenseModal } from './ManualExpenseModal';
import { NewCycleModal } from './NewCycleModal';
import { OwedDebtsModal } from './OwedDebtsModal';
import { QuickInputBar } from './QuickInputBar';
import { ShortcutGrid } from './ShortcutGrid';
import { ShortcutModal } from './ShortcutModal';
import { TodayExpenseFeed } from './TodayExpenseFeed';

export function TodayTab({ onOpenBudgetTab }: { onOpenBudgetTab: () => void }) {
  const {
    state,
    metrics,
    analytics,
    reduceSavingsGoalByDeficit,
    toggleSurvivalMode,
  } = useBudget();
  const { currency, startDate, endDate, savingsGoal } = state.budgetCycle;

  const [manualOpen, setManualOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState<Shortcut | null>(null);

  const [incomeOpen, setIncomeOpen] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const [owedOpen, setOwedOpen] = useState(false);
  const [newCycleOpen, setNewCycleOpen] = useState(false);

  const openNewManual = () => {
    setEditingExpense(null);
    setManualOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setManualOpen(true);
  };

  const openEditShortcut = (shortcut: Shortcut) => {
    setEditingShortcut(shortcut);
    setShortcutModalOpen(true);
  };

  const openCreateShortcut = () => {
    setEditingShortcut(null);
    setShortcutModalOpen(true);
  };

  const deficitCutAmount = Math.min(savingsGoal, metrics.deficitAmount);

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-1">
        <h1 className="text-xl font-bold tracking-tight">Сегодня</h1>
        <span className="text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          {formatRussianDate(metrics.today)}
        </span>
      </header>

      {/* Period ended summary */}
      {metrics.isCycleEnded && (
        <section className="rounded-2xl bg-[#E9F3EE] dark:bg-[#183026] border border-[#CBE3D6] dark:border-[#274D3C] p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <CalendarCheck2 className="w-5 h-5 text-[#1E7A56] dark:text-[#66C79F] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold">Период завершился</h2>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F] mt-0.5 tabular-nums">
                {formatRussianDate(startDate)} — {formatRussianDate(endDate)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#CBE3D6] dark:border-[#274D3C] tabular-nums">
            <div>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">Всего потрачено</p>
              <p className="text-lg font-bold">{formatMoney(analytics.totalSpent, currency)}</p>
            </div>
            <div>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">Отложено и сэкономлено</p>
              <p className="text-lg font-bold text-[#1E7A56] dark:text-[#66C79F]">
                {formatMoney(metrics.totalSavedForProgress, currency)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewCycleOpen(true)}
            className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
          >
            Начать новый период
          </button>
        </section>
      )}

      {/* Calm deficit banner */}
      {!metrics.isCycleEnded && metrics.deficitAmount > 0 && (
        <section className="rounded-2xl bg-[#FEF6E7] dark:bg-[#2B2212] border border-[#F3D8A8] dark:border-[#523E1B] p-4 space-y-3">
          <div className="flex items-start gap-2.5 text-[#9A5B02] dark:text-[#E6A948]">
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm leading-snug">
              <p className="font-semibold tabular-nums">
                Не хватает {formatMoney(metrics.deficitAmount, currency)} до конца периода
              </p>
              <p className="mt-1 text-xs opacity-90">
                {savingsGoal > 0
                  ? 'Можно спокойно скорректировать цель накоплений — лимит сразу выровняется.'
                  : 'Открой раздел «Бюджет» или включи режим «Дожить до стипендии», чтобы пересчитать план.'}
              </p>
            </div>
          </div>

          {savingsGoal > 0 ? (
            <button
              type="button"
              onClick={reduceSavingsGoalByDeficit}
              className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#1A1E1C] border border-[#F3D8A8] dark:border-[#523E1B] text-sm font-semibold text-[#9A5B02] dark:text-[#E6A948] tabular-nums active:scale-[0.99] transition"
            >
              Уменьшить цель на {formatMoney(deficitCutAmount, currency)}
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onOpenBudgetTab}
                className="flex-1 min-h-[44px] rounded-xl bg-white dark:bg-[#1A1E1C] border border-[#F3D8A8] dark:border-[#523E1B] text-sm font-semibold text-[#9A5B02] dark:text-[#E6A948] active:scale-[0.99] transition"
              >
                Открыть бюджет
              </button>
              {!state.survivalMode && (
                <button
                  type="button"
                  onClick={() => toggleSurvivalMode(true)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#9A5B02] dark:bg-[#E6A948] text-white dark:text-[#1A1E1C] text-sm font-semibold active:scale-[0.99] transition"
                >
                  Режим экономии
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {!metrics.isCycleEnded && (
        <DailyLimitCard
          onOpenIncome={() => setIncomeOpen(true)}
          onOpenCalibration={() => setCalibrationOpen(true)}
          onOpenOwed={() => setOwedOpen(true)}
          onOpenBudgetTab={onOpenBudgetTab}
        />
      )}

      <QuickInputBar onOpenManual={openNewManual} />

      <ShortcutGrid
        onEditShortcut={openEditShortcut}
        onCreateShortcut={openCreateShortcut}
      />

      <TodayExpenseFeed onSelectExpense={openEditExpense} />

      <ManualExpenseModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        editingExpense={editingExpense}
      />

      <ShortcutModal
        open={shortcutModalOpen}
        onClose={() => setShortcutModalOpen(false)}
        shortcut={editingShortcut}
      />

      <IncomeModal open={incomeOpen} onClose={() => setIncomeOpen(false)} />

      <CardCalibrationModal
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
      />

      <OwedDebtsModal open={owedOpen} onClose={() => setOwedOpen(false)} />

      <NewCycleModal open={newCycleOpen} onClose={() => setNewCycleOpen(false)} />
    </div>
  );
}
