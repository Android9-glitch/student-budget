import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Download,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  addLocalDays,
  formatDaysRu,
  formatRussianDate,
  formatRussianDateWithYear,
  isValidLocalDateString,
} from '../../core/dates';
import { formatMoney, formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { CATEGORY_MAP, CURRENCIES } from '../../data/defaults';
import { useBudget } from '../../state/BudgetContext';
import type { ThemeMode } from '../../types/budget';

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Светлая', icon: Sun },
  { id: 'dark', label: 'Тёмная', icon: Moon },
  { id: 'system', label: 'Авто', icon: Monitor },
];

export function BudgetTab() {
  const {
    state,
    metrics,
    setTheme,
    updateCycle,
    addFixedExpense,
    toggleFixedExpense,
    deleteFixedExpense,
    archiveAndStartNewCycle,
    toggleSurvivalMode,
    addChecklistItem,
    completeChecklistItemToExpense,
    deleteChecklistItem,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useBudget();

  const { budgetCycle } = state;
  const { currency } = budgetCycle;

  // Cycle form draft state
  const [totalInitialInput, setTotalInitialInput] = useState(String(budgetCycle.totalInitial));
  const [savingsGoalInput, setSavingsGoalInput] = useState(String(budgetCycle.savingsGoal));
  const [cycleError, setCycleError] = useState<string | null>(null);

  useEffect(() => {
    setTotalInitialInput(String(budgetCycle.totalInitial));
    setSavingsGoalInput(String(budgetCycle.savingsGoal));
  }, [budgetCycle.id, budgetCycle.totalInitial, budgetCycle.savingsGoal]);

  // New cycle inline form
  const [showNewCycleForm, setShowNewCycleForm] = useState(false);
  const [nextTotalInput, setNextTotalInput] = useState(String(budgetCycle.totalInitial));
  const [nextGoalInput, setNextGoalInput] = useState(String(budgetCycle.savingsGoal));
  const [nextEndDate, setNextEndDate] = useState(addLocalDays(metrics.today, 29));
  const [newCycleError, setNewCycleError] = useState<string | null>(null);

  // Fixed expenses form
  const [showAddFixed, setShowAddFixed] = useState(false);
  const [fixedName, setFixedName] = useState('');
  const [fixedAmountInput, setFixedAmountInput] = useState('');
  const [fixedDueDate, setFixedDueDate] = useState('');
  const [fixedError, setFixedError] = useState<string | null>(null);

  // Survival checklist actual price drafts & add form
  const [actualPriceDrafts, setActualPriceDrafts] = useState<Record<string, string>>({});
  const [showAddChecklist, setShowAddChecklist] = useState(false);
  const [checkName, setCheckName] = useState('');
  const [checkPriceInput, setCheckPriceInput] = useState('');
  const [checkError, setCheckError] = useState<string | null>(null);

  // Data management state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dataFeedback, setDataFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const commitCycleNumbers = () => {
    const parsedInitial = formatNumberInput(totalInitialInput);
    const parsedGoal = formatNumberInput(savingsGoalInput);

    if (!Number.isFinite(parsedInitial) || parsedInitial < 0) {
      setCycleError('Стартовая сумма должна быть числом 0 или больше.');
      return;
    }
    if (!Number.isFinite(parsedGoal) || parsedGoal < 0) {
      setCycleError('Цель «отложить» должна быть числом 0 или больше.');
      return;
    }

    setCycleError(null);
    const roundedInitial = round2(parsedInitial);
    const roundedGoal = round2(parsedGoal);

    if (
      roundedInitial !== budgetCycle.totalInitial ||
      roundedGoal !== budgetCycle.savingsGoal
    ) {
      updateCycle({ totalInitial: roundedInitial, savingsGoal: roundedGoal });
    }
  };

  const isCycleDirty =
    formatNumberInput(totalInitialInput) !== budgetCycle.totalInitial ||
    formatNumberInput(savingsGoalInput) !== budgetCycle.savingsGoal;

  const handleStartDateChange = (value: string) => {
    if (!isValidLocalDateString(value)) return;
    if (value > budgetCycle.endDate) {
      setCycleError('Дата начала не может быть позже даты конца.');
      return;
    }
    setCycleError(null);
    updateCycle({ startDate: value });
  };

  const handleEndDateChange = (value: string) => {
    if (!isValidLocalDateString(value)) return;
    if (value < budgetCycle.startDate) {
      setCycleError('Дата конца не может быть раньше даты начала.');
      return;
    }
    setCycleError(null);
    updateCycle({ endDate: value });
  };

  const savingsProgressPct =
    metrics.effectiveSavingsGoal > 0
      ? Math.min(100, Math.max(0, (metrics.totalSavedForProgress / metrics.effectiveSavingsGoal) * 100))
      : metrics.totalSavedForProgress > 0
        ? 100
        : 0;

  const handleOpenNewCycleForm = () => {
    setNextTotalInput(String(budgetCycle.totalInitial));
    setNextGoalInput(String(budgetCycle.savingsGoal));
    setNextEndDate(addLocalDays(metrics.today, 29));
    setNewCycleError(null);
    setShowNewCycleForm((prev) => !prev);
  };

  const handleArchiveAndStartNew = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTotal = formatNumberInput(nextTotalInput);
    const parsedGoal = formatNumberInput(nextGoalInput);

    if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
      setNewCycleError('Укажи стартовую сумму нового периода больше 0.');
      return;
    }
    if (!Number.isFinite(parsedGoal) || parsedGoal < 0) {
      setNewCycleError('Укажи корректную цель «отложить» (0 или больше).');
      return;
    }
    if (!isValidLocalDateString(nextEndDate) || nextEndDate < metrics.today) {
      setNewCycleError('Дата окончания должна быть не раньше сегодняшнего дня.');
      return;
    }

    setNewCycleError(null);
    archiveAndStartNewCycle({
      totalInitial: round2(parsedTotal),
      savingsGoal: round2(parsedGoal),
      endDate: nextEndDate,
    });
    setShowNewCycleForm(false);
  };

  const handleAddFixedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fixedName.trim();
    const parsed = formatNumberInput(fixedAmountInput);

    if (!trimmed) {
      setFixedError('Укажи название обязательного платежа.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFixedError('Укажи сумму платежа больше 0.');
      return;
    }

    const validDue =
      fixedDueDate && isValidLocalDateString(fixedDueDate) ? fixedDueDate : undefined;
    addFixedExpense(trimmed, round2(parsed), validDue);
    setFixedName('');
    setFixedAmountInput('');
    setFixedDueDate('');
    setFixedError(null);
    setShowAddFixed(false);
  };

  const handleAddChecklistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = checkName.trim();
    const parsed = formatNumberInput(checkPriceInput);

    if (!trimmed) {
      setCheckError('Укажи название продукта.');
      return;
    }
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setCheckError('Укажи плановую цену больше 0.');
      return;
    }

    addChecklistItem(trimmed, round2(parsed));
    setCheckName('');
    setCheckPriceInput('');
    setCheckError(null);
    setShowAddChecklist(false);
  };

  const handleCompleteChecklist = (id: string, plannedPrice: number) => {
    const raw = actualPriceDrafts[id] ?? String(plannedPrice);
    const parsed = formatNumberInput(raw);
    const actualPrice = Number.isFinite(parsed) && parsed > 0 ? round2(parsed) : plannedPrice;
    completeChecklistItemToExpense(id, actualPrice);
  };

  const handleExportJson = () => {
    try {
      const json = exportBackupJson();
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `student-budget-${metrics.today}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDataFeedback({
        kind: 'success',
        text: `Копия сохранена в файл student-budget-${metrics.today}.json.`,
      });
    } catch {
      setDataFeedback({
        kind: 'error',
        text: 'Не удалось сформировать файл резервной копии.',
      });
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const raw = await file.text();
      const result = importBackupJson(raw);
      if (result.ok) {
        setDataFeedback({
          kind: 'success',
          text: 'Резервная копия успешно восстановлена.',
        });
      } else {
        setDataFeedback({
          kind: 'error',
          text: result.error || 'Не удалось импортировать файл.',
        });
      }
    } catch {
      setDataFeedback({
        kind: 'error',
        text: 'Не удалось прочитать выбранный файл.',
      });
    }
  };

  const handleConfirmReset = () => {
    resetAllData();
    setConfirmReset(false);
    setDataFeedback({
      kind: 'success',
      text: 'Все данные сброшены к начальному состоянию.',
    });
  };

  const shouldSuggestSurvival =
    !state.survivalMode && metrics.dailyLimitStart < 450 && !metrics.isCycleEnded;

  const archivedCycles = [...state.pastCycles].sort((a, b) => b.archivedAt - a.archivedAt);

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <header className="px-0.5 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#181B19] dark:text-[#F2F3F2]">
          Бюджет и план
        </h1>
        <p className="mt-1 text-sm text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          {formatRussianDate(budgetCycle.startDate)} — {formatRussianDate(budgetCycle.endDate)} ·{' '}
          {metrics.isCycleEnded ? 'Период завершён' : `осталось ${formatDaysRu(metrics.remainingDays)}`}
        </p>
      </header>

      {/* Управление циклом */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
          Управление циклом
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Стартовая сумма ({currency})
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={totalInitialInput}
              onChange={(e) => setTotalInitialInput(e.target.value)}
              onBlur={commitCycleNumbers}
              className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Цель «отложить» ({currency})
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={savingsGoalInput}
              onChange={(e) => setSavingsGoalInput(e.target.value)}
              onBlur={commitCycleNumbers}
              className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Дата начала
            </span>
            <input
              type="date"
              value={budgetCycle.startDate}
              max={budgetCycle.endDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Дата конца
            </span>
            <input
              type="date"
              value={budgetCycle.endDate}
              min={budgetCycle.startDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
            />
          </label>
        </div>

        {isCycleDirty && (
          <div className="mt-3">
            <button
              type="button"
              onClick={commitCycleNumbers}
              className="min-h-[44px] rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#2F9E72]"
            >
              Сохранить суммы
            </button>
          </div>
        )}

        {cycleError && (
          <p className="mt-3 rounded-xl border border-[#F3D8A8] bg-[#FEF6E7] px-3 py-2 text-xs text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]">
            {cycleError}
          </p>
        )}

        {/* Currency & theme */}
        <div className="mt-4 space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Валюта
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CURRENCIES.map((cur) => {
                const active = cur === currency;
                return (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => updateCycle({ currency: cur })}
                    aria-pressed={active}
                    className={`min-h-[44px] min-w-[44px] rounded-xl px-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#1E7A56] text-white dark:bg-[#2F9E72]'
                        : 'bg-[#F8F7F4] text-[#181B19] hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]'
                    }`}
                  >
                    {cur}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
              Тема оформления
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F8F7F4] p-1 dark:bg-[#111413]">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = state.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-[#181B19] shadow-xs dark:bg-[#1A1E1C] dark:text-[#F2F3F2]'
                        : 'text-[#5F6562] hover:text-[#181B19] dark:text-[#9CA39F] dark:hover:text-[#F2F3F2]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Savings progress */}
        <div className="mt-5 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D]">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
              Прогресс копилки
            </span>
            <span className="font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
              {formatMoney(metrics.totalSavedForProgress, currency)}{' '}
              <span className="font-normal text-[#5F6562] dark:text-[#9CA39F]">
                из {formatMoney(metrics.effectiveSavingsGoal, currency)}
              </span>
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#F1EFE9] dark:bg-[#262C29]">
            <div
              className="h-full rounded-full bg-[#1E7A56] transition-all duration-300 dark:bg-[#2F9E72]"
              style={{ width: `${savingsProgressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
            Переводы экономии: {formatMoney(metrics.savingsFromTransfersTotal, currency)} ·
            Пополнения в копилку: {formatMoney(metrics.savingsFromIncomes, currency)} · Замены:{' '}
            {formatMoney(metrics.replacementSavingsTotal, currency)}
          </p>
        </div>

        {/* Archive & start new cycle */}
        <div className="mt-4 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D]">
          <button
            type="button"
            onClick={handleOpenNewCycleForm}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#F8F7F4] px-4 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330] sm:w-auto"
          >
            <Archive className="h-4 w-4" />
            <span>Завершить и начать новый период</span>
          </button>

          {showNewCycleForm && (
            <form onSubmit={handleArchiveAndStartNew} className="mt-4 space-y-3">
              <p className="text-xs leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
                Текущий период сохранится в архив ниже, а с сегодняшнего дня начнётся новый расчёт.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                    Новая сумма ({currency})
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nextTotalInput}
                    onChange={(e) => setNextTotalInput(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                    Цель «отложить» ({currency})
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={nextGoalInput}
                    onChange={(e) => setNextGoalInput(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                    До какой даты
                  </span>
                  <input
                    type="date"
                    value={nextEndDate}
                    min={metrics.today}
                    onChange={(e) => setNextEndDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                  />
                </label>
              </div>

              {newCycleError && (
                <p className="rounded-xl border border-[#F3D8A8] bg-[#FEF6E7] px-3 py-2 text-xs text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]">
                  {newCycleError}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#2F9E72]"
                >
                  Начать новый период
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCycleForm(false)}
                  className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[#5F6562] transition-colors hover:bg-[#F8F7F4] dark:text-[#9CA39F] dark:hover:bg-[#242926]"
                >
                  Отмена
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Обязательные платежи (F) */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
            Обязательные платежи
          </h2>
          <button
            type="button"
            onClick={() => {
              setShowAddFixed((prev) => !prev);
              setFixedError(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F8F7F4] px-3 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить</span>
          </button>
        </div>

        {showAddFixed && (
          <form
            onSubmit={handleAddFixedSubmit}
            className="mt-4 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D] space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block sm:col-span-1">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Название
                </span>
                <input
                  type="text"
                  value={fixedName}
                  onChange={(e) => setFixedName(e.target.value)}
                  placeholder="Например, Проездной"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Сумма ({currency})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={fixedAmountInput}
                  onChange={(e) => setFixedAmountInput(e.target.value)}
                  placeholder="800"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Дата оплаты (необязательно)
                </span>
                <input
                  type="date"
                  value={fixedDueDate}
                  onChange={(e) => setFixedDueDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>
            </div>

            {fixedError && (
              <p className="rounded-xl border border-[#F3D8A8] bg-[#FEF6E7] px-3 py-2 text-xs text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]">
                {fixedError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#2F9E72]"
              >
                Добавить платёж
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddFixed(false);
                  setFixedError(null);
                }}
                className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[#5F6562] transition-colors hover:bg-[#F8F7F4] dark:text-[#9CA39F] dark:hover:bg-[#242926]"
              >
                Отмена
              </button>
            </div>
          </form>
        )}

        {budgetCycle.fixedExpenses.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Обязательных платежей пока нет. Добавь общежитие, связь или подписки, чтобы они сразу
            вычитались из свободного бюджета.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
            {budgetCycle.fixedExpenses.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                <button
                  type="button"
                  onClick={() => toggleFixedExpense(item.id)}
                  aria-pressed={item.isPaid}
                  aria-label={`${item.name}: ${item.isPaid ? 'оплачено' : 'не оплачено'}`}
                  className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      item.isPaid
                        ? 'border-[#1E7A56] bg-[#1E7A56] text-white dark:border-[#2F9E72] dark:bg-[#2F9E72]'
                        : 'border-[#C9C5BB] bg-white dark:border-[#3E4742] dark:bg-[#111413]'
                    }`}
                  >
                    {item.isPaid && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block truncate text-sm font-medium ${
                        item.isPaid
                          ? 'text-[#5F6562] line-through dark:text-[#9CA39F]'
                          : 'text-[#181B19] dark:text-[#F2F3F2]'
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className="block text-xs text-[#5F6562] dark:text-[#9CA39F]">
                      {item.isPaid ? 'Оплачено' : 'Не оплачено'}
                      {item.dueDate ? ` · до ${formatRussianDate(item.dueDate)}` : ''}
                    </span>
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className={`text-sm font-medium tabular-nums ${
                      item.isPaid
                        ? 'text-[#5F6562] dark:text-[#9CA39F]'
                        : 'text-[#181B19] dark:text-[#F2F3F2]'
                    }`}
                  >
                    {formatMoney(item.amount, currency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteFixedExpense(item.id)}
                    aria-label={`Удалить платёж ${item.name}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#5F6562] transition-colors hover:bg-[#F8F7F4] hover:text-[#181B19] dark:text-[#9CA39F] dark:hover:bg-[#242926] dark:hover:text-[#F2F3F2]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 border-t border-[#E7E4DC] pt-3 text-sm text-[#5F6562] dark:border-[#2A302D] dark:text-[#9CA39F] tabular-nums">
          Всего:{' '}
          <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
            {formatMoney(metrics.totalFixed, currency)}
          </span>{' '}
          · Ожидает оплаты:{' '}
          <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
            {formatMoney(metrics.unpaidFixed, currency)}
          </span>
        </div>
      </section>

      {/* Режим «Дожить до стипендии» */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
              Режим «Дожить до стипендии»
            </h2>
            <p className="mt-0.5 text-xs text-[#5F6562] dark:text-[#9CA39F]">
              Упрощённый лимит на еду и список базовых продуктов
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={state.survivalMode}
            aria-label="Переключить режим Дожить до стипендии"
            onClick={() => toggleSurvivalMode()}
            className="inline-flex min-h-[44px] min-w-[56px] shrink-0 items-center justify-end"
          >
            <span
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                state.survivalMode
                  ? 'bg-[#1E7A56] dark:bg-[#2F9E72]'
                  : 'bg-[#DCD9D0] dark:bg-[#323A36]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  state.survivalMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </span>
          </button>
        </div>

        {shouldSuggestSurvival && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#FEF6E7] p-3 text-xs leading-relaxed text-[#9A5B02] dark:bg-[#2B2212] dark:text-[#E6A948]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="tabular-nums">
              Сейчас дневной лимит ниже {formatMoney(450, currency)} (
              {formatMoney(metrics.dailyLimitStart, currency)}/день). Можно включить режим, чтобы
              сфокусироваться на базовом списке продуктов.
            </p>
          </div>
        )}

        {state.survivalMode && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl bg-[#E9F3EE] p-3.5 dark:bg-[#183026]">
              <p className="text-xs text-[#1E7A56] dark:text-[#66C79F]">
                Ориентир на питание в день (70% лимита)
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                {formatMoney(metrics.survivalDailyFoodLimit, currency)}
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#181B19] dark:text-[#F2F3F2]">
                  Список базовых продуктов
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddChecklist((prev) => !prev);
                    setCheckError(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F8F7F4] px-3 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Добавить продукт</span>
                </button>
              </div>

              {showAddChecklist && (
                <form
                  onSubmit={handleAddChecklistSubmit}
                  className="mt-3 border-t border-[#E7E4DC] pt-3 dark:border-[#2A302D] space-y-3"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                        Продукт
                      </span>
                      <input
                        type="text"
                        value={checkName}
                        onChange={(e) => setCheckName(e.target.value)}
                        placeholder="Например, Макароны (500 г)"
                        className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                        План ({currency})
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={checkPriceInput}
                        onChange={(e) => setCheckPriceInput(e.target.value)}
                        placeholder="70"
                        className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                      />
                    </label>
                  </div>

                  {checkError && (
                    <p className="rounded-xl border border-[#F3D8A8] bg-[#FEF6E7] px-3 py-2 text-xs text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]">
                      {checkError}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#2F9E72]"
                    >
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddChecklist(false);
                        setCheckError(null);
                      }}
                      className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[#5F6562] transition-colors hover:bg-[#F8F7F4] dark:text-[#9CA39F] dark:hover:bg-[#242926]"
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              )}

              {state.survivalChecklist.length === 0 ? (
                <p className="mt-3 text-sm text-[#5F6562] dark:text-[#9CA39F]">
                  Список продуктов пуст.
                </p>
              ) : (
                <div className="mt-2 divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
                  {state.survivalChecklist.map((item) => {
                    const draft = actualPriceDrafts[item.id] ?? String(item.plannedPrice);
                    const diff =
                      item.isBought && item.actualPrice !== undefined
                        ? round2(item.actualPrice - item.plannedPrice)
                        : null;

                    return (
                      <div key={item.id} className="py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                item.isBought
                                  ? 'text-[#5F6562] line-through dark:text-[#9CA39F]'
                                  : 'text-[#181B19] dark:text-[#F2F3F2]'
                              }`}
                            >
                              {item.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                              <span>План: {formatMoney(item.plannedPrice, currency)}</span>
                              {item.isBought && item.actualPrice !== undefined && (
                                <>
                                  <span>· Факт: {formatMoney(item.actualPrice, currency)}</span>
                                  {diff !== null && (
                                    <span
                                      className={`inline-flex rounded-full px-2 py-0.5 font-medium ${
                                        diff > 0.004
                                          ? 'border border-[#F3D8A8] bg-[#FEF6E7] text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]'
                                          : 'bg-[#E9F3EE] text-[#1E7A56] dark:bg-[#183026] dark:text-[#66C79F]'
                                      }`}
                                    >
                                      {diff > 0.004
                                        ? `перерасход ${formatMoney(diff, currency, { showSign: true })}`
                                        : diff < -0.004
                                          ? `экономия ${formatMoney(Math.abs(diff), currency)}`
                                          : 'точно в план'}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteChecklistItem(item.id)}
                            aria-label={`Удалить ${item.name} из списка`}
                            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#5F6562] transition-colors hover:bg-[#F8F7F4] hover:text-[#181B19] dark:text-[#9CA39F] dark:hover:bg-[#242926] dark:hover:text-[#F2F3F2]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {!item.isBought && (
                          <div className="mt-2.5 flex items-center gap-2">
                            <label className="relative flex-1">
                              <span className="sr-only">Фактическая цена для {item.name}</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={draft}
                                onChange={(e) =>
                                  setActualPriceDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                placeholder={String(item.plannedPrice)}
                                className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 pr-9 text-base text-[#181B19] tabular-nums focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                              />
                              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#5F6562] dark:text-[#9CA39F]">
                                {currency}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => handleCompleteChecklist(item.id, item.plannedPrice)}
                              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#2F9E72]"
                            >
                              <Check className="h-4 w-4" />
                              <span>Куплено</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Архив прошлых периодов */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
          Архив прошлых периодов
        </h2>

        {archivedCycles.length === 0 ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Здесь появятся итоги завершённых периодов: расходы, накопления, главная категория трат и
            динамика цен.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
            {archivedCycles.map((cycle) => {
              const topCatLabel = CATEGORY_MAP[cycle.topCategory]?.label ?? 'Прочее';
              const infSign =
                cycle.avgInflationPct > 0.05 ? '+' : cycle.avgInflationPct < -0.05 ? '−' : '';
              return (
                <div key={`${cycle.id}_${cycle.archivedAt}`} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                      {formatRussianDateWithYear(cycle.startDate)} —{' '}
                      {formatRussianDateWithYear(cycle.endDate)}
                    </p>
                    <span className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
                      Топ: {topCatLabel}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                    <span>
                      Потрачено:{' '}
                      <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
                        {formatMoney(cycle.totalSpent, cycle.currency)}
                      </span>
                    </span>
                    <span>
                      Отложено:{' '}
                      <span className="font-medium text-[#1E7A56] dark:text-[#66C79F]">
                        {formatMoney(cycle.totalSaved, cycle.currency)}
                      </span>
                    </span>
                    <span>
                      Инфляция: {infSign}
                      {Math.abs(cycle.avgInflationPct).toLocaleString('ru-RU', {
                        maximumFractionDigits: 1,
                      })}
                      %
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Данные и резервная копия */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
          Данные и резервная копия
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
          Все записи хранятся только на этом устройстве. Периодически сохраняй JSON-копию, чтобы не
          потерять историю при очистке браузера.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F8F7F4] px-4 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
          >
            <Download className="h-4 w-4" />
            <span>Экспорт JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F8F7F4] px-4 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
          >
            <Upload className="h-4 w-4" />
            <span>Импорт JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFileChange}
            className="hidden"
          />
        </div>

        {dataFeedback && (
          <p
            className={`mt-3 rounded-xl px-3 py-2 text-xs ${
              dataFeedback.kind === 'success'
                ? 'bg-[#E9F3EE] text-[#1E7A56] dark:bg-[#183026] dark:text-[#66C79F]'
                : 'border border-[#F3D8A8] bg-[#FEF6E7] text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]'
            }`}
          >
            {dataFeedback.text}
          </p>
        )}

        <div className="mt-4 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-[#9A5B02] transition-colors hover:bg-[#FEF6E7] dark:text-[#E6A948] dark:hover:bg-[#2B2212]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Сбросить данные</span>
            </button>
          ) : (
            <div className="space-y-3 rounded-xl bg-[#FEF6E7] p-3.5 dark:bg-[#2B2212]">
              <p className="text-sm font-medium text-[#9A5B02] dark:text-[#E6A948]">
                Точно сбросить?
              </p>
              <p className="text-xs leading-relaxed text-[#9A5B02]/90 dark:text-[#E6A948]/90">
                Все траты, ярлычки и архив периодов будут удалены с этого устройства без возможности
                восстановления.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[44px] rounded-xl bg-[#9A5B02] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 dark:bg-[#C67F1A]"
                >
                  Да, сбросить
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-xl bg-white px-4 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#F8F7F4] dark:bg-[#1A1E1C] dark:text-[#F2F3F2] dark:hover:bg-[#242926]"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
