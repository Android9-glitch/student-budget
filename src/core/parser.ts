import type { CategoryId, FoodSubCategoryId, ParsedExpenseItem, QuickParseResult, Shortcut } from '../types/budget';
import { round2 } from './math';

interface KeywordRule {
  keywords: string[];
  category: CategoryId;
  subCategory?: FoodSubCategoryId;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    keywords: ['кофе', 'латте', 'капучино', 'американо', 'раф', 'чай', 'энергетик', 'кола', 'сок', 'вода', 'шоколад', 'батончик', 'чипсы', 'снек', 'перекус', 'круассан', 'булочка', 'мороженое', 'сэндвич', 'бутерброд', 'йогурт питьевой'],
    category: 'food',
    subCategory: 'snacks_coffee',
  },
  {
    keywords: ['столовая', 'столовка', 'бизнес-ланч', 'бизнес ланч', 'ланч', 'обед', 'комбо', 'суп в столовой'],
    category: 'food',
    subCategory: 'canteen',
  },
  {
    keywords: ['доставка', 'ролл', 'роллы', 'суши', 'пицца', 'бургер', 'шаурма', 'донер', 'кафе', 'ресторан', 'мак', 'кфс', 'бургер кинг', 'яндекс еда', 'деливери', 'самокат готовое', 'фастфуд', 'картошка фри'],
    category: 'food',
    subCategory: 'cafe_delivery',
  },
  {
    keywords: ['хлеб', 'молоко', 'яйца', 'яйцо', 'гречка', 'рис', 'макароны', 'курица', 'филе', 'мясо', 'фарш', 'рыба', 'овощи', 'картошка', 'морковь', 'лук', 'помидор', 'огурец', 'капуста', 'яблоки', 'бананы', 'фрукты', 'творог', 'сыр', 'масло', 'кефир', 'сметана', 'овсянка', 'крупа', 'сахар', 'соль', 'продукты', 'пятерочка', 'магнит', 'лента', 'перекресток', 'ашан', 'вкусвилл', 'чижик', 'дикси'],
    category: 'food',
    subCategory: 'groceries',
  },
  {
    keywords: ['метро', 'автобус', 'трамвай', 'троллейбус', 'маршрутка', 'такси', 'яндекс go', 'проезд', 'проездной', 'электричка', 'поезд', 'билет', 'тройка', 'подорожник', 'бензин'],
    category: 'transport',
  },
  {
    keywords: ['общага', 'общежитие', 'порошок', 'шампунь', 'мыло', 'зубная', 'щетка', 'салфетки', 'туалетная', 'химия', 'быт', 'губка', 'лампа', 'аренда', 'коммуналка', 'стирка', 'прачечная', 'аптека', 'таблетки'],
    category: 'dorm_home',
  },
  {
    keywords: ['тетрадь', 'ручка', 'книга', 'учебник', 'печать', 'распечатка', 'ксерокс', 'канцелярия', 'курс', 'курсы', 'подписка', 'ноутбук', 'учеба', 'конспект', 'папка'],
    category: 'study',
  },
  {
    keywords: ['кино', 'бар', 'клуб', 'игры', 'стим', 'steam', 'концерт', 'подарок', 'тусовка', 'бильярд', 'боулинг', 'музей', 'театр', 'развлечения', 'досуг'],
    category: 'leisure',
  },
];

function guessCategory(name: string): { category: CategoryId; subCategory?: FoodSubCategoryId } {
  const normalized = name.toLowerCase().trim();
  for (const rule of KEYWORD_RULES) {
    for (const kw of rule.keywords) {
      if (normalized.includes(kw)) {
        return { category: rule.category, subCategory: rule.subCategory };
      }
    }
  }
  return { category: 'other' };
}

/**
 * Splits a quick-entry line by commas (unless part of a decimal like 89,50),
 * semicolons, or newlines.
 */
export function splitQuickInputSegments(input: string): string[] {
  // Temporarily protect decimal commas between digits (e.g. "молоко 89,50, хлеб 40")
  const protectedInput = input.replace(/(\d),(\d{1,2})(?!\d)/g, '$1__DEC__$2');
  return protectedInput
    .split(/[,\n;]+/)
    .map((part) => part.replace(/__DEC__/g, ',').trim())
    .filter((part) => part.length > 0);
}

function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function parseQuickInput(input: string, shortcuts: Shortcut[] = []): QuickParseResult {
  const segments = splitQuickInputSegments(input);
  const items: ParsedExpenseItem[] = [];
  const unparsed: string[] = [];

  for (const segment of segments) {
    // Match trailing price: "хлеб 40", "молоко 89,50 ₽", "кофе - 150р"
    // Reject negative numbers like "хлеб -50" by requiring whitespace on both sides of dash separator.
    let match = /^(.+?)(?:\s+[-—:]\s*|\s*:\s*|\s+)(\d+(?:[.,]\d{1,2})?)\s*(?:₽|руб\.?|р\.?|₸|byn|\$|€)?$/i.exec(
      segment
    );
    let rawName = '';
    let rawPrice = '';

    if (match) {
      rawName = match[1].trim();
      rawPrice = match[2];
    } else {
      // Match leading price: "40 хлеб", "150.5 кофе"
      match = /^(\d+(?:[.,]\d{1,2})?)\s*(?:₽|руб\.?|р\.?|₸|byn|\$|€)?\s+(.+)$/i.exec(segment);
      if (match) {
        rawPrice = match[1];
        rawName = match[2].trim();
      }
    }

    if (!rawName || !rawPrice || /^[-—]\d/.test(rawPrice) || /\s-\d/.test(segment)) {
      unparsed.push(segment);
      continue;
    }

    const price = round2(Number(rawPrice.replace(',', '.')));
    if (!Number.isFinite(price) || price <= 0) {
      unparsed.push(segment);
      continue;
    }

    const lowerName = rawName.toLowerCase();
    const matchedShortcut = shortcuts.find((sc) => sc.name.toLowerCase() === lowerName);

    if (matchedShortcut) {
      items.push({
        name: matchedShortcut.name,
        price,
        category: matchedShortcut.category,
        subCategory: matchedShortcut.subCategory,
        shortcutId: matchedShortcut.id,
      });
    } else {
      const guessed = guessCategory(rawName);
      items.push({
        name: capitalize(rawName),
        price,
        category: guessed.category,
        subCategory: guessed.subCategory,
        shortcutId: null,
      });
    }
  }

  return { items, unparsed };
}
