import {
  PiggyBank,
  PlusCircle,
  Scale,
  SlidersHorizontal,
  HandCoins,
} from 'lucide-react';
import { formatDaysRu, formatRussianDate } from '../../core/dates';
import { formatMoney } from '../../core/format';
import { useBudget } from '../../state/BudgetContext';

interface DailyLimitCardProps {
  onOpenIncome: () => void;
  onOpenCalibration: () => void;
  onOpenOwed: () => void;
  onOpenBudgetTab: () => void;
}

export function DailyLimitCard({
  onOpenIncome,
  onOpenCalibration,
  onOpenOwed,
  onOpenBudgetTab,
}: DailyLimitCardProps) {
  const { state, metrics, transferTodaySavings } = useBudget();
  const { currency, endDate } = state.budgetCycle;

  const isOverDaily = metrics.canSpendToday < -0.004;
  const progressRatio =
    metrics.dailyLimitStart > 0
      ? Math.min(100, Math.max(0, (metrics.spentAllocatedToday / metrics.dailyLimitStart) * 100))
      : metrics.spentAllocatedToday > 0
        ? 100
        : 0;

  return (
    <section className="rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[#5F6562] dark:text-[#9CA39F]">
            Можно потратить сегодня
          </p>
          <p
            className={`mt-1 text-4xl font-bold tracking-tight tabular-nums leading-none ${
              isOverDaily
                ? 'text-[#9A5B02] dark:text-[#E6A948]'
                : 'text-[#181B19] dark:text-[#F2F3F2]'
            }`}
          >
            {formatMoney(metrics.canSpendToday, currency)}
          </p>
        </div>

        <div className="text-right shrink-0">
          <span className="inline-block rounded-full bg-[#F8F7F4] dark:bg-[#232926] px-2.5 py-1 text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
            {formatDaysRu(metrics.remainingDays)}
          </span>
          <p className="mt-1 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
            до {formatRussianDate(endDate)}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4">
        <div className="h-2.5 w-full rounded-full bg-[#F0EEE8] dark:bg-[#262C29] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isOverDaily
                ? 'bg-[#C27803] dark:bg-[#E6A948]'
                : 'bg-[#1E7A56] dark:bg-[#2F9E72]'
            }`}
            style={{ width: `${progressRatio}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          <span>
            Сегодня: {formatMoney(metrics.spentAllocatedToday, currency)}
          </span>
          <span>
            План дня: {formatMoney(metrics.dailyLimitStart, currency)}
          </span>
        </div>
      </div>

      {/* Calm yesterday feedback */}
      {metrics.yesterdayDelta !== null && metrics.yesterdayImpactPerDay !== null && (
        <p className="mt-3 pt-3 border-t border-[#E7E4DC] dark:border-[#2A302D] text-xs leading-relaxed text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          {metrics.yesterdayDelta > 0.5 ? (
            <>
              Вчера получилось сэкономить{' '}
              <span className="font-medium text-[#1E7A56] dark:text-[#66C79F]">
                {formatMoney(metrics.yesterdayDelta, currency)}
              </span>{' '}
              — к каждому дню добавилось +{formatMoney(metrics.yesterdayImpactPerDay, currency)}.
            </>
          ) : metrics.yesterdayDelta < -0.5 ? (
            <>
              Вчера вышло на{' '}
              <span className="font-medium text-[#9A5B02] dark:text-[#E6A948]">
                {formatMoney(Math.abs(metrics.yesterdayDelta), currency)}
              </span>{' '}
              больше плана — лимит плавно скорректирован на{' '}
              {formatMoney(metrics.yesterdayImpactPerDay, currency)} в день.
            </>
          ) : (
            'Вчера день прошёл ровно по плану.'
          )}
        </p>
      )}

      {/* Survival mode subtle hint */}
      {state.survivalMode && (
        <p className="mt-2.5 text-xs text-[#1E7A56] dark:text-[#66C79F] tabular-nums">
          Режим «Дожить до стипендии»: ориентир на еду — до{' '}
          {formatMoney(metrics.survivalDailyFoodLimit, currency)} в день.
        </p>
      )}

      {/* Unsettled owed chip */}
      {metrics.unsettledOwed > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onOpenOwed}
            className="min-h-[44px] w-full rounded-xl bg-[#FEF6E7] dark:bg-[#2B2212] text-[#9A5B02] dark:text-[#E6A948] px-3.5 flex items-center justify-between text-sm font-medium tabular-nums active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <HandCoins className="w-4 h-4 shrink-0" />
              <span>Мне должны</span>
            </span>
            <span className="font-semibold">
              {formatMoney(metrics.unsettledOwed, currency)}
            </span>
          </button>
        </div>
      )}

      {/* Compact action row */}
      <div className="mt-3 pt-3 border-t border-[#E7E4DC] dark:border-[#2A302D] grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={onOpenIncome}
          className="min-h-[48px] rounded-xl bg-[#F8F7F4] dark:bg-[#232926] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] px-1 py-1.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#181B19] dark:text-[#F2F3F2] active:scale-95 transition"
        >
          <PlusCircle className="w-4 h-4 text-[#1E7A56] dark:text-[#66C79F]" />
          <span>Доход</span>
        </button>

        <button
          type="button"
          onClick={() => transferTodaySavings()}
          className="min-h-[48px] rounded-xl bg-[#F8F7F4] dark:bg-[#232926] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] px-1 py-1.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#181B19] dark:text-[#F2F3F2] active:scale-95 transition"
        >
          <PiggyBank className="w-4 h-4 text-[#1E7A56] dark:text-[#66C79F]" />
          <span>В копилку</span>
        </button>

        <button
          type="button"
          onClick={onOpenCalibration}
          className="min-h-[48px] rounded-xl bg-[#F8F7F4] dark:bg-[#232926] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] px-1 py-1.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#181B19] dark:text-[#F2F3F2] active:scale-95 transition"
        >
          <Scale className="w-4 h-4 text-[#5F6562] dark:text-[#9CA39F]" />
          <span>Сверить</span>
        </button>

        <button
          type="button"
          onClick={onOpenBudgetTab}
          className="min-h-[48px] rounded-xl bg-[#F8F7F4] dark:bg-[#232926] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] px-1 py-1.5 flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#181B19] dark:text-[#F2F3F2] active:scale-95 transition"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#5F6562] dark:text-[#9CA39F]" />
          <span>Бюджет</span>
        </button>
      </div>
    </section>
  );
}
