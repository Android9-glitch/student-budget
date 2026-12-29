import {
  CATEGORY_MAP,
  FOOD_SUBCATEGORIES,
  FOOD_SUBCATEGORY_MAP,
  REASON_TAG_MAP,
} from '../data/defaults';
import type {
  AnalyticsSummary,
  AppState,
  CategoryId,
  DailyMetrics,
  Expense,
  FoodSubCategoryId,
  InflationItem,
  PastCycleSummary,
  ReasonTagId,
} from '../types/budget';
import { diffLocalDays, getLocalToday, getLocalYesterday } from './dates';

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function effectiveSpreadDays(expense: Pick<Expense, 'date' | 'spreadDays'>, endDate: string): number {
  const requested = Math.max(1, Math.floor(expense.spreadDays || 1));
  const remainingFromExpense = Math.max(1, diffLocalDays(expense.date, endDate) + 1);
  return Math.min(requested, remainingFromExpense);
}

export function getExpenseDailySlice(expense: Expense, endDate: string): number {
  const days = effectiveSpreadDays(expense, endDate);
  return expense.myShare / days;
}

export function getExpenseAccruedBefore(expense: Expense, day: string, endDate: string): number {
  const days = effectiveSpreadDays(expense, endDate);
  const elapsed = clamp(diffLocalDays(expense.date, day), 0, days);
  return (expense.myShare / days) * elapsed;
}

export function getExpenseSliceOnDay(expense: Expense, day: string, endDate: string): number {
  const days = effectiveSpreadDays(expense, endDate);
  const offset = diffLocalDays(expense.date, day);
  if (offset < 0 || offset >= days) return 0;
  return expense.myShare / days;
}

export function computeFreeStartOfDay(state: AppState, day: string): number {
  const { budgetCycle, expenses, incomes, savingsTransfers } = state;

  const totalIncomes = incomes.reduce((acc, inc) => acc + inc.amount, 0);
  const savingsFromIncomes = incomes
    .filter((inc) => inc.destination === 'savings')
    .reduce((acc, inc) => acc + inc.amount, 0);
  const savingsTransfersBefore = savingsTransfers
    .filter((tr) => tr.date < day)
    .reduce((acc, tr) => acc + tr.amount, 0);

  const paidFixed = budgetCycle.fixedExpenses
    .filter((f) => f.isPaid)
    .reduce((acc, f) => acc + f.amount, 0);
  const unpaidFixed = budgetCycle.fixedExpenses
    .filter((f) => !f.isPaid)
    .reduce((acc, f) => acc + f.amount, 0);

  const unsettledOwed = expenses
    .filter((e) => e.isSplit && !e.owedSettled)
    .reduce((acc, e) => acc + e.owedAmount, 0);

  const accruedBefore = expenses.reduce(
    (acc, e) => acc + getExpenseAccruedBefore(e, day, budgetCycle.endDate),
    0
  );

  return round2(
    budgetCycle.totalInitial +
      totalIncomes -
      paidFixed -
      unpaidFixed -
      (budgetCycle.savingsGoal + savingsFromIncomes + savingsTransfersBefore) -
      unsettledOwed -
      accruedBefore
  );
}

export function computeDailyLimitStart(state: AppState, day: string): number {
  const remainingDays = diffLocalDays(day, state.budgetCycle.endDate) + 1;
  if (remainingDays <= 0) return 0;
  return round2(computeFreeStartOfDay(state, day) / remainingDays);
}

export function computeDailyMetrics(state: AppState, today = getLocalToday()): DailyMetrics {
  const { budgetCycle, expenses, incomes, savingsTransfers, replacements } = state;
  const remainingDays = diffLocalDays(today, budgetCycle.endDate) + 1;
  const totalCycleDays = Math.max(1, diffLocalDays(budgetCycle.startDate, budgetCycle.endDate) + 1);
  const elapsedDays = clamp(diffLocalDays(budgetCycle.startDate, today) + 1, 0, totalCycleDays);
  const isCycleEnded = remainingDays <= 0;

  const totalIncomes = round2(incomes.reduce((acc, inc) => acc + inc.amount, 0));
  const dailyIncomes = round2(
    incomes.filter((inc) => inc.destination === 'daily').reduce((acc, inc) => acc + inc.amount, 0)
  );
  const savingsFromIncomes = round2(
    incomes.filter((inc) => inc.destination === 'savings').reduce((acc, inc) => acc + inc.amount, 0)
  );

  const savingsFromTransfersBeforeToday = round2(
    savingsTransfers.filter((tr) => tr.date < today).reduce((acc, tr) => acc + tr.amount, 0)
  );
  const savingsFromTransfersToday = round2(
    savingsTransfers.filter((tr) => tr.date === today).reduce((acc, tr) => acc + tr.amount, 0)
  );
  const savingsFromTransfersTotal = round2(
    savingsTransfers.reduce((acc, tr) => acc + tr.amount, 0)
  );

  const effectiveSavingsGoal = round2(
    budgetCycle.savingsGoal + savingsFromIncomes + savingsFromTransfersTotal
  );

  const paidFixed = round2(
    budgetCycle.fixedExpenses.filter((f) => f.isPaid).reduce((acc, f) => acc + f.amount, 0)
  );
  const unpaidFixed = round2(
    budgetCycle.fixedExpenses.filter((f) => !f.isPaid).reduce((acc, f) => acc + f.amount, 0)
  );
  const totalFixed = round2(paidFixed + unpaidFixed);

  const unsettledOwed = round2(
    expenses
      .filter((e) => e.isSplit && !e.owedSettled)
      .reduce((acc, e) => acc + e.owedAmount, 0)
  );

  const totalPersonalSpent = round2(expenses.reduce((acc, e) => acc + e.myShare, 0));
  const accruedBeforeToday = round2(
    expenses.reduce((acc, e) => acc + getExpenseAccruedBefore(e, today, budgetCycle.endDate), 0)
  );

  const freeStartOfDay = computeFreeStartOfDay(state, today);
  const dailyLimitStart = isCycleEnded ? 0 : round2(freeStartOfDay / remainingDays);

  const slicesToday = expenses.reduce(
    (acc, e) => acc + getExpenseSliceOnDay(e, today, budgetCycle.endDate),
    0
  );
  const spentAllocatedToday = round2(slicesToday + savingsFromTransfersToday);
  const canSpendToday = isCycleEnded ? 0 : round2(dailyLimitStart - spentAllocatedToday);
  const deficitAmount = freeStartOfDay < 0 ? round2(Math.abs(freeStartOfDay)) : 0;

  const expectedWalletCash = round2(
    budgetCycle.totalInitial +
      totalIncomes -
      paidFixed -
      expenses.reduce(
        (acc, e) => acc + e.myShare + (e.isSplit && !e.owedSettled ? e.owedAmount : 0),
        0
      )
  );

  // Yesterday feedback (compare yesterday's start limit vs yesterday's actual expense slices)
  const yesterday = getLocalYesterday(today);
  let yesterdayDelta: number | null = null;
  let yesterdayImpactPerDay: number | null = null;
  if (!isCycleEnded && yesterday >= budgetCycle.startDate && yesterday < today) {
    const yesterdayExpensesExist = expenses.some((e) => e.date <= yesterday);
    if (yesterdayExpensesExist || elapsedDays > 1) {
      const yLimit = computeDailyLimitStart(state, yesterday);
      const ySlices = expenses.reduce(
        (acc, e) => acc + getExpenseSliceOnDay(e, yesterday, budgetCycle.endDate),
        0
      );
      yesterdayDelta = round2(yLimit - ySlices);
      yesterdayImpactPerDay = remainingDays > 0 ? round2(yesterdayDelta / remainingDays) : 0;
    }
  }

  const survivalDailyFoodLimit = isCycleEnded
    ? 0
    : round2(Math.min(Math.max(0, dailyLimitStart), Math.max(0, freeStartOfDay / remainingDays) * 0.7));

  const replacementSavingsTotal = round2(
    replacements.reduce((acc, r) => acc + Math.max(0, r.fromPrice - r.toPrice) * r.timesReplaced, 0)
  );

  const totalSavedForProgress = round2(
    savingsFromIncomes + savingsFromTransfersTotal + replacementSavingsTotal
  );

  return {
    today,
    remainingDays,
    totalCycleDays,
    elapsedDays,
    isCycleEnded,
    totalInitial: round2(budgetCycle.totalInitial),
    totalIncomes,
    dailyIncomes,
    savingsFromIncomes,
    savingsFromTransfersBeforeToday,
    savingsFromTransfersToday,
    savingsFromTransfersTotal,
    effectiveSavingsGoal,
    paidFixed,
    unpaidFixed,
    totalFixed,
    unsettledOwed,
    totalPersonalSpent,
    accruedBeforeToday,
    spentAllocatedToday,
    freeStartOfDay,
    dailyLimitStart,
    canSpendToday,
    deficitAmount,
    expectedWalletCash,
    yesterdayDelta,
    yesterdayImpactPerDay,
    survivalDailyFoodLimit,
    replacementSavingsTotal,
    totalSavedForProgress,
  };
}

export function computeCardCalibrationDiff(
  expectedWalletCash: number,
  actualCardBalance: number
): { diff: number; kind: 'expense' | 'income' | 'match'; amount: number } {
  const diff = round2(expectedWalletCash - actualCardBalance);
  if (Math.abs(diff) < 0.01) return { diff: 0, kind: 'match', amount: 0 };
  if (diff > 0) return { diff, kind: 'expense', amount: diff };
  return { diff, kind: 'income', amount: Math.abs(diff) };
}

export function computeAnalytics(state: AppState): AnalyticsSummary {
  const { expenses, shortcuts } = state;
  const totalSpent = round2(expenses.reduce((acc, e) => acc + e.myShare, 0));

  // Categories
  const catBuckets = new Map<CategoryId, { amount: number; count: number }>();
  const foodSubBuckets = new Map<FoodSubCategoryId, { amount: number; count: number }>();
  const reasonBuckets = new Map<ReasonTagId, { amount: number; count: number }>();

  for (const e of expenses) {
    const cb = catBuckets.get(e.category) ?? { amount: 0, count: 0 };
    cb.amount += e.myShare;
    cb.count += 1;
    catBuckets.set(e.category, cb);

    if (e.category === 'food') {
      const sub: FoodSubCategoryId = e.subCategory ?? 'groceries';
      const fb = foodSubBuckets.get(sub) ?? { amount: 0, count: 0 };
      fb.amount += e.myShare;
      fb.count += 1;
      foodSubBuckets.set(sub, fb);
    }

    if (e.reasonTag) {
      const rb = reasonBuckets.get(e.reasonTag) ?? { amount: 0, count: 0 };
      rb.amount += e.myShare;
      rb.count += 1;
      reasonBuckets.set(e.reasonTag, rb);
    }
  }

  const categories = Array.from(catBuckets.entries())
    .map(([category, { amount, count }]) => ({
      category,
      label: CATEGORY_MAP[category].label,
      color: CATEGORY_MAP[category].color,
      amount: round2(amount),
      count,
      sharePct: totalSpent > 0 ? round2((amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const foodTotal = round2(
    Array.from(foodSubBuckets.values()).reduce((acc, x) => acc + x.amount, 0)
  );

  const foodSubCategories = FOOD_SUBCATEGORIES.map((meta) => {
    const bucket = foodSubBuckets.get(meta.id) ?? { amount: 0, count: 0 };
    return {
      subCategory: meta.id,
      label: FOOD_SUBCATEGORY_MAP[meta.id].label,
      color: meta.color,
      amount: round2(bucket.amount),
      count: bucket.count,
      sharePct: foodTotal > 0 ? round2((bucket.amount / foodTotal) * 100) : 0,
    };
  });

  const reasons = Array.from(reasonBuckets.entries())
    .map(([reasonTag, { amount, count }]) => ({
      reasonTag,
      label: REASON_TAG_MAP[reasonTag].label,
      amount: round2(amount),
      count,
      sharePct: totalSpent > 0 ? round2((amount / totalSpent) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Micro-leaks: snacks_coffee
  const snacks = foodSubBuckets.get('snacks_coffee') ?? { amount: 0, count: 0 };
  const baseFoodExpenses = expenses.filter(
    (e) => e.category === 'food' && (e.subCategory === 'groceries' || e.subCategory === 'canteen')
  );
  const uniqueBaseFoodDays = new Set(baseFoodExpenses.map((e) => e.date)).size;
  const baseFoodTotal = baseFoodExpenses.reduce((acc, e) => acc + e.myShare, 0);
  const baseFoodDailyCost =
    uniqueBaseFoodDays > 0 && baseFoodTotal > 0
      ? round2(baseFoodTotal / uniqueBaseFoodDays)
      : 350;

  const equivalentFoodDays =
    baseFoodDailyCost > 0 ? round2(snacks.amount / baseFoodDailyCost) : 0;

  // Inflation from shortcut priceHistory
  const inflation: InflationItem[] = shortcuts
    .filter((sc) => sc.priceHistory.length >= 2)
    .map((sc) => {
      const first = sc.priceHistory[0];
      const latest = sc.priceHistory[sc.priceHistory.length - 1];
      const deltaAmount = round2(latest.price - first.price);
      const deltaPct = first.price > 0 ? round2((deltaAmount / first.price) * 100) : 0;
      return {
        shortcutId: sc.id,
        name: sc.name,
        emoji: sc.emoji,
        firstPrice: first.price,
        latestPrice: latest.price,
        deltaAmount,
        deltaPct,
        firstDate: first.date,
        latestDate: latest.date,
        pointsCount: sc.priceHistory.length,
      };
    })
    .filter((item) => Math.abs(item.deltaAmount) > 0.001)
    .sort((a, b) => b.deltaPct - a.deltaPct);

  const avgInflationPct =
    inflation.length > 0
      ? round2(inflation.reduce((acc, i) => acc + i.deltaPct, 0) / inflation.length)
      : 0;

  return {
    totalSpent,
    expenseCount: expenses.length,
    categories,
    foodSubCategories,
    foodTotal,
    reasons,
    microLeaks: {
      count: snacks.count,
      totalAmount: round2(snacks.amount),
      baseFoodDailyCost,
      equivalentFoodDays,
    },
    inflation,
    avgInflationPct,
  };
}

export function buildPastCycleSummary(state: AppState): PastCycleSummary {
  const analytics = computeAnalytics(state);
  const metrics = computeDailyMetrics(state);
  const topCategory: CategoryId = analytics.categories[0]?.category ?? 'food';

  return {
    id: state.budgetCycle.id,
    startDate: state.budgetCycle.startDate,
    endDate: state.budgetCycle.endDate,
    currency: state.budgetCycle.currency,
    totalSpent: analytics.totalSpent,
    totalSaved: round2(Math.max(0, metrics.totalSavedForProgress)),
    topCategory,
    avgInflationPct: analytics.avgInflationPct,
    archivedAt: Date.now(),
  };
}
