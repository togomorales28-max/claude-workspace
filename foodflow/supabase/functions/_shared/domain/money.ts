import type { Cents } from './types.ts';

export const DEFAULT_CURRENCY = 'MXN';
export const DEFAULT_LOCALE = 'es-MX';

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, locale: string, cents: boolean): Intl.NumberFormat {
  const key = `${locale}|${currency}|${cents}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: 2,
    });
    formatters.set(key, f);
  }
  return f;
}

/** 12550 → "$125.50". Omite ".00" en importes enteros para un menú más limpio. */
export function formatMoney(
  amount: Cents,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  const whole = amount % 100 === 0;
  return formatter(currency, locale, !whole).format(amount / 100);
}

/**
 * Convierte lo que escribe una persona ("125", "125.5", "$1,250.50") a centavos.
 * Devuelve null si el texto no es un importe válido y no negativo.
 */
export function parseMoney(input: string | number): Cents | null {
  if (typeof input === 'number') {
    return Number.isFinite(input) && input >= 0 ? Math.round(input * 100) : null;
  }
  const clean = input.trim().replace(/[$\s,]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const [int, frac = ''] = clean.split('.');
  return Number(int) * 100 + Number(frac.padEnd(2, '0'));
}

/** Centavos → texto editable sin símbolo: 12550 → "125.50". */
export function centsToInput(amount: Cents): string {
  return (amount / 100).toFixed(2);
}
