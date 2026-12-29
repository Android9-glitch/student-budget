import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CATEGORIES,
  FOOD_SUBCATEGORIES,
  REASON_TAGS,
} from '../../data/defaults';
import { formatMoney, formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import type {
  CategoryId,
  Expense,
  FoodSubCategoryId,
  ReasonTagId,
} from '../../types/budget';
import { Modal } from '../common/Modal';

interface ManualExpenseModalProps {
  open: boolean;
  onClose: () => void;
  editingExpense: Expense | null;
}

const SPREAD_PRESETS = [1, 3, 5, 7] as const;

export function ManualExpenseModal({
  open,
  onClose,
  editingExpense,
}: ManualExpenseModalProps) {
  const { state, addExpense, updateExpense, deleteExpense } = useBudget();
  const { currency } = state.budgetCycle;

  const [name, setName] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [subCategory, setSubCategory] = useState<FoodSubCategoryId>('groceries');
  const [reasonTag, setReasonTag] = useState<ReasonTagId | undefined>(undefined);
  const [isSplit, setIsSplit] = useState(false);
  const [myShareInput, setMyShareInput] = useState('');
  const [spreadInput, setSpreadInput] = useState('1');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingExpense) {
      setName(editingExpense.name);
      setPriceInput(String(editingExpense.price));
      setCategory(editingExpense.category);
      setSubCategory(editingExpense.subCategory ?? 'groceries');
      setReasonTag(editingExpense.reasonTag);
      setIsSplit(editingExpense.isSplit);
      setMyShareInput(editingExpense.isSplit ? String(editingExpense.myShare) : '');
      setSpreadInput(String(editingExpense.spreadDays || 1));
    } else {
      setName('');
      setPriceInput('');
      setCategory('food');
      setSubCategory('groceries');
      setReasonTag(undefined);
      setIsSplit(false);
      setMyShareInput('');
      setSpreadInput('1');
    }
  }, [open, editingExpense]);

  const priceNum = formatNumberInput(priceInput);
  const rawShareNum =
    myShareInput.trim() === '' ? (Number.isFinite(priceNum) ? round2(priceNum / 2) : 0) : formatNumberInput(myShareInput);
  const safePrice = Number.isFinite(priceNum) && priceNum > 0 ? priceNum : 0;
  const safeShare =
    isSplit && Number.isFinite(rawShareNum)
      ? round2(Math.min(safePrice, Math.max(0, rawShareNum)))
      : safePrice;
  const owedPreview = isSplit ? round2(Math.max(0, safePrice - safeShare)) : 0;

  const spreadNum = Math.max(1, Math.floor(Number(spreadInput) || 1));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Укажи сумму больше нуля.');
      return;
    }
    if (isSplit && (!Number.isFinite(rawShareNum) || rawShareNum < 0 || rawShareNum > priceNum)) {
      setError('Твоя доля должна быть от 0 до суммы чека.');
      return;
    }

    const cleanName = name.trim() || 'Покупка';
    const cleanSub = category === 'food' ? subCategory : undefined;

    if (editingExpense) {
      updateExpense(editingExpense.id, {
        name: cleanName,
        price: round2(priceNum),
        isSplit,
        myShare: safeShare,
        category,
        subCategory: cleanSub,
        reasonTag,
        spreadDays: spreadNum,
      });
    } else {
      addExpense(
        {
          name: cleanName,
          price: round2(priceNum),
          isSplit,
          myShare: isSplit ? safeShare : undefined,
          category,
          subCategory: cleanSub,
          reasonTag,
          spreadDays: spreadNum,
        },
        { showUndo: true }
      );
    }

    onClose();
  };

  const handleDelete = () => {
    if (!editingExpense) return;
    deleteExpense(editingExpense.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingExpense ? 'Изменить трату' : 'Новая трата'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-[1fr_7.5rem] gap-2.5">
          <div>
            <label htmlFor="exp-name" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
              Название
            </label>
            <input
              id="exp-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, продукты"
              className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
            />
          </div>
          <div>
            <label htmlFor="exp-price" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
              Сумма, {currency}
            </label>
            <input
              id="exp-price"
              type="text"
              inputMode="decimal"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="0"
              className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
            />
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
            Категория
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[44px] rounded-xl px-2 text-sm font-medium border transition active:scale-[0.98] ${
                    active
                      ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#181B19] dark:text-[#F2F3F2] border-[#E7E4DC] dark:border-[#2A302D]'
                  }`}
                >
                  {cat.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Food subcategories */}
        {category === 'food' && (
          <div>
            <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
              Уточнение по еде
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {FOOD_SUBCATEGORIES.map((sub) => {
                const active = subCategory === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubCategory(sub.id)}
                    className={`min-h-[44px] rounded-xl px-2.5 text-xs font-medium border transition active:scale-[0.98] ${
                      active
                        ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                        : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#5F6562] dark:text-[#9CA39F] border-[#E7E4DC] dark:border-[#2A302D]'
                    }`}
                  >
                    {sub.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Reason tags */}
        <div>
          <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
            Причина (необязательно)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REASON_TAGS.map((tag) => {
              const active = reasonTag === tag.id;
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setReasonTag(active ? undefined : tag.id)}
                  className={`min-h-[44px] rounded-full px-3 text-xs font-medium border transition active:scale-[0.98] ${
                    active
                      ? 'bg-[#1E7A56] dark:bg-[#2F9E72] text-white border-transparent'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#5F6562] dark:text-[#9CA39F] border-[#E7E4DC] dark:border-[#2A302D]'
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Split check */}
        <div className="pt-2 border-t border-[#E7E4DC] dark:border-[#2A302D] space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setIsSplit((prev) => {
                const next = !prev;
                if (next && myShareInput.trim() === '' && safePrice > 0) {
                  setMyShareInput(String(round2(safePrice / 2)));
                }
                return next;
              });
            }}
            aria-pressed={isSplit}
            className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left"
          >
            <div>
              <p className="text-sm font-medium">Разделить чек / мне должны</p>
              <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
                В бюджет попадёт только твоя доля
              </p>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                isSplit
                  ? 'bg-[#1E7A56] dark:bg-[#2F9E72] justify-end'
                  : 'bg-[#D6D2C7] dark:bg-[#353C38] justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
            </span>
          </button>

          {isSplit && (
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="exp-share" className="block text-xs text-[#5F6562] dark:text-[#9CA39F] mb-1">
                  Моя доля, {currency}
                </label>
                <input
                  id="exp-share"
                  type="text"
                  inputMode="decimal"
                  value={myShareInput}
                  onChange={(e) => setMyShareInput(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
                />
              </div>
              <div className="flex flex-col justify-end pb-1">
                <span className="text-xs text-[#5F6562] dark:text-[#9CA39F]">Мне должны</span>
                <span className="text-base font-semibold text-[#9A5B02] dark:text-[#E6A948] tabular-nums">
                  {formatMoney(owedPreview, currency)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Spread days */}
        <div className="pt-2 border-t border-[#E7E4DC] dark:border-[#2A302D]">
          <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
            Размазать на N дней
          </label>
          <div className="flex items-center gap-1.5">
            {SPREAD_PRESETS.map((days) => {
              const active = spreadNum === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setSpreadInput(String(days))}
                  className={`min-w-[44px] min-h-[44px] px-2 rounded-xl text-sm font-medium tabular-nums border transition ${
                    active
                      ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#5F6562] dark:text-[#9CA39F] border-[#E7E4DC] dark:border-[#2A302D]'
                  }`}
                >
                  {days}
                </button>
              );
            })}
            <input
              type="number"
              min={1}
              max={60}
              inputMode="numeric"
              aria-label="Своё число дней"
              value={spreadInput}
              onChange={(e) => setSpreadInput(e.target.value)}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base text-center font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
            />
          </div>
          {spreadNum > 1 && safeShare > 0 && (
            <p className="mt-1.5 text-xs text-[#5F6562] dark:text-[#9CA39F] tabular-nums">
              По {formatMoney(round2(safeShare / spreadNum), currency)} в день на {spreadNum} дн.
            </p>
          )}
        </div>

        {error && (
          <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
        )}

        <div className="flex gap-2 pt-1">
          {editingExpense && (
            <button
              type="button"
              onClick={handleDelete}
              aria-label="Удалить трату"
              className="min-w-[48px] min-h-[48px] rounded-2xl border border-[#F3D8A8] dark:border-[#523E1B] bg-[#FEF6E7] dark:bg-[#2B2212] text-[#9A5B02] dark:text-[#E6A948] flex items-center justify-center active:scale-95 transition shrink-0"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
          >
            {editingExpense ? 'Сохранить' : 'Добавить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
