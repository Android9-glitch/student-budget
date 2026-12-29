import { useMemo } from 'react';
import { CalendarRange, Users } from 'lucide-react';
import {
  CATEGORY_MAP,
  FOOD_SUBCATEGORY_MAP,
  REASON_TAG_MAP,
} from '../../data/defaults';
import { diffLocalDays, formatRussianDate } from '../../core/dates';
import { formatMoney, formatTimeRu } from '../../core/format';
import { effectiveSpreadDays, getExpenseSliceOnDay } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import type { Expense } from '../../types/budget';
import { CategoryIcon } from '../common/CategoryIcon';

interface TodayExpenseFeedProps {
  onSelectExpense: (expense: Expense) => void;
}

export function TodayExpenseFeed({ onSelectExpense }: TodayExpenseFeedProps) {
  const { state, metrics, todayExpenses } = useBudget();
  const { currency, endDate } = state.budgetCycle;
  const today = metrics.today;

  const activePriorSpreadExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => e.date < today && e.spreadDays > 1)
        .map((e) => ({
          expense: e,
          slice: getExpenseSliceOnDay(e, today, endDate),
          effDays: effectiveSpreadDays(e, endDate),
          dayIndex: diffLocalDays(e.date, today) + 1,
        }))
        .filter((x) => x.slice > 0.004),
    [state.expenses, today, endDate]
  );

  const getCategoryLabel = (exp: Expense): string => {
    if (exp.category === 'food' && exp.subCategory) {
      return FOOD_SUBCATEGORY_MAP[exp.subCategory].shortLabel;
    }
    return CATEGORY_MAP[exp.category].shortLabel;
  };

  return (
    <section className="rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] p-4">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 className="text-base font-semibold">Траты сегодня</h2>
        <span className="text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          {todayExpenses.length > 0
            ? `${formatMoney(todayExpenses.reduce((s, e) => s + e.myShare, 0), currency)}`
            : 'пока пусто'}
        </span>
      </div>

      {activePriorSpreadExpenses.length > 0 && (
        <div className="mb-3 pb-3 border-b border-[#E7E4DC] dark:border-[#2A302D] space-y-1.5">
          <p className="text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] flex items-center gap-1.5">
            <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Размазанные покупки прошлых дней (часть на сегодня)</span>
          </p>
          {activePriorSpreadExpenses.map(({ expense, slice, effDays, dayIndex }) => (
            <button
              key={expense.id}
              type="button"
              onClick={() => onSelectExpense(expense)}
              className="w-full min-h-[44px] rounded-xl bg-[#F8F7F4] dark:bg-[#232926] px-3 py-2 flex items-center justify-between gap-2 text-left active:scale-[0.99] transition"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{expense.name}</p>
                <p className="text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                  от {formatRussianDate(expense.date)} · день {dayIndex} из {effDays}
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-[#5F6562] dark:text-[#9CA39F] shrink-0">
                {formatMoney(slice, currency)}
              </span>
            </button>
          ))}
        </div>
      )}

      {todayExpenses.length === 0 ? (
        <p className="py-4 text-sm text-center text-[#5F6562] dark:text-[#9CA39F]">
          Нажми на быструю кнопку или впиши покупку выше.
        </p>
      ) : (
        <div className="divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
          {todayExpenses.map((exp) => {
            const effDays = effectiveSpreadDays(exp, endDate);
            const slice = exp.spreadDays > 1 ? exp.myShare / effDays : null;
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => onSelectExpense(exp)}
                className="w-full min-h-[56px] py-2.5 flex items-center gap-3 text-left hover:bg-[#F8F7F4]/70 dark:hover:bg-[#232926]/60 -mx-1 px-1 rounded-xl active:scale-[0.99] transition"
              >
                <span className="w-9 h-9 rounded-xl bg-[#F8F7F4] dark:bg-[#232926] text-[#1E7A56] dark:text-[#66C79F] flex items-center justify-center shrink-0">
                  <CategoryIcon category={exp.category} className="w-4 h-4" />
                </span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-medium truncate">{exp.name}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5F6562] dark:text-[#9CA39F]">
                    <span>{getCategoryLabel(exp)}</span>
                    <span className="tabular-nums">{formatTimeRu(exp.timestamp)}</span>
                    {exp.reasonTag && (
                      <span className="inline-flex items-center rounded-full bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] px-2 py-0.5 text-[11px] font-medium">
                        {REASON_TAG_MAP[exp.reasonTag].label}
                      </span>
                    )}
                    {exp.isSplit && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF6E7] dark:bg-[#2B2212] text-[#9A5B02] dark:text-[#E6A948] px-2 py-0.5 text-[11px] font-medium tabular-nums">
                        <Users className="w-3 h-3" />
                        {exp.owedSettled
                          ? 'чек разделён'
                          : `должны ${formatMoney(exp.owedAmount, currency)}`}
                      </span>
                    )}
                    {slice !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F7F4] dark:bg-[#232926] text-[#5F6562] dark:text-[#9CA39F] px-2 py-0.5 text-[11px] font-medium tabular-nums">
                        <CalendarRange className="w-3 h-3" />
                        на {effDays} дн. ({formatMoney(slice, currency)}/д)
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-semibold tabular-nums">
                    −{formatMoney(exp.myShare, currency)}
                  </span>
                  {exp.isSplit && exp.price !== exp.myShare && (
                    <p className="text-[11px] text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                      чек {formatMoney(exp.price, currency)}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
