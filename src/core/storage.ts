import { STORAGE_KEY, createInitialState } from '../data/defaults';
import type { AppState, CategoryId, FoodSubCategoryId, ReasonTagId } from '../types/budget';
import { isValidLocalDateString } from './dates';

const VALID_CATEGORIES = new Set<CategoryId>([
  'food',
  'transport',
  'dorm_home',
  'study',
  'leisure',
  'other',
]);

const VALID_FOOD_SUB = new Set<FoodSubCategoryId>([
  'groceries',
  'canteen',
  'cafe_delivery',
  'snacks_coffee',
]);

const VALID_REASONS = new Set<ReasonTagId>([
  'lazy_to_cook',
  'after_classes',
  'stress_study',
  'social',
  'forgot_lunch',
]);

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function validateAppState(data: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!isObject(data)) {
    return { ok: false, error: 'Файл не похож на резервную копию приложения (ожидается JSON-объект).' };
  }

  if (data.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Несовместимая версия схемы данных (${String(data.schemaVersion)}). Поддерживается версия 1.`,
    };
  }

  const cycle = data.budgetCycle;
  if (!isObject(cycle)) {
    return { ok: false, error: 'В файле отсутствует раздел budgetCycle.' };
  }

  if (
    typeof cycle.id !== 'string' ||
    !isFiniteNumber(cycle.totalInitial) ||
    !isFiniteNumber(cycle.savingsGoal) ||
    typeof cycle.startDate !== 'string' ||
    !isValidLocalDateString(cycle.startDate) ||
    typeof cycle.endDate !== 'string' ||
    !isValidLocalDateString(cycle.endDate) ||
    typeof cycle.currency !== 'string' ||
    !Array.isArray(cycle.fixedExpenses)
  ) {
    return { ok: false, error: 'Некорректные поля периода бюджета (budgetCycle).' };
  }

  for (const fx of cycle.fixedExpenses) {
    if (!isObject(fx) || typeof fx.id !== 'string' || typeof fx.name !== 'string' || !isFiniteNumber(fx.amount) || typeof fx.isPaid !== 'boolean') {
      return { ok: false, error: 'Некорректная запись в списке обязательных платежей.' };
    }
  }

  if (!Array.isArray(data.shortcuts)) {
    return { ok: false, error: 'Отсутствует или повреждён список ярлычков (shortcuts).' };
  }
  for (const sc of data.shortcuts) {
    if (
      !isObject(sc) ||
      typeof sc.id !== 'string' ||
      typeof sc.name !== 'string' ||
      typeof sc.emoji !== 'string' ||
      !isFiniteNumber(sc.currentPrice) ||
      !VALID_CATEGORIES.has(sc.category as CategoryId) ||
      !isFiniteNumber(sc.usageCount) ||
      !Array.isArray(sc.priceHistory)
    ) {
      return { ok: false, error: 'Некорректная запись ярлычка (shortcuts).' };
    }
    if (sc.subCategory !== undefined && !VALID_FOOD_SUB.has(sc.subCategory as FoodSubCategoryId)) {
      return { ok: false, error: 'Некорректная подкатегория еды в ярлычке.' };
    }
    for (const pt of sc.priceHistory) {
      if (!isObject(pt) || typeof pt.date !== 'string' || !isValidLocalDateString(pt.date) || !isFiniteNumber(pt.price)) {
        return { ok: false, error: 'Некорректная точка истории цен в ярлычке.' };
      }
    }
  }

  if (!Array.isArray(data.expenses)) {
    return { ok: false, error: 'Отсутствует или повреждён список расходов (expenses).' };
  }
  for (const ex of data.expenses) {
    if (
      !isObject(ex) ||
      typeof ex.id !== 'string' ||
      !isFiniteNumber(ex.timestamp) ||
      typeof ex.date !== 'string' ||
      !isValidLocalDateString(ex.date) ||
      typeof ex.name !== 'string' ||
      !isFiniteNumber(ex.price) ||
      !isFiniteNumber(ex.myShare) ||
      typeof ex.isSplit !== 'boolean' ||
      !isFiniteNumber(ex.owedAmount) ||
      typeof ex.owedSettled !== 'boolean' ||
      !VALID_CATEGORIES.has(ex.category as CategoryId) ||
      !isFiniteNumber(ex.spreadDays) ||
      ex.spreadDays < 1
    ) {
      return { ok: false, error: 'Некорректная запись расхода (expenses).' };
    }
    if (ex.reasonTag !== undefined && !VALID_REASONS.has(ex.reasonTag as ReasonTagId)) {
      return { ok: false, error: 'Некорректный тег причины в расходе.' };
    }
  }

  if (!Array.isArray(data.incomes)) {
    return { ok: false, error: 'Отсутствует или повреждён список доходов (incomes).' };
  }
  for (const inc of data.incomes) {
    if (
      !isObject(inc) ||
      typeof inc.id !== 'string' ||
      !isFiniteNumber(inc.amount) ||
      typeof inc.date !== 'string' ||
      !isValidLocalDateString(inc.date) ||
      (inc.destination !== 'daily' && inc.destination !== 'savings')
    ) {
      return { ok: false, error: 'Некорректная запись дохода (incomes).' };
    }
  }

  if (
    !Array.isArray(data.savingsTransfers) ||
    !Array.isArray(data.replacements) ||
    !Array.isArray(data.survivalChecklist) ||
    !Array.isArray(data.pastCycles)
  ) {
    return { ok: false, error: 'Повреждены дополнительные списки резервной копии.' };
  }

  const theme = data.theme === 'light' || data.theme === 'dark' || data.theme === 'system' ? data.theme : 'system';

  const normalized: AppState = {
    schemaVersion: 1,
    onboardingCompleted: Boolean(data.onboardingCompleted),
    theme,
    survivalMode: Boolean(data.survivalMode),
    budgetCycle: cycle as unknown as AppState['budgetCycle'],
    shortcuts: data.shortcuts as unknown as AppState['shortcuts'],
    expenses: data.expenses as unknown as AppState['expenses'],
    incomes: data.incomes as unknown as AppState['incomes'],
    savingsTransfers: data.savingsTransfers as unknown as AppState['savingsTransfers'],
    replacements: data.replacements as unknown as AppState['replacements'],
    survivalChecklist: data.survivalChecklist as unknown as AppState['survivalChecklist'],
    pastCycles: data.pastCycles as unknown as AppState['pastCycles'],
  };

  return { ok: true, state: normalized };
}

export function loadState(): AppState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    const validated = validateAppState(parsed);
    if (!validated.ok) return createInitialState();
    return validated.state;
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): { ok: true } | { ok: false; error: string } {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ok: true };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuota
        ? 'Память браузера заполнена. Сохрани резервную копию JSON в разделе «Бюджет».'
        : 'Не удалось сохранить данные в браузере. Рекомендуем экспортировать JSON.',
    };
  }
}

export function exportStateJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(raw: string): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!raw || !raw.trim()) {
    return { ok: false, error: 'Файл пустой.' };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return validateAppState(parsed);
  } catch {
    return { ok: false, error: 'Не удалось прочитать JSON. Проверь, что файл не повреждён.' };
  }
}
