export function formatMoney(amount: number, currency: string, opts?: { decimals?: boolean; showSign?: boolean }): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasCents = opts?.decimals ?? Math.abs(safe % 1) > 0.004;
  const abs = Math.abs(safe);
  const formatted = abs.toLocaleString('ru-RU', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
  const sign = safe < -0.004 ? '−' : opts?.showSign && safe > 0.004 ? '+' : '';
  return `${sign}${formatted} ${currency}`;
}

export function formatNumberInput(value: string): number {
  const normalized = value.replace(/\s+/g, '').replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : NaN;
}

export function formatTimeRu(timestamp: number): string {
  const dt = new Date(timestamp);
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
