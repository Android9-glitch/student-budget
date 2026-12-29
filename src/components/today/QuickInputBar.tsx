import { useState, type FormEvent } from 'react';
import { ArrowUp, Plus } from 'lucide-react';
import { parseQuickInput } from '../../core/parser';
import { useBudget } from '../../state/BudgetContext';

interface QuickInputBarProps {
  onOpenManual: () => void;
}

export function QuickInputBar({ onOpenManual }: QuickInputBarProps) {
  const { state, addExpensesBatch } = useBudget();
  const [text, setText] = useState('');
  const [unparsed, setUnparsed] = useState<string[]>([]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const result = parseQuickInput(trimmed, state.shortcuts);

    if (result.items.length > 0) {
      addExpensesBatch(
        result.items.map((item) => ({
          name: item.name,
          price: item.price,
          category: item.category,
          subCategory: item.subCategory,
          shortcutId: item.shortcutId,
        }))
      );
    }

    if (result.unparsed.length > 0) {
      setUnparsed(result.unparsed);
      setText(result.unparsed.join(', '));
    } else {
      setUnparsed([]);
      setText('');
    }
  };

  return (
    <section>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="flex-1 min-w-0 flex items-center rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] focus-within:ring-2 focus-within:ring-[#1E7A56]/30 dark:focus-within:ring-[#2F9E72]/35 pl-3.5 pr-1">
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (unparsed.length > 0) setUnparsed([]);
            }}
            placeholder="хлеб 40, молоко 90, кофе 150"
            aria-label="Быстрый ввод трат"
            enterKeyHint="send"
            className="flex-1 min-w-0 min-h-[48px] bg-transparent text-base text-[#181B19] dark:text-[#F2F3F2] placeholder:text-[#5F6562]/70 dark:placeholder:text-[#9CA39F]/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Добавить траты"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#1E7A56] dark:bg-[#2F9E72] text-white disabled:opacity-35 active:scale-95 transition shrink-0"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenManual}
          aria-label="Добавить трату вручную"
          title="Вручную с деталями"
          className="min-w-[50px] min-h-[50px] flex items-center justify-center rounded-2xl bg-white dark:bg-[#1A1E1C] border border-[#E7E4DC] dark:border-[#2A302D] text-[#181B19] dark:text-[#F2F3F2] hover:bg-[#E9F3EE] dark:hover:bg-[#183026] active:scale-95 transition shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </form>

      {unparsed.length > 0 && (
        <p className="mt-2 px-1 text-xs text-[#9A5B02] dark:text-[#E6A948]">
          Не удалось распознать: {unparsed.map((u) => `«${u}»`).join(', ')}. Попробуй формат «название сумма».
        </p>
      )}
    </section>
  );
}
