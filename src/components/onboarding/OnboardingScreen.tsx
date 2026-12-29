import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import {
  CATEGORIES,
  CURRENCIES,
  SHORTCUT_EMOJIS,
  createDefaultShortcuts,
  createId,
} from '../../data/defaults';
import {
  addLocalDays,
  diffLocalDays,
  formatDaysRu,
  getLocalToday,
} from '../../core/dates';
import { formatMoney, formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import type { CategoryId, Shortcut } from '../../types/budget';

const PRESET_DAYS = [14, 30, 45] as const;

export function OnboardingScreen() {
  const { completeOnboarding, state } = useBudget();
  const today = useMemo(() => getLocalToday(), []);

  const [currency, setCurrency] = useState<string>(state.budgetCycle.currency || '₽');
  const [totalInput, setTotalInput] = useState<string>(String(state.budgetCycle.totalInitial || 15000));
  const [savingsInput, setSavingsInput] = useState<string>(String(state.budgetCycle.savingsGoal || 2000));
  const [endDate, setEndDate] = useState<string>(addLocalDays(today, 29));
  const [shortcuts, setShortcuts] = useState<Shortcut[]>(() =>
    state.shortcuts.length > 0 ? state.shortcuts : createDefaultShortcuts(today)
  );
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      (state.shortcuts.length > 0 ? state.shortcuts : createDefaultShortcuts(today)).map((s) => [
        s.id,
        String(s.currentPrice),
      ])
    )
  );

  // Quick-add custom shortcut state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmoji, setNewEmoji] = useState('🍜');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState<CategoryId>('food');
  const [error, setError] = useState<string | null>(null);

  const totalNum = formatNumberInput(totalInput);
  const savingsNum = savingsInput.trim() === '' ? 0 : formatNumberInput(savingsInput);
  const totalDays = Math.max(0, diffLocalDays(today, endDate) + 1);

  const previewDaily = useMemo(() => {
    if (!Number.isFinite(totalNum) || totalNum <= 0 || totalDays <= 0) return 0;
    const safeSavings = Number.isFinite(savingsNum) && savingsNum > 0 ? savingsNum : 0;
    return round2((totalNum - safeSavings) / totalDays);
  }, [totalNum, savingsNum, totalDays]);

  const handleShortcutPriceChange = (id: string, raw: string) => {
    setPriceDrafts((prev) => ({ ...prev, [id]: raw }));
    const parsed = formatNumberInput(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      setShortcuts((prev) =>
        prev.map((sc) =>
          sc.id === id
            ? { ...sc, currentPrice: round2(parsed), priceHistory: [{ date: today, price: round2(parsed) }] }
            : sc
        )
      );
    }
  };

  const handleRemoveShortcut = (id: string) => {
    setShortcuts((prev) => prev.filter((sc) => sc.id !== id));
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddCustomShortcut = () => {
    const cleanName = newName.trim();
    const parsedPrice = formatNumberInput(newPrice);
    if (!cleanName || !Number.isFinite(parsedPrice) || parsedPrice <= 0) return;

    const item: Shortcut = {
      id: createId('sc'),
      name: cleanName,
      emoji: newEmoji,
      currentPrice: round2(parsedPrice),
      category: newCategory,
      subCategory: newCategory === 'food' ? 'snacks_coffee' : undefined,
      usageCount: 0,
      priceHistory: [{ date: today, price: round2(parsedPrice) }],
    };

    setShortcuts((prev) => [...prev, item]);
    setPriceDrafts((prev) => ({ ...prev, [item.id]: String(item.currentPrice) }));
    setNewName('');
    setNewPrice('');
    setShowAddForm(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(totalNum) || totalNum <= 0) {
      setError('Укажи сумму больше нуля.');
      return;
    }
    if (!Number.isFinite(savingsNum) || savingsNum < 0) {
      setError('Сумма накоплений не может быть отрицательной.');
      return;
    }
    if (totalDays <= 0) {
      setError('Выбери дату не раньше сегодняшнего дня.');
      return;
    }

    setError(null);
    completeOnboarding({
      totalInitial: round2(totalNum),
      savingsGoal: round2(savingsNum),
      endDate,
      currency,
      shortcuts,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <header className="pt-2 pb-1">
        <h1 className="text-2xl font-bold tracking-tight">Быстрый старт</h1>
        <p className="mt-1 text-sm text-[#5F6562] dark:text-[#9CA39F]">
          Задай сумму и срок — приложение посчитает спокойный лимит на каждый день.
        </p>
      </header>

      <section className="rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] p-4 space-y-4">
        <div>
          <label htmlFor="onb-total" className="block text-sm font-medium mb-1.5">
            Сколько всего денег?
          </label>
          <div className="flex gap-2">
            <input
              id="onb-total"
              type="text"
              inputMode="decimal"
              value={totalInput}
              onChange={(e) => setTotalInput(e.target.value)}
              placeholder="15000"
              className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35 dark:focus:ring-[#2F9E72]/40"
            />
            <select
              aria-label="Валюта"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="min-h-[44px] w-24 rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-2.5 text-base font-medium focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="onb-savings" className="block text-sm font-medium mb-1.5">
            Сколько хочешь отложить?
          </label>
          <input
            id="onb-savings"
            type="text"
            inputMode="decimal"
            value={savingsInput}
            onChange={(e) => setSavingsInput(e.target.value)}
            placeholder="0"
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35 dark:focus:ring-[#2F9E72]/40"
          />
        </div>

        <div>
          <label htmlFor="onb-end" className="block text-sm font-medium mb-1.5">
            До какого числа
          </label>
          <input
            id="onb-end"
            type="date"
            min={today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35 dark:focus:ring-[#2F9E72]/40"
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
                  className={`flex-1 min-h-[44px] rounded-xl text-sm font-medium tabular-nums border transition active:scale-[0.98] ${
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
      </section>

      <section className="rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] p-4">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-base font-semibold">Частые траты</h2>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-[#1E7A56] dark:text-[#66C79F] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] flex items-center gap-1 transition"
          >
            <Plus className="w-4 h-4" />
            Добавить свой
          </button>
        </div>

        <p className="text-xs text-[#5F6562] dark:text-[#9CA39F] mb-3">
          Подправь привычные цены — потом их можно отмечать в одно касание.
        </p>

        {showAddForm && (
          <div className="mb-3 pb-3 border-b border-[#E7E4DC] dark:border-[#2A302D] space-y-2.5">
            <div className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SHORTCUT_EMOJIS.slice(0, 10).map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewEmoji(em)}
                  className={`min-w-[44px] min-h-[44px] shrink-0 rounded-xl text-lg flex items-center justify-center border transition ${
                    newEmoji === em
                      ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#1E7A56] dark:border-[#2F9E72]'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] border-[#E7E4DC] dark:border-[#2A302D]'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-[1fr_7rem] gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Название"
                className="min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
              />
              <input
                type="text"
                inputMode="decimal"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Цена"
                className="min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as CategoryId)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddCustomShortcut}
                className="min-h-[44px] px-4 rounded-xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-sm font-semibold active:scale-[0.98] transition"
              >
                Добавить
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-[#E7E4DC] dark:divide-[#2A302D]">
          {shortcuts.map((sc) => (
            <div key={sc.id} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
              <span className="text-xl w-8 text-center shrink-0" aria-hidden="true">
                {sc.emoji}
              </span>
              <span className="flex-1 min-w-0 text-sm font-medium truncate">{sc.name}</span>
              <div className="flex items-center gap-1 shrink-0">
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Цена для ${sc.name}`}
                  value={priceDrafts[sc.id] ?? String(sc.currentPrice)}
                  onChange={(e) => handleShortcutPriceChange(sc.id, e.target.value)}
                  className="w-20 min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-2.5 text-right text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
                />
                <span className="text-sm text-[#5F6562] dark:text-[#9CA39F] w-6 text-center">
                  {currency}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveShortcut(sc.id)}
                  aria-label={`Удалить ${sc.name}`}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5F6562] dark:text-[#9CA39F] hover:text-[#9A5B02] dark:hover:text-[#E6A948] active:scale-95 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {shortcuts.length === 0 && (
            <p className="py-3 text-sm text-[#5F6562] dark:text-[#9CA39F]">
              Ярлычки можно добавить позже на главном экране.
            </p>
          )}
        </div>
      </section>

      <section
        className={`rounded-2xl border p-4 ${
          previewDaily < 0
            ? 'bg-[#FEF6E7] dark:bg-[#2B2212] border-[#F3D8A8] dark:border-[#523E1B]'
            : 'bg-[#E9F3EE] dark:bg-[#183026] border-[#CBE3D6] dark:border-[#274D3C]'
        }`}
      >
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p
              className={`text-sm font-medium ${
                previewDaily < 0
                  ? 'text-[#9A5B02] dark:text-[#E6A948]'
                  : 'text-[#1E7A56] dark:text-[#66C79F]'
              }`}
            >
              Примерно {formatMoney(previewDaily, currency)} в день
            </p>
            <p className="text-xs text-[#5F6562] dark:text-[#9CA39F] mt-0.5 tabular-nums">
              {totalDays > 0
                ? `На ${formatDaysRu(totalDays)} без учёта обязательных платежей`
                : 'Укажи корректную дату окончания'}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <p className="text-sm text-[#9A5B02] dark:text-[#E6A948] px-1">{error}</p>
      )}

      <button
        type="submit"
        className="w-full min-h-[52px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition"
      >
        <span>Начать</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </form>
  );
}
