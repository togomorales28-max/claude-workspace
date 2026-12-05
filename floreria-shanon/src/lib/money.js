/** Todo el dinero se maneja en centavos (enteros), igual que en la base de datos. */
const cache = new Map();

function formatter(currency, decimals) {
  const key = `${currency}|${decimals}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency,
        minimumFractionDigits: decimals,
        maximumFractionDigits: 2,
      }),
    );
  }
  return cache.get(key);
}

/** $140 · $140.50 */
export function money(cents, currency = 'MXN') {
  const value = Number(cents) || 0;
  return formatter(currency, value % 100 === 0 ? 0 : 2).format(value / 100);
}

/** Siempre con 2 decimales: $140.00 (formato del ticket de WhatsApp). */
export function moneyFixed(cents, currency = 'MXN') {
  return formatter(currency, 2).format((Number(cents) || 0) / 100);
}

/** "140", "140.5", "$1,200" → centavos. Devuelve null si no es un número válido. */
export function parseMoney(input) {
  if (input === null || input === undefined) return null;
  const normalized = String(input).replace(/[^\d.]/g, '');
  if (!normalized) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/** Centavos → texto editable en un input ("140" o "140.50"). */
export function centsToInput(cents) {
  if (cents === null || cents === undefined || cents === '') return '';
  const n = Number(cents) / 100;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}
