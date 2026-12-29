import { useMemo, useRef } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { formatMoney } from '../../core/format';
import { useBudget } from '../../state/BudgetContext';
import type { Shortcut } from '../../types/budget';

interface ShortcutGridProps {
  onEditShortcut: (shortcut: Shortcut) => void;
  onCreateShortcut: () => void;
}

export function ShortcutGrid({ onEditShortcut, onCreateShortcut }: ShortcutGridProps) {
  const { state, tapShortcut } = useBudget();
  const { currency } = state.budgetCycle;

  const sorted = useMemo(
    () => [...state.shortcuts].sort((a, b) => b.usageCount - a.usageCount),
    [state.shortcuts]
  );

  const longPressTimerRef = useRef<number | null>(null);
  const longPressedIdRef = useRef<string | null>(null);

  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleTouchStart = (sc: Shortcut) => {
    longPressedIdRef.current = null;
    cancelLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressedIdRef.current = sc.id;
      onEditShortcut(sc);
      longPressTimerRef.current = null;
    }, 500);
  };

  const handleTileClick = (sc: Shortcut) => {
    if (longPressedIdRef.current === sc.id) {
      longPressedIdRef.current = null;
      return;
    }
    tapShortcut(sc.id);
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-base font-semibold">Быстрые кнопки</h2>
        <span className="text-xs text-[#5F6562] dark:text-[#9CA39F]">
          тап — добавить
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {sorted.map((sc) => (
          <div
            key={sc.id}
            className="relative flex items-stretch rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => handleTileClick(sc)}
              onTouchStart={() => handleTouchStart(sc)}
              onTouchEnd={cancelLongPress}
              onTouchMove={cancelLongPress}
              onTouchCancel={cancelLongPress}
              onContextMenu={(e) => {
                e.preventDefault();
                cancelLongPress();
                onEditShortcut(sc);
              }}
              className="flex-1 min-w-0 min-h-[72px] p-3 pr-11 text-left flex flex-col justify-between hover:bg-[#F8F7F4] dark:hover:bg-[#232926] active:bg-[#E9F3EE] dark:active:bg-[#183026] transition select-none"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xl leading-none shrink-0" aria-hidden="true">
                  {sc.emoji}
                </span>
                <span className="text-sm font-medium leading-tight line-clamp-2">
                  {sc.name}
                </span>
              </div>
              <span className="mt-1.5 text-sm font-semibold text-[#1E7A56] dark:text-[#66C79F] tabular-nums">
                {formatMoney(sc.currentPrice, currency)}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEditShortcut(sc);
              }}
              aria-label={`Изменить ${sc.name}`}
              className="absolute top-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-bl-xl text-[#5F6562] dark:text-[#9CA39F] hover:text-[#181B19] dark:hover:text-[#F2F3F2] hover:bg-[#F8F7F4] dark:hover:bg-[#232926] active:scale-95 transition"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={onCreateShortcut}
          className="min-h-[72px] rounded-2xl border border-dashed border-[#D3CEC2] dark:border-[#39423D] bg-transparent hover:bg-white/70 dark:hover:bg-[#1A1E1C] p-3 flex items-center justify-center gap-1.5 text-sm font-medium text-[#5F6562] dark:text-[#9CA39F] active:scale-[0.98] transition"
        >
          <Plus className="w-4 h-4" />
          <span>Новый</span>
        </button>
      </div>
    </section>
  );
}
