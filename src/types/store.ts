import type {
  AnalyticsSummary,
  AppState,
  BudgetCycle,
  CategoryId,
  DailyMetrics,
  Expense,
  FoodSubCategoryId,
  IncomeDestination,
  ReasonTagId,
  ReplacementPair,
  Shortcut,
  SurvivalChecklistItem,
  ThemeMode,
} from './budget';

export interface ToastState {
  id: string;
  message: string;
  variant: 'neutral' | 'success' | 'warning' | 'error';
  undoExpenseId?: string;
  reasonExpenseId?: string;
  selectedReason?: ReasonTagId;
}

export interface NewExpenseInput {
  name: string;
  price: number;
  myShare?: number;
  isSplit?: boolean;
  category: CategoryId;
  subCategory?: FoodSubCategoryId;
  reasonTag?: ReasonTagId;
  spreadDays?: number;
  shortcutId?: string | null;
  date?: string;
}

export interface OnboardingPayload {
  totalInitial: number;
  savingsGoal: number;
  endDate: string;
  currency: string;
  shortcuts: Shortcut[];
}

export interface BudgetStoreContextValue {
  state: AppState;
  metrics: DailyMetrics;
  analytics: AnalyticsSummary;
  todayExpenses: Expense[];
  unsettledExpenses: Expense[];
  storageWarning: string | null;
  toast: ToastState | null;
  dismissToast: () => void;
  showToast: (
    message: string,
    variant?: ToastState['variant'],
    extra?: Pick<ToastState, 'undoExpenseId' | 'reasonExpenseId' | 'selectedReason'>
  ) => void;

  // Theme & onboarding
  setTheme: (theme: ThemeMode) => void;
  completeOnboarding: (payload: OnboardingPayload) => void;

  // Expenses
  addExpense: (input: NewExpenseInput, options?: { silent?: boolean; showUndo?: boolean }) => Expense;
  addExpensesBatch: (inputs: NewExpenseInput[]) => Expense[];
  updateExpense: (id: string, patch: Partial<Omit<Expense, 'id'>>) => void;
  deleteExpense: (id: string, options?: { silent?: boolean }) => void;
  attachReasonToExpense: (id: string, reasonTag: ReasonTagId | undefined) => void;
  settleOwedExpense: (id: string) => void;
  settleAllOwed: () => void;

  // Shortcuts
  tapShortcut: (id: string) => void;
  tapShortcutOneOff: (id: string, price: number, multiplier: number) => void;
  addShortcut: (input: Omit<Shortcut, 'id' | 'usageCount' | 'priceHistory'>) => void;
  updateShortcut: (
    id: string,
    patch: Partial<Pick<Shortcut, 'name' | 'emoji' | 'currentPrice' | 'category' | 'subCategory'>>
  ) => void;
  deleteShortcut: (id: string) => void;

  // Incomes, savings, calibration
  addIncome: (amount: number, note: string, destination: IncomeDestination) => void;
  transferTodaySavings: (amount?: number) => void;
  calibrateCardBalance: (actualBalance: number) => void;
  reduceSavingsGoalByDeficit: () => void;

  // Cycle & fixed expenses
  updateCycle: (patch: Partial<Pick<BudgetCycle, 'totalInitial' | 'savingsGoal' | 'startDate' | 'endDate' | 'currency'>>) => void;
  addFixedExpense: (name: string, amount: number, dueDate?: string) => void;
  toggleFixedExpense: (id: string) => void;
  deleteFixedExpense: (id: string) => void;
  archiveAndStartNewCycle: (next: { totalInitial: number; savingsGoal: number; endDate: string }) => void;

  // Replacements
  addReplacement: (input: Omit<ReplacementPair, 'id' | 'timesReplaced'>) => void;
  triggerReplacement: (id: string) => void;
  deleteReplacement: (id: string) => void;

  // Survival mode & checklist
  toggleSurvivalMode: (enabled?: boolean) => void;
  addChecklistItem: (name: string, plannedPrice: number) => void;
  updateChecklistItem: (id: string, patch: Partial<Omit<SurvivalChecklistItem, 'id'>>) => void;
  completeChecklistItemToExpense: (id: string, actualPrice: number) => void;
  deleteChecklistItem: (id: string) => void;

  // Data management
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: true } | { ok: false; error: string };
  resetAllData: () => void;
}
