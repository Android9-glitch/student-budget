import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEY, createId, createInitialState } from '../data/defaults';
import { getLocalToday } from '../core/dates';
import { formatMoney } from '../core/format';
import {
  buildPastCycleSummary,
  computeAnalytics,
  computeCardCalibrationDiff,
  computeDailyMetrics,
  round2,
} from '../core/math';
import { exportStateJson, importStateJson, loadState, saveState } from '../core/storage';
import { hapticImpact, hapticNotify, syncCloudBackup } from '../core/telegram';
import type {
  AppState,
  BudgetCycle,
  Expense,
  Income,
  IncomeDestination,
  ReasonTagId,
  ReplacementPair,
  SavingsTransfer,
  Shortcut,
  SurvivalChecklistItem,
  ThemeMode,
} from '../types/budget';
import type {
  BudgetStoreContextValue,
  NewExpenseInput,
  OnboardingPayload,
  ToastState,
} from '../types/store';

const BudgetContext = createContext<BudgetStoreContextValue | null>(null);

function buildExpenseRecord(input: NewExpenseInput, today: string): Expense {
  const price = round2(Math.max(0, input.price));
  const isSplit = Boolean(input.isSplit);
  const rawShare = input.myShare !== undefined ? input.myShare : price;
  const myShare = isSplit ? round2(Math.min(price, Math.max(0, rawShare))) : price;
  const owedAmount = isSplit ? round2(Math.max(0, price - myShare)) : 0;
  const spreadDays = Math.max(1, Math.floor(input.spreadDays ?? 1));
  const subCategory =
    input.category === 'food' ? (input.subCategory ?? 'groceries') : undefined;

  return {
    id: createId('exp'),
    timestamp: Date.now(),
    date: input.date ?? today,
    shortcutId: input.shortcutId ?? null,
    name: input.name.trim() || 'Покупка',
    price,
    myShare,
    isSplit,
    owedAmount,
    owedSettled: false,
    category: input.category,
    subCategory,
    reasonTag: input.reasonTag,
    spreadDays,
  };
}

export function BudgetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [today, setToday] = useState<string>(() => getLocalToday());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Keep local day in sync if app stays open past midnight
  useEffect(() => {
    const syncDay = () => {
      const next = getLocalToday();
      setToday((prev) => (prev === next ? prev : next));
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncDay();
    };

    window.addEventListener('focus', syncDay);
    document.addEventListener('visibilitychange', handleVisibility);
    const interval = window.setInterval(syncDay, 60_000);

    return () => {
      window.removeEventListener('focus', syncDay);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(interval);
    };
  }, []);

  // Auto-save to localStorage + optional Telegram CloudStorage backup
  useEffect(() => {
    const result = saveState(state);
    if (!result.ok) {
      setStorageWarning(result.error);
    } else {
      setStorageWarning(null);
      syncCloudBackup(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state]);

  // Clear toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
      message: string,
      variant: ToastState['variant'] = 'neutral',
      extra?: Pick<ToastState, 'undoExpenseId' | 'reasonExpenseId' | 'selectedReason'>
    ) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: createId('toast'),
        message,
        variant,
        ...extra,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 4000);
    },
    []
  );

  const metrics = useMemo(() => computeDailyMetrics(state, today), [state, today]);
  const analytics = useMemo(() => computeAnalytics(state), [state]);

  const todayExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.date === today)
        .sort((a, b) => b.timestamp - a.timestamp),
    [state.expenses, today]
  );

  const unsettledExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.isSplit && !e.owedSettled && e.owedAmount > 0)
        .sort((a, b) => b.timestamp - a.timestamp),
    [state.expenses]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const completeOnboarding = useCallback(
    (payload: OnboardingPayload) => {
      const currentDay = getLocalToday();
      setToday(currentDay);
      setState((prev) => ({
        ...prev,
        onboardingCompleted: true,
        budgetCycle: {
          ...prev.budgetCycle,
          id: createId('cyc'),
          totalInitial: round2(Math.max(0, payload.totalInitial)),
          savingsGoal: round2(Math.max(0, payload.savingsGoal)),
          startDate: currentDay,
          endDate: payload.endDate,
          currency: payload.currency,
        },
        shortcuts: payload.shortcuts.map((sc) => ({
          ...sc,
          currentPrice: round2(Math.max(0, sc.currentPrice)),
          priceHistory:
            sc.priceHistory.length > 0
              ? sc.priceHistory
              : [{ date: currentDay, price: round2(Math.max(0, sc.currentPrice)) }],
        })),
      }));
      hapticNotify('success');
      showToast('Бюджет готов. Можно отмечать первые траты.', 'success');
    },
    [showToast]
  );

  const addExpense = useCallback(
    (input: NewExpenseInput, options?: { silent?: boolean; showUndo?: boolean }): Expense => {
      const exp = buildExpenseRecord(input, today);
      setState((prev) => ({
        ...prev,
        expenses: [exp, ...prev.expenses],
      }));
      if (!options?.silent) {
        const currency = stateRef.current.budgetCycle.currency;
        showToast(
          `${exp.name}: −${formatMoney(exp.myShare, currency)}`,
          'neutral',
          options?.showUndo
            ? { undoExpenseId: exp.id, reasonExpenseId: exp.id }
            : { reasonExpenseId: exp.id }
        );
      }
      return exp;
    },
    [today, showToast]
  );

  const addExpensesBatch = useCallback(
    (inputs: NewExpenseInput[]): Expense[] => {
      if (inputs.length === 0) return [];
      const created = inputs.map((input, idx) => {
        const exp = buildExpenseRecord(input, today);
        return { ...exp, timestamp: exp.timestamp + idx };
      });
      const usedCounts = new Map<string, number>();
      for (const exp of created) {
        if (exp.shortcutId) {
          usedCounts.set(exp.shortcutId, (usedCounts.get(exp.shortcutId) ?? 0) + 1);
        }
      }

      setState((prev) => ({
        ...prev,
        expenses: [...created.slice().reverse(), ...prev.expenses],
        shortcuts:
          usedCounts.size > 0
            ? prev.shortcuts.map((sc) => {
                const inc = usedCounts.get(sc.id);
                return inc ? { ...sc, usageCount: sc.usageCount + inc } : sc;
              })
            : prev.shortcuts,
      }));

      const total = round2(created.reduce((acc, e) => acc + e.myShare, 0));
      const currency = stateRef.current.budgetCycle.currency;
      hapticImpact('light');
      if (created.length === 1) {
        const single = created[0];
        showToast(`${single.name}: −${formatMoney(single.myShare, currency)}`, 'neutral', {
          undoExpenseId: single.id,
          reasonExpenseId: single.id,
        });
      } else {
        showToast(`Добавлено позиций: ${created.length} (−${formatMoney(total, currency)})`, 'success');
      }
      return created;
    },
    [today, showToast]
  );

  const updateExpense = useCallback(
    (id: string, patch: Partial<Omit<Expense, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((exp) => {
          if (exp.id !== id) return exp;
          const nextCategory = patch.category ?? exp.category;
          const nextPrice = round2(Math.max(0, patch.price ?? exp.price));
          const nextIsSplit = patch.isSplit ?? exp.isSplit;
          const rawShare =
            patch.myShare !== undefined
              ? patch.myShare
              : nextIsSplit
                ? exp.myShare
                : nextPrice;
          const nextShare = nextIsSplit
            ? round2(Math.min(nextPrice, Math.max(0, rawShare)))
            : nextPrice;
          const nextOwed = nextIsSplit ? round2(Math.max(0, nextPrice - nextShare)) : 0;
          const nextSpread = Math.max(1, Math.floor(patch.spreadDays ?? exp.spreadDays));

          return {
            ...exp,
            ...patch,
            category: nextCategory,
            subCategory:
              nextCategory === 'food'
                ? (patch.subCategory ?? exp.subCategory ?? 'groceries')
                : undefined,
            price: nextPrice,
            isSplit: nextIsSplit,
            myShare: nextShare,
            owedAmount: nextOwed,
            owedSettled: nextIsSplit ? (patch.owedSettled ?? exp.owedSettled) : false,
            spreadDays: nextSpread,
          };
        }),
      }));
      showToast('Запись обновлена', 'neutral');
    },
    [showToast]
  );

  const deleteExpense = useCallback(
    (id: string, options?: { silent?: boolean }) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      setToast((prev) => {
        if (prev && (prev.undoExpenseId === id || prev.reasonExpenseId === id)) {
          if (toastTimerRef.current !== null) {
            window.clearTimeout(toastTimerRef.current);
            toastTimerRef.current = null;
          }
          return null;
        }
        return prev;
      });
      if (!options?.silent) {
        hapticImpact('light');
        showToast('Трата удалена', 'neutral');
      }
    },
    [showToast]
  );

  const attachReasonToExpense = useCallback((id: string, reasonTag: ReasonTagId | undefined) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((exp) =>
        exp.id === id ? { ...exp, reasonTag } : exp
      ),
    }));
    setToast((prev) =>
      prev && prev.reasonExpenseId === id ? { ...prev, selectedReason: reasonTag } : prev
    );
    hapticImpact('light');
  }, []);

  const settleOwedExpense = useCallback(
    (id: string) => {
      const target = stateRef.current.expenses.find((e) => e.id === id);
      if (!target || !target.isSplit || target.owedSettled) return;
      const currency = stateRef.current.budgetCycle.currency;
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.id === id ? { ...e, owedSettled: true, owedSettledAt: Date.now() } : e
        ),
      }));
      hapticNotify('success');
      showToast(`Вернули ${formatMoney(target.owedAmount, currency)} — лимит обновлён`, 'success');
    },
    [showToast]
  );

  const settleAllOwed = useCallback(() => {
    const pending = stateRef.current.expenses.filter(
      (e) => e.isSplit && !e.owedSettled && e.owedAmount > 0
    );
    if (pending.length === 0) return;
    const sum = round2(pending.reduce((acc, e) => acc + e.owedAmount, 0));
    const currency = stateRef.current.budgetCycle.currency;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.isSplit && !e.owedSettled ? { ...e, owedSettled: true, owedSettledAt: now } : e
      ),
    }));
    hapticNotify('success');
    showToast(`Все долги закрыты (+${formatMoney(sum, currency)})`, 'success');
  }, [showToast]);

  const tapShortcut = useCallback(
    (id: string) => {
      const sc = stateRef.current.shortcuts.find((s) => s.id === id);
      if (!sc) return;

      const exp = buildExpenseRecord(
        {
          name: sc.name,
          price: sc.currentPrice,
          category: sc.category,
          subCategory: sc.subCategory,
          shortcutId: sc.id,
          date: today,
        },
        today
      );

      setState((prev) => ({
        ...prev,
        shortcuts: prev.shortcuts.map((s) =>
          s.id === id ? { ...s, usageCount: s.usageCount + 1 } : s
        ),
        expenses: [exp, ...prev.expenses],
      }));

      const currency = stateRef.current.budgetCycle.currency;
      hapticImpact('light');
      showToast(`${sc.name}: −${formatMoney(exp.myShare, currency)}`, 'neutral', {
        undoExpenseId: exp.id,
        reasonExpenseId: exp.id,
      });
    },
    [today, showToast]
  );

  const tapShortcutOneOff = useCallback(
    (id: string, price: number, multiplier: number) => {
      const sc = stateRef.current.shortcuts.find((s) => s.id === id);
      if (!sc) return;
      const safeMultiplier = Math.max(1, Math.floor(multiplier));
      const total = round2(Math.max(0, price) * safeMultiplier);
      if (total <= 0) return;

      const label = safeMultiplier > 1 ? `${sc.name} ×${safeMultiplier}` : sc.name;
      const exp = buildExpenseRecord(
        {
          name: label,
          price: total,
          category: sc.category,
          subCategory: sc.subCategory,
          shortcutId: sc.id,
          date: today,
        },
        today
      );

      setState((prev) => ({
        ...prev,
        shortcuts: prev.shortcuts.map((s) =>
          s.id === id ? { ...s, usageCount: s.usageCount + 1 } : s
        ),
        expenses: [exp, ...prev.expenses],
      }));

      const currency = stateRef.current.budgetCycle.currency;
      hapticImpact('light');
      showToast(`${label}: −${formatMoney(exp.myShare, currency)}`, 'neutral', {
        undoExpenseId: exp.id,
        reasonExpenseId: exp.id,
      });
    },
    [today, showToast]
  );

  const addShortcut = useCallback(
    (input: Omit<Shortcut, 'id' | 'usageCount' | 'priceHistory'>) => {
      const cleanPrice = round2(Math.max(0, input.currentPrice));
      const next: Shortcut = {
        id: createId('sc'),
        name: input.name.trim() || 'Новый ярлычок',
        emoji: input.emoji || '🛒',
        currentPrice: cleanPrice,
        category: input.category,
        subCategory: input.category === 'food' ? (input.subCategory ?? 'groceries') : undefined,
        usageCount: 0,
        priceHistory: [{ date: today, price: cleanPrice }],
      };
      setState((prev) => ({
        ...prev,
        shortcuts: [...prev.shortcuts, next],
      }));
      showToast(`Ярлычок «${next.name}» добавлен`, 'success');
    },
    [today, showToast]
  );

  const updateShortcut = useCallback(
    (
      id: string,
      patch: Partial<Pick<Shortcut, 'name' | 'emoji' | 'currentPrice' | 'category' | 'subCategory'>>
    ) => {
      setState((prev) => ({
        ...prev,
        shortcuts: prev.shortcuts.map((sc) => {
          if (sc.id !== id) return sc;
          const nextCategory = patch.category ?? sc.category;
          const nextPrice =
            patch.currentPrice !== undefined
              ? round2(Math.max(0, patch.currentPrice))
              : sc.currentPrice;
          const priceChanged = Math.abs(nextPrice - sc.currentPrice) > 0.004;
          const nextHistory = priceChanged
            ? [...sc.priceHistory, { date: today, price: nextPrice }]
            : sc.priceHistory;

          return {
            ...sc,
            ...patch,
            name: patch.name !== undefined ? patch.name.trim() || sc.name : sc.name,
            category: nextCategory,
            subCategory:
              nextCategory === 'food'
                ? (patch.subCategory ?? sc.subCategory ?? 'groceries')
                : undefined,
            currentPrice: nextPrice,
            priceHistory: nextHistory,
          };
        }),
      }));
      showToast('Ярлычок обновлён (старые траты не изменены)', 'neutral');
    },
    [today, showToast]
  );

  const deleteShortcut = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        shortcuts: prev.shortcuts.filter((sc) => sc.id !== id),
      }));
      showToast('Ярлычок удалён', 'neutral');
    },
    [showToast]
  );

  const addIncome = useCallback(
    (amount: number, note: string, destination: IncomeDestination) => {
      const cleanAmount = round2(Math.max(0, amount));
      if (cleanAmount <= 0) return;
      const inc: Income = {
        id: createId('inc'),
        timestamp: Date.now(),
        date: today,
        amount: cleanAmount,
        note: note.trim() || (destination === 'savings' ? 'Пополнение копилки' : 'Поступление'),
        destination,
      };
      setState((prev) => ({
        ...prev,
        incomes: [inc, ...prev.incomes],
      }));
      const currency = stateRef.current.budgetCycle.currency;
      hapticNotify('success');
      showToast(
        destination === 'savings'
          ? `+${formatMoney(cleanAmount, currency)} в отложенное`
          : `+${formatMoney(cleanAmount, currency)} распределено по дням`,
        'success'
      );
    },
    [today, showToast]
  );

  const transferTodaySavings = useCallback(
    (amount?: number) => {
      const currentMetrics = computeDailyMetrics(stateRef.current, today);
      const targetAmount = round2(
        amount !== undefined ? Math.max(0, amount) : Math.max(0, currentMetrics.canSpendToday)
      );
      if (targetAmount <= 0) {
        showToast('На сегодня свободного остатка для копилки нет', 'warning');
        return;
      }
      const tr: SavingsTransfer = {
        id: createId('sav'),
        timestamp: Date.now(),
        date: today,
        amount: targetAmount,
      };
      setState((prev) => ({
        ...prev,
        savingsTransfers: [tr, ...prev.savingsTransfers],
      }));
      const currency = stateRef.current.budgetCycle.currency;
      hapticNotify('success');
      showToast(`Отложено ${formatMoney(targetAmount, currency)} в копилку`, 'success');
    },
    [today, showToast]
  );

  const calibrateCardBalance = useCallback(
    (actualBalance: number) => {
      const currentMetrics = computeDailyMetrics(stateRef.current, today);
      const currency = stateRef.current.budgetCycle.currency;
      const result = computeCardCalibrationDiff(currentMetrics.expectedWalletCash, actualBalance);

      if (result.kind === 'match') {
        hapticNotify('success');
        showToast('Баланс на карте полностью совпадает с расчётом', 'success');
        return;
      }

      if (result.kind === 'expense') {
        const exp = buildExpenseRecord(
          {
            name: 'Корректировка баланса',
            price: result.amount,
            category: 'other',
            date: today,
          },
          today
        );
        setState((prev) => ({
          ...prev,
          expenses: [exp, ...prev.expenses],
        }));
        showToast(`Учтена разница: −${formatMoney(result.amount, currency)}`, 'neutral', {
          undoExpenseId: exp.id,
        });
      } else {
        const inc: Income = {
          id: createId('inc'),
          timestamp: Date.now(),
          date: today,
          amount: result.amount,
          note: 'Корректировка баланса',
          destination: 'daily',
        };
        setState((prev) => ({
          ...prev,
          incomes: [inc, ...prev.incomes],
        }));
        showToast(`Баланс сверен: +${formatMoney(result.amount, currency)}`, 'success');
      }
    },
    [today, showToast]
  );

  const reduceSavingsGoalByDeficit = useCallback(() => {
    const current = stateRef.current;
    const currentMetrics = computeDailyMetrics(current, today);
    if (currentMetrics.deficitAmount <= 0 || current.budgetCycle.savingsGoal <= 0) return;

    const cut = round2(Math.min(current.budgetCycle.savingsGoal, currentMetrics.deficitAmount));
    setState((prev) => ({
      ...prev,
      budgetCycle: {
        ...prev.budgetCycle,
        savingsGoal: round2(Math.max(0, prev.budgetCycle.savingsGoal - cut)),
      },
    }));
    hapticNotify('success');
    showToast(
      `Цель накоплений снижена на ${formatMoney(cut, current.budgetCycle.currency)}`,
      'success'
    );
  }, [today, showToast]);

  const updateCycle = useCallback(
    (
      patch: Partial<
        Pick<BudgetCycle, 'totalInitial' | 'savingsGoal' | 'startDate' | 'endDate' | 'currency'>
      >
    ) => {
      setState((prev) => ({
        ...prev,
        budgetCycle: {
          ...prev.budgetCycle,
          ...patch,
          totalInitial:
            patch.totalInitial !== undefined
              ? round2(Math.max(0, patch.totalInitial))
              : prev.budgetCycle.totalInitial,
          savingsGoal:
            patch.savingsGoal !== undefined
              ? round2(Math.max(0, patch.savingsGoal))
              : prev.budgetCycle.savingsGoal,
        },
      }));
      showToast('Параметры периода обновлены', 'neutral');
    },
    [showToast]
  );

  const addFixedExpense = useCallback(
    (name: string, amount: number, dueDate?: string) => {
      const cleanAmount = round2(Math.max(0, amount));
      if (!name.trim() || cleanAmount <= 0) return;
      setState((prev) => ({
        ...prev,
        budgetCycle: {
          ...prev.budgetCycle,
          fixedExpenses: [
            ...prev.budgetCycle.fixedExpenses,
            {
              id: createId('fx'),
              name: name.trim(),
              amount: cleanAmount,
              isPaid: false,
              dueDate,
            },
          ],
        },
      }));
      showToast('Обязательный платёж добавлен', 'success');
    },
    [showToast]
  );

  const toggleFixedExpense = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        budgetCycle: {
          ...prev.budgetCycle,
          fixedExpenses: prev.budgetCycle.fixedExpenses.map((fx) => {
            if (fx.id !== id) return fx;
            const nextPaid = !fx.isPaid;
            return {
              ...fx,
              isPaid: nextPaid,
              paidAt: nextPaid ? today : undefined,
            };
          }),
        },
      }));
      hapticImpact('light');
    },
    [today]
  );

  const deleteFixedExpense = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        budgetCycle: {
          ...prev.budgetCycle,
          fixedExpenses: prev.budgetCycle.fixedExpenses.filter((fx) => fx.id !== id),
        },
      }));
      showToast('Платёж удалён', 'neutral');
    },
    [showToast]
  );

  const archiveAndStartNewCycle = useCallback(
    (next: { totalInitial: number; savingsGoal: number; endDate: string }) => {
      const currentDay = getLocalToday();
      setToday(currentDay);
      setState((prev) => {
        const summary = buildPastCycleSummary(prev);
        return {
          ...prev,
          survivalMode: false,
          pastCycles: [summary, ...prev.pastCycles],
          budgetCycle: {
            id: createId('cyc'),
            totalInitial: round2(Math.max(0, next.totalInitial)),
            savingsGoal: round2(Math.max(0, next.savingsGoal)),
            startDate: currentDay,
            endDate: next.endDate,
            currency: prev.budgetCycle.currency,
            fixedExpenses: prev.budgetCycle.fixedExpenses.map((fx) => ({
              ...fx,
              isPaid: false,
              paidAt: undefined,
            })),
          },
          expenses: [],
          incomes: [],
          savingsTransfers: [],
          replacements: prev.replacements.map((r) => ({ ...r, timesReplaced: 0 })),
          survivalChecklist: prev.survivalChecklist.map((item) => ({
            ...item,
            isBought: false,
            actualPrice: undefined,
          })),
        };
      });
      hapticNotify('success');
      showToast('Прошлый период в архиве. Новый период начат.', 'success');
    },
    [showToast]
  );

  const addReplacement = useCallback(
    (input: Omit<ReplacementPair, 'id' | 'timesReplaced'>) => {
      const pair: ReplacementPair = {
        id: createId('rep'),
        fromName: input.fromName.trim(),
        fromShortcutId: input.fromShortcutId,
        fromPrice: round2(Math.max(0, input.fromPrice)),
        toName: input.toName.trim(),
        toPrice: round2(Math.max(0, input.toPrice)),
        timesReplaced: 0,
      };
      setState((prev) => ({
        ...prev,
        replacements: [...prev.replacements, pair],
      }));
      showToast('Пара замены добавлена', 'success');
    },
    [showToast]
  );

  const triggerReplacement = useCallback(
    (id: string) => {
      const pair = stateRef.current.replacements.find((r) => r.id === id);
      if (!pair) return;
      const saved = round2(Math.max(0, pair.fromPrice - pair.toPrice));
      const currency = stateRef.current.budgetCycle.currency;
      setState((prev) => ({
        ...prev,
        replacements: prev.replacements.map((r) =>
          r.id === id ? { ...r, timesReplaced: r.timesReplaced + 1 } : r
        ),
      }));
      hapticNotify('success');
      showToast(
        saved > 0
          ? `Отлично! Экономия ${formatMoney(saved, currency)}`
          : 'Замена отмечена',
        'success'
      );
    },
    [showToast]
  );

  const deleteReplacement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      replacements: prev.replacements.filter((r) => r.id !== id),
    }));
  }, []);

  const toggleSurvivalMode = useCallback(
    (enabled?: boolean) => {
      setState((prev) => {
        const next = enabled !== undefined ? enabled : !prev.survivalMode;
        return { ...prev, survivalMode: next };
      });
      hapticImpact('light');
    },
    []
  );

  const addChecklistItem = useCallback((name: string, plannedPrice: number) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    setState((prev) => ({
      ...prev,
      survivalChecklist: [
        ...prev.survivalChecklist,
        {
          id: createId('surv'),
          name: cleanName,
          plannedPrice: round2(Math.max(0, plannedPrice)),
          isBought: false,
        },
      ],
    }));
  }, []);

  const updateChecklistItem = useCallback(
    (id: string, patch: Partial<Omit<SurvivalChecklistItem, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        survivalChecklist: prev.survivalChecklist.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      }));
    },
    []
  );

  const completeChecklistItemToExpense = useCallback(
    (id: string, actualPrice: number) => {
      const item = stateRef.current.survivalChecklist.find((i) => i.id === id);
      if (!item || item.isBought) return;
      const cleanPrice = round2(Math.max(0, actualPrice));
      const exp = buildExpenseRecord(
        {
          name: item.name,
          price: cleanPrice,
          category: 'food',
          subCategory: 'groceries',
          date: today,
        },
        today
      );
      setState((prev) => ({
        ...prev,
        survivalChecklist: prev.survivalChecklist.map((i) =>
          i.id === id ? { ...i, isBought: true, actualPrice: cleanPrice } : i
        ),
        expenses: cleanPrice > 0 ? [exp, ...prev.expenses] : prev.expenses,
      }));
      const currency = stateRef.current.budgetCycle.currency;
      hapticNotify('success');
      showToast(
        cleanPrice > 0
          ? `Куплено: ${item.name} (−${formatMoney(cleanPrice, currency)})`
          : `Отмечено: ${item.name}`,
        'success',
        cleanPrice > 0 ? { undoExpenseId: exp.id } : undefined
      );
    },
    [today, showToast]
  );

  const deleteChecklistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      survivalChecklist: prev.survivalChecklist.filter((i) => i.id !== id),
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    return exportStateJson(stateRef.current);
  }, []);

  const importBackupJson = useCallback(
    (raw: string): { ok: true } | { ok: false; error: string } => {
      const res = importStateJson(raw);
      if (!res.ok) return res;
      setState(res.state);
      hapticNotify('success');
      showToast('Резервная копия восстановлена', 'success');
      return { ok: true };
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = createInitialState(getLocalToday());
    setToday(getLocalToday());
    setState(fresh);
    dismissToast();
    showToast('Данные сброшены', 'neutral');
  }, [dismissToast, showToast]);

  const value = useMemo<BudgetStoreContextValue>(
    () => ({
      state,
      metrics,
      analytics,
      todayExpenses,
      unsettledExpenses,
      storageWarning,
      toast,
      dismissToast,
      showToast,
      setTheme,
      completeOnboarding,
      addExpense,
      addExpensesBatch,
      updateExpense,
      deleteExpense,
      attachReasonToExpense,
      settleOwedExpense,
      settleAllOwed,
      tapShortcut,
      tapShortcutOneOff,
      addShortcut,
      updateShortcut,
      deleteShortcut,
      addIncome,
      transferTodaySavings,
      calibrateCardBalance,
      reduceSavingsGoalByDeficit,
      updateCycle,
      addFixedExpense,
      toggleFixedExpense,
      deleteFixedExpense,
      archiveAndStartNewCycle,
      addReplacement,
      triggerReplacement,
      deleteReplacement,
      toggleSurvivalMode,
      addChecklistItem,
      updateChecklistItem,
      completeChecklistItemToExpense,
      deleteChecklistItem,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    }),
    [
      state,
      metrics,
      analytics,
      todayExpenses,
      unsettledExpenses,
      storageWarning,
      toast,
      dismissToast,
      showToast,
      setTheme,
      completeOnboarding,
      addExpense,
      addExpensesBatch,
      updateExpense,
      deleteExpense,
      attachReasonToExpense,
      settleOwedExpense,
      settleAllOwed,
      tapShortcut,
      tapShortcutOneOff,
      addShortcut,
      updateShortcut,
      deleteShortcut,
      addIncome,
      transferTodaySavings,
      calibrateCardBalance,
      reduceSavingsGoalByDeficit,
      updateCycle,
      addFixedExpense,
      toggleFixedExpense,
      deleteFixedExpense,
      archiveAndStartNewCycle,
      addReplacement,
      triggerReplacement,
      deleteReplacement,
      toggleSurvivalMode,
      addChecklistItem,
      updateChecklistItem,
      completeChecklistItemToExpense,
      deleteChecklistItem,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    ]
  );

  return <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>;
}

export function useBudget(): BudgetStoreContextValue {
  const ctx = useContext(BudgetContext);
  if (!ctx) {
    throw new Error('useBudget must be used inside BudgetProvider');
  }
  return ctx;
}
