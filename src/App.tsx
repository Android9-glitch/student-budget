import { useEffect, useState } from 'react';
import { BudgetProvider, useBudget } from './state/BudgetContext';
import { AppShell } from './components/layout/AppShell';
import { BottomNav } from './components/layout/BottomNav';
import { Toast } from './components/common/Toast';
import { OnboardingScreen } from './components/onboarding/OnboardingScreen';
import { TodayTab } from './components/today/TodayTab';
import { AnalyticsTab } from './components/analytics/AnalyticsTab';
import { BudgetTab } from './components/budget/BudgetTab';
import {
  getTelegramColorScheme,
  initTelegramWebApp,
  syncTelegramChromeColors,
} from './core/telegram';
import type { TabId } from './types/budget';

function ThemeAndTelegramSync() {
  const { state } = useBudget();

  useEffect(() => {
    initTelegramWebApp();
  }, []);

  useEffect(() => {
    const apply = () => {
      const tgScheme = getTelegramColorScheme();
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        state.theme === 'dark' ||
        (state.theme === 'system' && (tgScheme ? tgScheme === 'dark' : prefersDark));

      document.documentElement.classList.toggle('dark', shouldBeDark);
      syncTelegramChromeColors(shouldBeDark);
    };

    apply();

    if (state.theme === 'system' && typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
    return undefined;
  }, [state.theme]);

  return null;
}

function AppContent() {
  const { state } = useBudget();
  const [activeTab, setActiveTab] = useState<TabId>('today');

  if (!state.onboardingCompleted) {
    return (
      <>
        <ThemeAndTelegramSync />
        <OnboardingScreen />
        <Toast />
      </>
    );
  }

  return (
    <>
      <ThemeAndTelegramSync />
      <AppShell>
        {activeTab === 'today' && (
          <TodayTab onOpenBudgetTab={() => setActiveTab('budget')} />
        )}
        {activeTab === 'analytics' && <AnalyticsTab />}
        {activeTab === 'budget' && <BudgetTab />}
      </AppShell>
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
      <Toast />
    </>
  );
}

export function App() {
  return (
    <BudgetProvider>
      <AppContent />
    </BudgetProvider>
  );
}

export default App;
