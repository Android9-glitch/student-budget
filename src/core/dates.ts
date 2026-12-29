const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidLocalDateString(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseLocalDate(value: string): Date {
  const match = DATE_RE.exec(value);
  if (!match) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function getLocalToday(): string {
  return formatLocalDate(new Date());
}

export function getLocalYesterday(fromDate?: string): string {
  const base = fromDate ? parseLocalDate(fromDate) : new Date();
  const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1);
  return formatLocalDate(dt);
}

export function addLocalDays(dateStr: string, days: number): string {
  const base = parseLocalDate(dateStr);
  const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return formatLocalDate(dt);
}

/**
 * Signed integer difference (to - from) in local calendar days.
 * Uses UTC midnight of local Y-M-D tuples to avoid DST +/-1 hour drift.
 */
export function diffLocalDays(fromStr: string, toStr: string): number {
  const from = parseLocalDate(fromStr);
  const to = parseLocalDate(toStr);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

const SHORT_MONTHS_RU = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export function formatRussianDate(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return `${dt.getDate()} ${SHORT_MONTHS_RU[dt.getMonth()]}`;
}

export function formatRussianDateWithYear(dateStr: string): string {
  const dt = parseLocalDate(dateStr);
  return `${dt.getDate()} ${SHORT_MONTHS_RU[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatDaysRu(count: number): string {
  const abs = Math.abs(Math.floor(count));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 === 1 && mod100 !== 11) return `${abs} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${abs} дня`;
  return `${abs} дней`;
}
