import { BarChart3, CalendarDays, Wallet } from 'lucide-react';
import type { TabId } from '../../types/budget';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; Icon: typeof CalendarDays }> = [
  { id: 'today', label: 'Сегодня', Icon: CalendarDays },
  { id: 'analytics', label: 'Аналитика', Icon: BarChart3 },
  { id: 'budget', label: 'Бюджет', Icon: Wallet },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-[#1A1E1C]/95 backdrop-blur-md border-t border-[#E7E4DC] dark:border-[#2A302D] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-3">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[56px] flex flex-col items-center justify-center gap-0.5 px-2 transition active:scale-95 ${
                isActive
                  ? 'text-[#1E7A56] dark:text-[#66C79F]'
                  : 'text-[#5F6562] dark:text-[#9CA39F] hover:text-[#181B19] dark:hover:text-[#F2F3F2]'
              }`}
            >
              <span
                className={`flex items-center justify-center w-10 h-7 rounded-full transition-colors ${
                  isActive ? 'bg-[#E9F3EE] dark:bg-[#183026]' : ''
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.85} />
              </span>
              <span className={`text-[11px] leading-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
