import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import {
  CATEGORIES,
  FOOD_SUBCATEGORIES,
  SHORTCUT_EMOJIS,
} from '../../data/defaults';
import { formatMoney, formatNumberInput } from '../../core/format';
import { round2 } from '../../core/math';
import { useBudget } from '../../state/BudgetContext';
import type { CategoryId, FoodSubCategoryId, Shortcut } from '../../types/budget';
import { Modal } from '../common/Modal';

interface ShortcutModalProps {
  open: boolean;
  onClose: () => void;
  shortcut: Shortcut | null;
}

type ModalTab = 'oneoff' | 'edit';

export function ShortcutModal({ open, onClose, shortcut }: ShortcutModalProps) {
  const { state, addShortcut, updateShortcut, deleteShortcut, tapShortcutOneOff } = useBudget();
  const { currency } = state.budgetCycle;

  const [tab, setTab] = useState<ModalTab>('edit');

  // Edit / Create fields
  const [emoji, setEmoji] = useState('☕');
  const [name, setName] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [subCategory, setSubCategory] = useState<FoodSubCategoryId>('snacks_coffee');

  // One-off fields
  const [oneOffPrice, setOneOffPrice] = useState('');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (shortcut) {
      setTab('oneoff');
      setEmoji(shortcut.emoji);
      setName(shortcut.name);
      setPriceInput(String(shortcut.currentPrice));
      setCategory(shortcut.category);
      setSubCategory(shortcut.subCategory ?? 'groceries');
      setOneOffPrice(String(shortcut.currentPrice));
      setMultiplier(1);
    } else {
      setTab('edit');
      setEmoji('☕');
      setName('');
      setPriceInput('');
      setCategory('food');
      setSubCategory('snacks_coffee');
      setOneOffPrice('');
      setMultiplier(1);
    }
  }, [open, shortcut]);

  const parsedOneOff = formatNumberInput(oneOffPrice);
  const oneOffTotal =
    Number.isFinite(parsedOneOff) && parsedOneOff > 0
      ? round2(parsedOneOff * multiplier)
      : 0;

  const handleOneOffSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!shortcut) return;
    if (!Number.isFinite(parsedOneOff) || parsedOneOff <= 0) {
      setError('Укажи цену больше нуля.');
      return;
    }
    tapShortcutOneOff(shortcut.id, round2(parsedOneOff), multiplier);
    onClose();
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const parsedPrice = formatNumberInput(priceInput);
    if (!cleanName) {
      setError('Введи название ярлычка.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Укажи цену больше нуля.');
      return;
    }

    const cleanSub = category === 'food' ? subCategory : undefined;

    if (shortcut) {
      updateShortcut(shortcut.id, {
        emoji,
        name: cleanName,
        currentPrice: round2(parsedPrice),
        category,
        subCategory: cleanSub,
      });
    } else {
      addShortcut({
        emoji,
        name: cleanName,
        currentPrice: round2(parsedPrice),
        category,
        subCategory: cleanSub,
      });
    }

    onClose();
  };

  const handleDelete = () => {
    if (!shortcut) return;
    deleteShortcut(shortcut.id);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={shortcut ? `${shortcut.emoji} ${shortcut.name}` : 'Новый ярлычок'}
    >
      {shortcut && (
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F8F7F4] dark:bg-[#111413] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('oneoff');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-medium transition ${
              tab === 'oneoff'
                ? 'bg-white dark:bg-[#1A1E1C] text-[#181B19] dark:text-[#F2F3F2] shadow-sm'
                : 'text-[#5F6562] dark:text-[#9CA39F]'
            }`}
          >
            Разовая покупка
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('edit');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg text-sm font-medium transition ${
              tab === 'edit'
                ? 'bg-white dark:bg-[#1A1E1C] text-[#181B19] dark:text-[#F2F3F2] shadow-sm'
                : 'text-[#5F6562] dark:text-[#9CA39F]'
            }`}
          >
            Настроить кнопку
          </button>
        </div>
      )}

      {shortcut && tab === 'oneoff' ? (
        <form onSubmit={handleOneOffSubmit} className="space-y-4">
          <p className="text-sm text-[#5F6562] dark:text-[#9CA39F]">
            Запишет разовую трату. Цена самой кнопки ({formatMoney(shortcut.currentPrice, currency)}) не изменится.
          </p>

          <div>
            <label htmlFor="sc-oneoff-price" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
              Цена за штуку, {currency}
            </label>
            <input
              id="sc-oneoff-price"
              type="text"
              inputMode="decimal"
              value={oneOffPrice}
              onChange={(e) => setOneOffPrice(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3.5 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
              Количество
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((mult) => {
                const active = multiplier === mult;
                return (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => setMultiplier(mult)}
                    className={`min-h-[44px] rounded-xl text-base font-semibold tabular-nums border transition active:scale-[0.98] ${
                      active
                        ? 'bg-[#E9F3EE] dark:bg-[#183026] text-[#1E7A56] dark:text-[#66C79F] border-[#1E7A56]/40 dark:border-[#2F9E72]/50'
                        : 'bg-[#F8F7F4] dark:bg-[#111413] text-[#181B19] dark:text-[#F2F3F2] border-[#E7E4DC] dark:border-[#2A302D]'
                    }`}
                  >
                    ×{mult}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold tabular-nums active:scale-[0.99] transition"
          >
            Записать {oneOffTotal > 0 ? `−${formatMoney(oneOffTotal, currency)}` : ''}
          </button>
        </form>
      ) : (
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
              Иконка
            </label>
            <div className="grid grid-cols-8 gap-1">
              {SHORTCUT_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmoji(em)}
                  className={`min-h-[44px] rounded-xl text-lg flex items-center justify-center border transition ${
                    emoji === em
                      ? 'bg-[#E9F3EE] dark:bg-[#183026] border-[#1E7A56] dark:border-[#2F9E72]'
                      : 'bg-[#F8F7F4] dark:bg-[#111413] border-transparent'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_7.5rem] gap-2.5">
            <div>
              <label htmlFor="sc-name" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
                Название
              </label>
              <input
                id="sc-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например, Кофе"
                className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
              />
            </div>
            <div>
              <label htmlFor="sc-price" className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1">
                Цена, {currency}
              </label>
              <input
                id="sc-price"
                type="text"
                inputMode="decimal"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="150"
                className="w-full min-h-[44px] rounded-xl border border-[#E7E4DC] dark:border-[#2A302D] bg-[#F8F7F4] dark:bg-[#111413] px-3 text-base font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1E7A56]/35"
              />
            </div>
          </div>

          {shortcut && (
            <p className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
              Новая цена попадёт в историю инфляции, а прошлые траты останутся без изменений.
            </p>
          )}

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
                    className={`min-h-[44px] rounded-xl px-2 text-sm font-medium border transition ${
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

          {category === 'food' && (
            <div>
              <label className="block text-xs font-medium text-[#5F6562] dark:text-[#9CA39F] mb-1.5">
                Подкатегория еды
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {FOOD_SUBCATEGORIES.map((sub) => {
                  const active = subCategory === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSubCategory(sub.id)}
                      className={`min-h-[44px] rounded-xl px-2.5 text-xs font-medium border transition ${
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

          {error && (
            <p className="text-sm text-[#9A5B02] dark:text-[#E6A948]">{error}</p>
          )}

          <div className="flex gap-2 pt-1">
            {shortcut && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Удалить ярлычок"
                className="min-w-[48px] min-h-[48px] rounded-2xl border border-[#F3D8A8] dark:border-[#523E1B] bg-[#FEF6E7] dark:bg-[#2B2212] text-[#9A5B02] dark:text-[#E6A948] flex items-center justify-center active:scale-95 transition shrink-0"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-2xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white text-base font-semibold active:scale-[0.99] transition"
            >
              {shortcut ? 'Сохранить' : 'Создать'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
