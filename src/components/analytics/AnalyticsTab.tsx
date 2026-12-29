import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Coffee,
  Minus,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatDaysRu, formatRussianDate } from '../../core/dates';
import { formatMoney, formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';

function pluralRu(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.floor(count));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return `${abs} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${abs} ${few}`;
  return `${abs} ${many}`;
}

function formatFoodDaysRu(days: number): string {
  if (!Number.isFinite(days) || days <= 0) return '0 дней';
  const rounded = round2(days);
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) {
    return formatDaysRu(Math.round(rounded));
  }
  const formatted = rounded.toLocaleString('ru-RU', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return `${formatted} дня`;
}

function formatSignedPercent(pct: number): string {
  const safe = Number.isFinite(pct) ? pct : 0;
  const hasDecimal = Math.abs(safe % 1) > 0.05;
  const formatted = Math.abs(safe).toLocaleString('ru-RU', {
    minimumFractionDigits: hasDecimal ? 1 : 0,
    maximumFractionDigits: hasDecimal ? 1 : 0,
  });
  const sign = safe > 0.05 ? '+' : safe < -0.05 ? '−' : '';
  return `${sign}${formatted}%`;
}

export function AnalyticsTab() {
  const { state, analytics, triggerReplacement, addReplacement, deleteReplacement } = useBudget();
  const { currency, startDate, endDate } = state.budgetCycle;

  const [foodExpandOverride, setFoodExpandOverride] = useState<boolean | null>(null);
  const isFoodExpanded = foodExpandOverride ?? analytics.foodTotal > 0;

  // Replacement form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [fromName, setFromName] = useState('');
  const [fromPriceInput, setFromPriceInput] = useState('');
  const [toName, setToName] = useState('');
  const [toPriceInput, setToPriceInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // What-if simulator state
  const [timesPerWeek, setTimesPerWeek] = useState(5);
  const [selectedPairId, setSelectedPairId] = useState<string>('all');

  const positiveReplacements = useMemo(
    () => state.replacements.filter((r) => r.fromPrice - r.toPrice > 0),
    [state.replacements]
  );

  const effectiveSelectedId = useMemo(() => {
    if (positiveReplacements.length === 0) return '';
    if (positiveReplacements.length === 1) return positiveReplacements[0].id;
    if (selectedPairId === 'all') return 'all';
    const exists = positiveReplacements.some((r) => r.id === selectedPairId);
    return exists ? selectedPairId : 'all';
  }, [positiveReplacements, selectedPairId]);

  const savingPerIteration = useMemo(() => {
    if (positiveReplacements.length === 0) return 0;
    if (effectiveSelectedId === 'all') {
      return round2(
        positiveReplacements.reduce((acc, r) => acc + Math.max(0, r.fromPrice - r.toPrice), 0)
      );
    }
    const found = positiveReplacements.find((r) => r.id === effectiveSelectedId);
    return found ? round2(Math.max(0, found.fromPrice - found.toPrice)) : 0;
  }, [positiveReplacements, effectiveSelectedId]);

  const projectedMonthlySaving = round2(savingPerIteration * timesPerWeek * 4.33);

  const totalReplacementSaved = useMemo(
    () =>
      round2(
        state.replacements.reduce(
          (acc, r) => acc + Math.max(0, r.fromPrice - r.toPrice) * r.timesReplaced,
          0
        )
      ),
    [state.replacements]
  );

  const maxCategoryAmount = analytics.categories[0]?.amount ?? 0;
  const maxReasonAmount = analytics.reasons[0]?.amount ?? 0;

  const handleAddReplacementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedFrom = fromName.trim();
    const trimmedTo = toName.trim();
    const parsedFrom = formatNumberInput(fromPriceInput);
    const parsedTo = formatNumberInput(toPriceInput);

    if (!trimmedFrom || !trimmedTo) {
      setFormError('Укажи оба варианта: что заменяем и на что.');
      return;
    }
    if (!Number.isFinite(parsedFrom) || parsedFrom <= 0) {
      setFormError('Укажи корректную обычную цену больше 0.');
      return;
    }
    if (!Number.isFinite(parsedTo) || parsedTo < 0) {
      setFormError('Укажи корректную цену замены (0 или больше).');
      return;
    }
    if (parsedFrom <= parsedTo) {
      setFormError('Цена замены должна быть ниже обычной цены, чтобы была экономия.');
      return;
    }

    addReplacement({
      fromName: trimmedFrom,
      fromPrice: round2(parsedFrom),
      toName: trimmedTo,
      toPrice: round2(parsedTo),
    });

    setFromName('');
    setFromPriceInput('');
    setToName('');
    setToPriceInput('');
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <header className="px-0.5 pt-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#181B19] dark:text-[#F2F3F2]">
          Аналитика и замены
        </h1>
        <p className="mt-1 text-sm text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
          {formatRussianDate(startDate)} — {formatRussianDate(endDate)} · Потрачено{' '}
          <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
            {formatMoney(analytics.totalSpent, currency)}
          </span>{' '}
          ({pluralRu(analytics.expenseCount, 'покупка', 'покупки', 'покупок')})
        </p>
      </header>

      {/* Структура трат за период */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
            Структура трат за период
          </h2>
          {analytics.expenseCount > 0 && (
            <span className="text-sm font-medium text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
              {formatMoney(analytics.totalSpent, currency)}
            </span>
          )}
        </div>

        {analytics.expenseCount === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Пока нет записанных трат. Добавь первую покупку на вкладке «Сегодня», и здесь появится
            распределение по категориям.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {analytics.categories.map((cat) => {
              const barPct =
                maxCategoryAmount > 0 ? Math.max(2, (cat.amount / maxCategoryAmount) * 100) : 0;
              const isFood = cat.category === 'food';

              return (
                <div key={cat.category}>
                  {isFood ? (
                    <button
                      type="button"
                      onClick={() => setFoodExpandOverride(!isFoodExpanded)}
                      aria-expanded={isFoodExpanded}
                      className="group w-full min-h-[44px] rounded-xl py-1 text-left transition-colors hover:bg-[#F8F7F4] dark:hover:bg-[#222724]"
                    >
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-1.5 font-medium text-[#181B19] dark:text-[#F2F3F2]">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.label}</span>
                          <span className="text-xs font-normal text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                            {cat.count}
                          </span>
                          {isFoodExpanded ? (
                            <ChevronUp className="h-4 w-4 text-[#5F6562] dark:text-[#9CA39F]" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-[#5F6562] dark:text-[#9CA39F]" />
                          )}
                        </span>
                        <span className="shrink-0 font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                          {formatMoney(cat.amount, currency)}
                          <span className="ml-1.5 text-xs font-normal text-[#5F6562] dark:text-[#9CA39F]">
                            {Math.round(cat.sharePct)}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1EFE9] dark:bg-[#262C29]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${barPct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </button>
                  ) : (
                    <div className="py-1">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-1.5 font-medium text-[#181B19] dark:text-[#F2F3F2]">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span>{cat.label}</span>
                          <span className="text-xs font-normal text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                            {cat.count}
                          </span>
                        </span>
                        <span className="shrink-0 font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                          {formatMoney(cat.amount, currency)}
                          <span className="ml-1.5 text-xs font-normal text-[#5F6562] dark:text-[#9CA39F]">
                            {Math.round(cat.sharePct)}%
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1EFE9] dark:bg-[#262C29]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${barPct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  )}

                  {isFood && isFoodExpanded && (
                    <div className="mt-2 ml-3 border-t border-[#E7E4DC] pt-3 pl-3 dark:border-[#2A302D] space-y-2.5">
                      <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
                        Подкатегории питания
                      </p>
                      {analytics.foodSubCategories.map((sub) => {
                        const subBarPct =
                          analytics.foodTotal > 0 && sub.amount > 0
                            ? Math.max(2, (sub.amount / analytics.foodTotal) * 100)
                            : 0;
                        return (
                          <div key={sub.subCategory}>
                            <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                              <span className="text-[#181B19] dark:text-[#F2F3F2]">
                                {sub.label}
                                {sub.count > 0 && (
                                  <span className="ml-1.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                                    · {sub.count}
                                  </span>
                                )}
                              </span>
                              <span className="shrink-0 text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                                <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
                                  {formatMoney(sub.amount, currency)}
                                </span>{' '}
                                ({Math.round(sub.sharePct)}%)
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#F1EFE9] dark:bg-[#262C29]">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ width: `${subBarPct}%`, backgroundColor: sub.color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Почему уходят деньги (теги причин) */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
          Почему уходят деньги
        </h2>

        {analytics.reasons.length === 0 ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Отмечай причину покупки после записи траты — например, «лень готовить» или «после пар».
            Так станет видно, какие ситуации чаще всего влияют на бюджет.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {analytics.reasons.map((item) => {
              const barPct =
                maxReasonAmount > 0 ? Math.max(2, (item.amount / maxReasonAmount) * 100) : 0;
              return (
                <div key={item.reasonTag}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-[#181B19] dark:text-[#F2F3F2]">
                      {item.label}
                      <span className="ml-1.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                        {pluralRu(item.count, 'раз', 'раза', 'раз')}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                      {formatMoney(item.amount, currency)}
                      <span className="ml-1.5 text-xs font-normal text-[#5F6562] dark:text-[#9CA39F]">
                        {Math.round(item.sharePct)}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1EFE9] dark:bg-[#262C29]">
                    <div
                      className="h-full rounded-full bg-[#1E7A56] transition-all duration-300 dark:bg-[#2F9E72]"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Карточка утечек (микро-траты) */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex items-center gap-2">
          <Coffee className="h-4.5 w-4.5 text-[#5F6562] dark:text-[#9CA39F]" />
          <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
            Перекусы и кофе
          </h2>
        </div>

        {analytics.microLeaks.count === 0 ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            В этом периоде пока нет трат на перекусы, кофе и напитки. Когда они появятся, здесь
            будет спокойный расчёт их доли в днях базового питания.
          </p>
        ) : (
          <div className="mt-3 rounded-xl bg-[#E9F3EE] p-3.5 text-sm leading-relaxed text-[#181B19] dark:bg-[#183026] dark:text-[#F2F3F2]">
            <p className="tabular-nums">
              <span className="font-semibold">
                {pluralRu(analytics.microLeaks.count, 'покупка', 'покупки', 'покупок')}
              </span>{' '}
              в категории перекусы/кофе вышли в{' '}
              <span className="font-semibold">
                {formatMoney(analytics.microLeaks.totalAmount, currency)}
              </span>{' '}
              — это примерно{' '}
              <span className="font-semibold">
                {formatFoodDaysRu(analytics.microLeaks.equivalentFoodDays)}
              </span>{' '}
              твоего базового питания (по{' '}
              {formatMoney(analytics.microLeaks.baseFoodDailyCost, currency)}/день).
            </p>
          </div>
        )}
      </section>

      {/* Инфляция по ярлычкам */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
            Инфляция по ярлычкам
          </h2>
          {analytics.inflation.length > 0 && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                analytics.avgInflationPct > 0
                  ? 'border border-[#F3D8A8] bg-[#FEF6E7] text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]'
                  : 'bg-[#E9F3EE] text-[#1E7A56] dark:bg-[#183026] dark:text-[#66C79F]'
              }`}
            >
              в среднем {formatSignedPercent(analytics.avgInflationPct)}
            </span>
          )}
        </div>

        {analytics.inflation.length === 0 ? (
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Изменения цен появятся автоматически, когда ты обновишь цену любого частого ярлычка
            (например, кофе или обеда в столовой).
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
            {analytics.inflation.map((item) => {
              const isUp = item.deltaAmount > 0;
              return (
                <div
                  key={item.shortcutId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-[#181B19] dark:text-[#F2F3F2]">
                      <span aria-hidden="true">{item.emoji}</span>
                      <span className="truncate">{item.name}</span>
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                      <span>{formatMoney(item.firstPrice, currency)}</span>
                      <ArrowRight className="h-3 w-3 shrink-0" />
                      <span className="font-medium text-[#181B19] dark:text-[#F2F3F2]">
                        {formatMoney(item.latestPrice, currency)}
                      </span>
                      <span>
                        · {formatRussianDate(item.firstDate)} — {formatRussianDate(item.latestDate)}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
                      isUp
                        ? 'border border-[#F3D8A8] bg-[#FEF6E7] text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]'
                        : 'bg-[#E9F3EE] text-[#1E7A56] dark:bg-[#183026] dark:text-[#66C79F]'
                    }`}
                  >
                    {isUp ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {formatMoney(item.deltaAmount, currency, { showSign: true })} (
                    {formatSignedPercent(item.deltaPct)})
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Конструктор замен и симулятор «Что если?» */}
      <section className="rounded-2xl border border-[#E7E4DC] bg-white p-4 dark:border-[#2A302D] dark:bg-[#1A1E1C] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#181B19] dark:text-[#F2F3F2]">
              Замены привычных трат
            </h2>
            {totalReplacementSaved > 0 && (
              <p className="mt-0.5 text-xs text-[#1E7A56] dark:text-[#66C79F] tabular-nums">
                Уже сэкономлено на заменах: {formatMoney(totalReplacementSaved, currency)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F8F7F4] px-3 text-sm font-medium text-[#181B19] transition-colors hover:bg-[#EFECE5] dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить замену</span>
          </button>
        </div>

        {/* Inline add replacement form */}
        {showAddForm && (
          <form
            onSubmit={handleAddReplacementSubmit}
            className="mt-4 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D] space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Что заменяем
                </span>
                <input
                  type="text"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  placeholder="Например, Кофе с собой"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Обычная цена ({currency})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={fromPriceInput}
                  onChange={(e) => setFromPriceInput(e.target.value)}
                  placeholder="180"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Чем заменяем
                </span>
                <input
                  type="text"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  placeholder="Например, Домашний в термосе"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F]">
                  Цена замены ({currency})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={toPriceInput}
                  onChange={(e) => setToPriceInput(e.target.value)}
                  placeholder="30"
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] tabular-nums placeholder:text-[#8E9491] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                />
              </label>
            </div>

            {formError && (
              <p className="rounded-xl border border-[#F3D8A8] bg-[#FEF6E7] px-3 py-2 text-xs text-[#9A5B02] dark:border-[#523E1B] dark:bg-[#2B2212] dark:text-[#E6A948]">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 active:opacity-90 dark:bg-[#2F9E72]"
              >
                Сохранить пару
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormError(null);
                }}
                className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[#5F6562] transition-colors hover:bg-[#F8F7F4] dark:text-[#9CA39F] dark:hover:bg-[#242926]"
              >
                Отмена
              </button>
            </div>
          </form>
        )}

        {/* Replacement pairs list */}
        {state.replacements.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-[#5F6562] dark:text-[#9CA39F]">
            Добавь пару привычной траты и её более выгодной альтернативы, чтобы фиксировать экономию
            в один тап.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
            {state.replacements.map((pair) => {
              const saving = round2(Math.max(0, pair.fromPrice - pair.toPrice));
              const totalPairSaved = round2(saving * pair.timesReplaced);

              return (
                <div key={pair.id} className="py-3.5 first:pt-0 last:pb-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                        {pair.fromName}{' '}
                        <span className="font-normal text-[#5F6562] dark:text-[#9CA39F]">
                          {formatMoney(pair.fromPrice, currency)}
                        </span>
                        <ArrowRight className="mx-1.5 inline h-3.5 w-3.5 text-[#5F6562] dark:text-[#9CA39F]" />
                        {pair.toName}{' '}
                        <span className="font-normal text-[#5F6562] dark:text-[#9CA39F]">
                          {formatMoney(pair.toPrice, currency)}
                        </span>
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
                        <span className="font-medium text-[#1E7A56] dark:text-[#66C79F]">
                          +{formatMoney(saving, currency)} за замену
                        </span>
                        <span>·</span>
                        <span>
                          Сделано: {pair.timesReplaced}
                          {totalPairSaved > 0
                            ? ` (${formatMoney(totalPairSaved, currency)})`
                            : ''}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteReplacement(pair.id)}
                      aria-label={`Удалить замену ${pair.fromName}`}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#5F6562] transition-colors hover:bg-[#F8F7F4] hover:text-[#181B19] dark:text-[#9CA39F] dark:hover:bg-[#242926] dark:hover:text-[#F2F3F2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2.5">
                    <button
                      type="button"
                      onClick={() => triggerReplacement(pair.id)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E7A56] px-4 text-sm font-medium text-white transition-opacity hover:opacity-95 active:opacity-90 dark:bg-[#2F9E72] sm:w-auto"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Я заменил(а) сегодня</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Симулятор «Что если?» */}
        {positiveReplacements.length > 0 && (
          <div className="mt-4 border-t border-[#E7E4DC] pt-4 dark:border-[#2A302D]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#5F6562] dark:text-[#9CA39F]" />
              <h3 className="text-sm font-semibold text-[#181B19] dark:text-[#F2F3F2]">
                Симулятор «Что если?»
              </h3>
            </div>

            {positiveReplacements.length > 1 && (
              <label className="mt-3 block">
                <span className="mb-1 block text-xs text-[#5F6562] dark:text-[#9CA39F]">
                  Какую замену посчитать
                </span>
                <select
                  value={effectiveSelectedId}
                  onChange={(e) => setSelectedPairId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[#E7E4DC] bg-[#F8F7F4] px-3 text-base text-[#181B19] focus:border-[#1E7A56] focus:outline-none dark:border-[#2A302D] dark:bg-[#111413] dark:text-[#F2F3F2] dark:focus:border-[#66C79F]"
                >
                  <option value="all">Все пары вместе</option>
                  {positiveReplacements.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.fromName} → {r.toName} (+{formatMoney(r.fromPrice - r.toPrice, currency)})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="mt-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-[#5F6562] dark:text-[#9CA39F]">Частота в неделю</span>
                <span className="font-semibold text-[#181B19] dark:text-[#F2F3F2] tabular-nums">
                  {pluralRu(timesPerWeek, 'раз', 'раза', 'раз')}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimesPerWeek((v) => Math.max(1, v - 1))}
                  disabled={timesPerWeek <= 1}
                  aria-label="Уменьшить количество раз в неделю"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#F8F7F4] text-[#181B19] transition-colors hover:bg-[#EFECE5] disabled:opacity-40 dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={14}
                  step={1}
                  value={timesPerWeek}
                  onChange={(e) => setTimesPerWeek(Number(e.target.value))}
                  aria-label="Сколько раз в неделю заменять"
                  className="h-2 w-full cursor-pointer accent-[#1E7A56] dark:accent-[#2F9E72]"
                />
                <button
                  type="button"
                  onClick={() => setTimesPerWeek((v) => Math.min(14, v + 1))}
                  disabled={timesPerWeek >= 14}
                  aria-label="Увеличить количество раз в неделю"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#F8F7F4] text-[#181B19] transition-colors hover:bg-[#EFECE5] disabled:opacity-40 dark:bg-[#242926] dark:text-[#F2F3F2] dark:hover:bg-[#2D3330]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-[#E9F3EE] p-3.5 text-sm leading-relaxed text-[#181B19] dark:bg-[#183026] dark:text-[#F2F3F2] tabular-nums">
              Если заменять <span className="font-semibold">{pluralRu(timesPerWeek, 'раз', 'раза', 'раз')}</span> в
              неделю, за месяц сэкономишь{' '}
              <span className="font-semibold text-[#1E7A56] dark:text-[#66C79F]">
                +{formatMoney(projectedMonthlySaving, currency)}
              </span>
              .
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
