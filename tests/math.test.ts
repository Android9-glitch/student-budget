import { describe, expect, it } from 'vitest';
import { addLocalDays, diffLocalDays } from '../src/core/dates';
import {
  computeAnalytics,
  computeCardCalibrationDiff,
  computeDailyLimitStart,
  computeDailyMetrics,
  computeFreeStartOfDay,
  effectiveSpreadDays,
  getExpenseSliceOnDay,
} from '../src/core/math';
import { createInitialState } from '../src/data/defaults';
import type { AppState, Expense } from '../src/types/budget';

function makeState(today = '2026-05-01', totalDays = 10): AppState {
  const s = createInitialState(today);
  s.onboardingCompleted = true;
  s.budgetCycle = {
    id: 'cyc_test',
    totalInitial: 10000,
    savingsGoal: 1000,
    startDate: today,
    endDate: addLocalDays(today, totalDays - 1),
    currency: '₽',
    fixedExpenses: [{ id: 'fx1', name: 'Общежитие', amount: 2000, isPaid: false }],
  };
  s.expenses = [];
  s.incomes = [];
  s.savingsTransfers = [];
  return s;
}

describe('core dates', () => {
  it('computes local day differences accurately across month boundary', () => {
    expect(diffLocalDays('2026-04-28', '2026-05-02')).toBe(4);
    expect(addLocalDays('2026-04-28', 4)).toBe('2026-05-02');
  });
});

describe('core math invariants', () => {
  it('calculates daily limit excluding savingsGoal and unpaid fixed expenses', () => {
    const s = makeState('2026-05-01', 10);
    // Free = 10000 - 1000 (savings) - 2000 (unpaid fixed) = 7000; D = 10 -> 700/day
    const m = computeDailyMetrics(s, '2026-05-01');
    expect(m.remainingDays).toBe(10);
    expect(m.freeStartOfDay).toBe(7000);
    expect(m.dailyLimitStart).toBe(700);
    expect(m.canSpendToday).toBe(700);
    expect(m.deficitAmount).toBe(0);
  });

  it('keeps freeStartOfDay invariant when toggling fixedExpense.isPaid', () => {
    const s = makeState('2026-05-01', 10);
    const before = computeFreeStartOfDay(s, '2026-05-01');
    const beforeCash = computeDailyMetrics(s, '2026-05-01').expectedWalletCash;

    s.budgetCycle.fixedExpenses[0].isPaid = true;
    const after = computeFreeStartOfDay(s, '2026-05-01');
    const afterCash = computeDailyMetrics(s, '2026-05-01').expectedWalletCash;

    expect(after).toBe(before);
    expect(afterCash).toBe(beforeCash - 2000);
  });

  it('conserves spreadDays without double-counting and caps at cycle endDate', () => {
    const s = makeState('2026-05-01', 10);
    const bigGrocery: Expense = {
      id: 'ex1',
      timestamp: Date.now(),
      date: '2026-05-01',
      shortcutId: null,
      name: 'Закупка продуктов',
      price: 2000,
      myShare: 2000,
      isSplit: false,
      owedAmount: 0,
      owedSettled: false,
      category: 'food',
      subCategory: 'groceries',
      spreadDays: 4,
    };
    s.expenses.push(bigGrocery);

    // Day 1: limit start = 700, slice today = 500, canSpendToday = 200
    const d1 = computeDailyMetrics(s, '2026-05-01');
    expect(d1.dailyLimitStart).toBe(700);
    expect(d1.spentAllocatedToday).toBe(500);
    expect(d1.canSpendToday).toBe(200);

    // Day 2: accruedBefore = 500, free = 6500, remaining = 9 -> 722.22, slice today = 500
    const d2 = computeDailyMetrics(s, '2026-05-02');
    expect(d2.accruedBeforeToday).toBe(500);
    expect(d2.freeStartOfDay).toBe(6500);
    expect(d2.dailyLimitStart).toBe(722.22);
    expect(d2.spentAllocatedToday).toBe(500);

    // Sum of slices over all cycle days strictly equals myShare (2000)
    let sumSlices = 0;
    for (let i = 0; i < 10; i++) {
      const day = addLocalDays('2026-05-01', i);
      sumSlices += getExpenseSliceOnDay(bigGrocery, day, s.budgetCycle.endDate);
    }
    expect(sumSlices).toBeCloseTo(2000, 6);

    // Capped at endDate: expense on day 9 (2 days left) with spreadDays=5 -> effective 2
    const lateExpense: Expense = {
      ...bigGrocery,
      id: 'ex2',
      date: '2026-05-09',
      spreadDays: 5,
    };
    expect(effectiveSpreadDays(lateExpense, s.budgetCycle.endDate)).toBe(2);
    expect(getExpenseSliceOnDay(lateExpense, '2026-05-09', s.budgetCycle.endDate)).toBe(1000);
    expect(getExpenseSliceOnDay(lateExpense, '2026-05-10', s.budgetCycle.endDate)).toBe(1000);
  });

  it('locks unsettled split debt out of cash and restores it when settled, while analytics use myShare', () => {
    const s = makeState('2026-05-01', 10);
    s.expenses.push({
      id: 'ex_split',
      timestamp: Date.now(),
      date: '2026-05-01',
      shortcutId: null,
      name: 'Пицца с друзьями',
      price: 1200,
      myShare: 400,
      isSplit: true,
      owedAmount: 800,
      owedSettled: false,
      category: 'food',
      subCategory: 'cafe_delivery',
      spreadDays: 1,
    });

    const beforeSettle = computeDailyMetrics(s, '2026-05-01');
    // Unsettled owed 800 reduces free pool from 7000 to 6200 -> 620/day
    expect(beforeSettle.unsettledOwed).toBe(800);
    expect(beforeSettle.freeStartOfDay).toBe(6200);
    expect(beforeSettle.dailyLimitStart).toBe(620);
    expect(beforeSettle.canSpendToday).toBe(220);
    expect(beforeSettle.expectedWalletCash).toBe(10000 - 1200);

    // Analytics always count myShare = 400
    const analytics = computeAnalytics(s);
    expect(analytics.totalSpent).toBe(400);

    // Friend returns 800
    s.expenses[0].owedSettled = true;
    const afterSettle = computeDailyMetrics(s, '2026-05-01');
    expect(afterSettle.unsettledOwed).toBe(0);
    expect(afterSettle.freeStartOfDay).toBe(7000);
    expect(afterSettle.canSpendToday).toBe(300);
    expect(afterSettle.expectedWalletCash).toBe(10000 - 400);
  });

  it('zeros canSpendToday on 1-tap savings transfer without reducing tomorrow limit', () => {
    const s = makeState('2026-05-01', 10);
    // Spend 200 today; limit start = 700; remaining unspent today = 500
    s.expenses.push({
      id: 'ex_1',
      timestamp: Date.now(),
      date: '2026-05-01',
      shortcutId: null,
      name: 'Обед',
      price: 200,
      myShare: 200,
      isSplit: false,
      owedAmount: 0,
      owedSettled: false,
      category: 'food',
      subCategory: 'canteen',
      spreadDays: 1,
    });

    const tomorrowBefore = computeDailyLimitStart(s, '2026-05-02');
    // Without transfer: free tomorrow = 6800, 9 days -> 755.56
    expect(tomorrowBefore).toBe(755.56);

    const beforeTransfer = computeDailyMetrics(s, '2026-05-01');
    expect(beforeTransfer.canSpendToday).toBe(500);

    s.savingsTransfers.push({
      id: 'st_1',
      timestamp: Date.now(),
      date: '2026-05-01',
      amount: 500,
    });

    const afterTransfer = computeDailyMetrics(s, '2026-05-01');
    expect(afterTransfer.canSpendToday).toBe(0);
    expect(afterTransfer.effectiveSavingsGoal).toBe(1500);

    // Tomorrow: free = 7000 - 500 (transfer before) - 200 (spent before) = 6300 / 9 = 700 (stays at base!)
    const tomorrowAfter = computeDailyLimitStart(s, '2026-05-02');
    expect(tomorrowAfter).toBe(700);
  });

  it('handles D <= 0 cleanly without Infinity or NaN', () => {
    const s = makeState('2026-05-01', 5);
    const m = computeDailyMetrics(s, '2026-05-06');
    expect(m.isCycleEnded).toBe(true);
    expect(m.remainingDays).toBe(0);
    expect(m.dailyLimitStart).toBe(0);
    expect(m.canSpendToday).toBe(0);
    expect(Number.isFinite(m.dailyLimitStart)).toBe(true);
    expect(Number.isFinite(m.canSpendToday)).toBe(true);
  });

  it('reports calm deficit when freeStartOfDay is negative', () => {
    const s = makeState('2026-05-01', 10);
    s.budgetCycle.savingsGoal = 9000;
    // Free = 10000 - 2000 (fixed) - 9000 (goal) = -1000
    const m = computeDailyMetrics(s, '2026-05-01');
    expect(m.freeStartOfDay).toBe(-1000);
    expect(m.deficitAmount).toBe(1000);
  });

  it('computes card balance calibration diff for both shortage and surplus', () => {
    expect(computeCardCalibrationDiff(5000, 4650)).toEqual({
      diff: 350,
      kind: 'expense',
      amount: 350,
    });
    expect(computeCardCalibrationDiff(5000, 5200)).toEqual({
      diff: -200,
      kind: 'income',
      amount: 200,
    });
    expect(computeCardCalibrationDiff(5000, 5000)).toEqual({
      diff: 0,
      kind: 'match',
      amount: 0,
    });
  });

  it('preserves historical expense snapshot when shortcut price changes and tracks inflation', () => {
    const s = makeState('2026-05-01', 10);
    const sc = s.shortcuts.find((x) => x.id === 'sc_coffee')!;
    const oldExpense: Expense = {
      id: 'ex_coffee',
      timestamp: Date.now(),
      date: '2026-05-01',
      shortcutId: sc.id,
      name: sc.name,
      price: sc.currentPrice,
      myShare: sc.currentPrice,
      isSplit: false,
      owedAmount: 0,
      owedSettled: false,
      category: sc.category,
      subCategory: sc.subCategory,
      spreadDays: 1,
    };
    s.expenses.push(oldExpense);

    // Update shortcut price and append history
    sc.currentPrice = 200;
    sc.priceHistory.push({ date: '2026-05-03', price: 200 });

    // Old expense snapshot must remain 160
    expect(s.expenses[0].price).toBe(160);
    expect(s.expenses[0].myShare).toBe(160);

    const analytics = computeAnalytics(s);
    expect(analytics.inflation).toHaveLength(1);
    expect(analytics.inflation[0].firstPrice).toBe(160);
    expect(analytics.inflation[0].latestPrice).toBe(200);
    expect(analytics.inflation[0].deltaAmount).toBe(40);
    expect(analytics.inflation[0].deltaPct).toBe(25);
  });
});
