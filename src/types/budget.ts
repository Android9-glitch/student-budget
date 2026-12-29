export type CategoryId =
  | 'food'
  | 'transport'
  | 'dorm_home'
  | 'study'
  | 'leisure'
  | 'other';

export type FoodSubCategoryId =
  | 'groceries'
  | 'canteen'
  | 'cafe_delivery'
  | 'snacks_coffee';

export type ReasonTagId =
  | 'lazy_to_cook'
  | 'after_classes'
  | 'stress_study'
  | 'social'
  | 'forgot_lunch';

export type ThemeMode = 'light' | 'dark' | 'system';

export type IncomeDestination = 'daily' | 'savings';

export type TabId = 'today' | 'analytics' | 'budget';

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  isPaid: boolean;
  paidAt?: string;
  dueDate?: string;
}

export interface BudgetCycle {
  id: string;
  totalInitial: number;
  savingsGoal: number;
  startDate: string; // YYYY-MM-DD local
  endDate: string; // YYYY-MM-DD local
  currency: string;
  fixedExpenses: FixedExpense[];
}

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD local
  price: number;
}

export interface Shortcut {
  id: string;
  name: string;
  emoji: string;
  currentPrice: number;
  category: CategoryId;
  subCategory?: FoodSubCategoryId;
  usageCount: number;
  priceHistory: PriceHistoryPoint[];
}

export interface Expense {
  id: string;
  timestamp: number;
  date: string; // YYYY-MM-DD local
  shortcutId: string | null;
  name: string;
  price: number; // full receipt price snapshot
  myShare: number; // user's personal share snapshot
  isSplit: boolean;
  owedAmount: number; // price - myShare when isSplit
  owedSettled: boolean;
  owedSettledAt?: number;
  category: CategoryId;
  subCategory?: FoodSubCategoryId;
  reasonTag?: ReasonTagId;
  spreadDays: number; // integer >= 1
}

export interface Income {
  id: string;
  timestamp: number;
  date: string; // YYYY-MM-DD local
  amount: number;
  note: string;
  destination: IncomeDestination;
}

export interface SavingsTransfer {
  id: string;
  timestamp: number;
  date: string; // YYYY-MM-DD local
  amount: number;
}

export interface ReplacementPair {
  id: string;
  fromName: string;
  fromShortcutId?: string;
  fromPrice: number;
  toName: string;
  toPrice: number;
  timesReplaced: number;
}

export interface SurvivalChecklistItem {
  id: string;
  name: string;
  plannedPrice: number;
  actualPrice?: number;
  isBought: boolean;
}

export interface PastCycleSummary {
  id: string;
  startDate: string;
  endDate: string;
  currency: string;
  totalSpent: number;
  totalSaved: number;
  topCategory: CategoryId;
  avgInflationPct: number;
  archivedAt: number;
}

export interface AppState {
  schemaVersion: 1;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  survivalMode: boolean;
  budgetCycle: BudgetCycle;
  shortcuts: Shortcut[];
  expenses: Expense[];
  incomes: Income[];
  savingsTransfers: SavingsTransfer[];
  replacements: ReplacementPair[];
  survivalChecklist: SurvivalChecklistItem[];
  pastCycles: PastCycleSummary[];
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  color: string;
}

export interface FoodSubCategoryMeta {
  id: FoodSubCategoryId;
  label: string;
  shortLabel: string;
  color: string;
}

export interface ReasonTagMeta {
  id: ReasonTagId;
  label: string;
}

export interface DailyMetrics {
  today: string;
  remainingDays: number;
  totalCycleDays: number;
  elapsedDays: number;
  isCycleEnded: boolean;
  totalInitial: number;
  totalIncomes: number;
  dailyIncomes: number;
  savingsFromIncomes: number;
  savingsFromTransfersBeforeToday: number;
  savingsFromTransfersToday: number;
  savingsFromTransfersTotal: number;
  effectiveSavingsGoal: number;
  paidFixed: number;
  unpaidFixed: number;
  totalFixed: number;
  unsettledOwed: number;
  totalPersonalSpent: number;
  accruedBeforeToday: number;
  spentAllocatedToday: number;
  freeStartOfDay: number;
  dailyLimitStart: number;
  canSpendToday: number;
  deficitAmount: number;
  expectedWalletCash: number;
  yesterdayDelta: number | null;
  yesterdayImpactPerDay: number | null;
  survivalDailyFoodLimit: number;
  replacementSavingsTotal: number;
  totalSavedForProgress: number;
}

export interface CategoryBreakdownItem {
  category: CategoryId;
  label: string;
  color: string;
  amount: number;
  count: number;
  sharePct: number;
}

export interface FoodSubBreakdownItem {
  subCategory: FoodSubCategoryId;
  label: string;
  color: string;
  amount: number;
  count: number;
  sharePct: number;
}

export interface ReasonBreakdownItem {
  reasonTag: ReasonTagId;
  label: string;
  amount: number;
  count: number;
  sharePct: number;
}

export interface InflationItem {
  shortcutId: string;
  name: string;
  emoji: string;
  firstPrice: number;
  latestPrice: number;
  deltaAmount: number;
  deltaPct: number;
  firstDate: string;
  latestDate: string;
  pointsCount: number;
}

export interface MicroLeakStats {
  count: number;
  totalAmount: number;
  baseFoodDailyCost: number;
  equivalentFoodDays: number;
}

export interface AnalyticsSummary {
  totalSpent: number;
  expenseCount: number;
  categories: CategoryBreakdownItem[];
  foodSubCategories: FoodSubBreakdownItem[];
  foodTotal: number;
  reasons: ReasonBreakdownItem[];
  microLeaks: MicroLeakStats;
  inflation: InflationItem[];
  avgInflationPct: number;
}

export interface ParsedExpenseItem {
  name: string;
  price: number;
  category: CategoryId;
  subCategory?: FoodSubCategoryId;
  shortcutId: string | null;
}

export interface QuickParseResult {
  items: ParsedExpenseItem[];
  unparsed: string[];
}
