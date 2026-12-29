import { addLocalDays, getLocalToday } from '../core/dates';
import type {
  AppState,
  CategoryId,
  CategoryMeta,
  FoodSubCategoryId,
  FoodSubCategoryMeta,
  ReasonTagId,
  ReasonTagMeta,
  ReplacementPair,
  Shortcut,
  SurvivalChecklistItem,
} from '../types/budget';

export const STORAGE_KEY = 'student_budget_v1';

export const CURRENCIES = ['₽', '₸', 'BYN', '$', '€'] as const;

export const CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'Еда', shortLabel: 'Еда', color: '#1E7A56' },
  { id: 'transport', label: 'Транспорт', shortLabel: 'Транспорт', color: '#3B6EA5' },
  { id: 'dorm_home', label: 'Быт и общага', shortLabel: 'Быт', color: '#7A6B52' },
  { id: 'study', label: 'Учёба', shortLabel: 'Учёба', color: '#5E5CE6' },
  { id: 'leisure', label: 'Досуг', shortLabel: 'Досуг', color: '#B06A4A' },
  { id: 'other', label: 'Прочее', shortLabel: 'Прочее', color: '#6E7471' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryId, CategoryMeta>;

export const FOOD_SUBCATEGORIES: FoodSubCategoryMeta[] = [
  { id: 'groceries', label: 'Продукты для готовки', shortLabel: 'Продукты', color: '#1E7A56' },
  { id: 'canteen', label: 'Столовая / бюджетный обед', shortLabel: 'Столовая', color: '#3D8C6D' },
  { id: 'cafe_delivery', label: 'Кафе и доставка', shortLabel: 'Кафе / доставка', color: '#C27803' },
  { id: 'snacks_coffee', label: 'Перекусы / кофе / напитки', shortLabel: 'Кофе и перекусы', color: '#A6633C' },
];

export const FOOD_SUBCATEGORY_MAP: Record<FoodSubCategoryId, FoodSubCategoryMeta> =
  Object.fromEntries(FOOD_SUBCATEGORIES.map((s) => [s.id, s])) as Record<
    FoodSubCategoryId,
    FoodSubCategoryMeta
  >;

export const REASON_TAGS: ReasonTagMeta[] = [
  { id: 'lazy_to_cook', label: 'лень готовить' },
  { id: 'after_classes', label: 'после пар' },
  { id: 'stress_study', label: 'стресс / учёба' },
  { id: 'social', label: 'за компанию' },
  { id: 'forgot_lunch', label: 'забыл еду из дома' },
];

export const REASON_TAG_MAP: Record<ReasonTagId, ReasonTagMeta> = Object.fromEntries(
  REASON_TAGS.map((r) => [r.id, r])
) as Record<ReasonTagId, ReasonTagMeta>;

export const SHORTCUT_EMOJIS = [
  '☕', '🍲', '🚌', '🛒', '🥪', '🍕', '🍜', '🥐',
  '🥤', '🍎', '🥗', '🚇', '📚', '🧼', '🎮', '💊',
];

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultShortcuts(today = getLocalToday()): Shortcut[] {
  return [
    {
      id: 'sc_coffee',
      name: 'Кофе',
      emoji: '☕',
      currentPrice: 160,
      category: 'food',
      subCategory: 'snacks_coffee',
      usageCount: 3,
      priceHistory: [{ date: today, price: 160 }],
    },
    {
      id: 'sc_canteen',
      name: 'Обед в столовой',
      emoji: '🍲',
      currentPrice: 280,
      category: 'food',
      subCategory: 'canteen',
      usageCount: 4,
      priceHistory: [{ date: today, price: 280 }],
    },
    {
      id: 'sc_transit',
      name: 'Проезд',
      emoji: '🚌',
      currentPrice: 65,
      category: 'transport',
      usageCount: 5,
      priceHistory: [{ date: today, price: 65 }],
    },
    {
      id: 'sc_groceries',
      name: 'Продукты',
      emoji: '🛒',
      currentPrice: 600,
      category: 'food',
      subCategory: 'groceries',
      usageCount: 2,
      priceHistory: [{ date: today, price: 600 }],
    },
    {
      id: 'sc_snack',
      name: 'Перекус',
      emoji: '🥪',
      currentPrice: 120,
      category: 'food',
      subCategory: 'snacks_coffee',
      usageCount: 1,
      priceHistory: [{ date: today, price: 120 }],
    },
  ];
}

export function createDefaultSurvivalChecklist(): SurvivalChecklistItem[] {
  return [
    { id: 'surv_buckwheat', name: 'Гречка или рис (900 г)', plannedPrice: 110, isBought: false },
    { id: 'surv_eggs', name: 'Яйца (10 шт)', plannedPrice: 125, isBought: false },
    { id: 'surv_chicken', name: 'Куриное филе (800 г)', plannedPrice: 320, isBought: false },
    { id: 'surv_veggies', name: 'Сезонные овощи (морковь, лук, капуста)', plannedPrice: 150, isBought: false },
    { id: 'surv_oats', name: 'Овсяные хлопья', plannedPrice: 65, isBought: false },
    { id: 'surv_bread', name: 'Хлеб', plannedPrice: 50, isBought: false },
  ];
}

export function createDefaultReplacements(): ReplacementPair[] {
  return [
    {
      id: 'rep_coffee',
      fromName: 'Кофе с собой',
      fromShortcutId: 'sc_coffee',
      fromPrice: 180,
      toName: 'Домашний в термосе',
      toPrice: 30,
      timesReplaced: 0,
    },
    {
      id: 'rep_dinner',
      fromName: 'Доставка ужина',
      fromPrice: 550,
      toName: 'Ужин из домашних продуктов',
      toPrice: 180,
      timesReplaced: 0,
    },
  ];
}

export function createInitialState(today = getLocalToday()): AppState {
  return {
    schemaVersion: 1,
    onboardingCompleted: false,
    theme: 'system',
    survivalMode: false,
    budgetCycle: {
      id: createId('cyc'),
      totalInitial: 15000,
      savingsGoal: 2000,
      startDate: today,
      endDate: addLocalDays(today, 29),
      currency: '₽',
      fixedExpenses: [
        { id: 'fx_dorm', name: 'Общежитие', amount: 1500, isPaid: false },
        { id: 'fx_phone', name: 'Связь и интернет', amount: 500, isPaid: false },
      ],
    },
    shortcuts: createDefaultShortcuts(today),
    expenses: [],
    incomes: [],
    savingsTransfers: [],
    replacements: createDefaultReplacements(),
    survivalChecklist: createDefaultSurvivalChecklist(),
    pastCycles: [],
  };
}
