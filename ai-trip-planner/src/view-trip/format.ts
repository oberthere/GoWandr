import type { Place, PlaceMoney } from '@/service/GlobalApi';

/** Compact number, e.g. 230000 -> "230K". */
export function compact(n: number): string {
  if (n == null || Number.isNaN(n)) return '0';
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

/** Currency + compact amount, e.g. "IDR 230K". */
export function money(currency: string, n: number): string {
  return `${currency ?? ''} ${compact(n)}`.trim();
}

/**
 * Google's per-person price range as one label, e.g. "USD 22–49 / person".
 * `format` converts trip-currency amounts (the USD/local toggle); a range in
 * any other currency is shown as-is. Returns null when Google has no range.
 */
export function priceRangeLabel(
  range: Place['priceRange'],
  native: string,
  format: (amount: number, whole?: boolean) => string,
): string | null {
  const start = range?.startPrice;
  if (!start) return null;
  // Whole numbers, like Google and Yelp ("$16–33", not "$16.4–32.8").
  const fmt = (m: PlaceMoney) =>
    m.currencyCode === native
      ? format(Number(m.units ?? 0), true)
      : money(m.currencyCode, Math.round(Number(m.units ?? 0)));
  const from = fmt(start);
  if (!range.endPrice) return `${from}+ / person`;
  const to = fmt(range.endPrice);
  const code = from.split(' ')[0];
  // "USD 22–49", not "USD 22–USD 49".
  return `${from}–${to.startsWith(`${code} `) ? to.slice(code.length + 1) : to} / person`;
}
