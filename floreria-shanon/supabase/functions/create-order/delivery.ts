// Copia de src/lib/delivery.js para la edge function (misma lógica en tienda y servidor).
// deno-lint-ignore-file
// @ts-nocheck
/**
 * Entregas programadas de la florería: fecha + horario (mañana / tarde / noche).
 * Misma lógica que la edge function `create-order` (supabase/functions/create-order/delivery.ts):
 * un horario solo se ofrece si la florería abre ese día en esa franja y faltan al menos
 * `min_lead_hours` horas (3 por defecto) para que termine la franja.
 */
export const DELIVERY_SLOTS = [
  { id: 'manana', label: 'Mañana', emoji: '🌅', from: '09:00', to: '12:00' },
  { id: 'tarde', label: 'Tarde', emoji: '☀️', from: '12:00', to: '16:00' },
  { id: 'noche', label: 'Noche', emoji: '🌙', from: '16:00', to: '21:00' },
];
export const SLOT_BY_ID = Object.fromEntries(DELIVERY_SLOTS.map((s) => [s.id, s]));
export const DEFAULT_LEAD_HOURS = 3;
export const MAX_DAYS_AHEAD = 30;
const MIN_WINDOW = 30;
const DEFAULT_TZ = 'America/Hermosillo';

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const toMin = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
};
const fromMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

/** Fecha ("2026-12-05") y minutos del día en la zona horaria de la florería. */
export function localNow(timeZone = DEFAULT_TZ, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
}

/** Suma días a una fecha "YYYY-MM-DD". */
export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
export const weekdayOf = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** Franja efectiva de un horario en un día: intersección con el horario de la florería. */
function slotWindow(hours, date, slot) {
  const wd = weekdayOf(date);
  let best = null;
  for (const h of hours ?? []) {
    if (Number(h.weekday) !== wd) continue;
    const open = toMin(h.opens_at);
    let close = toMin(h.closes_at);
    if (close <= open) close = 1440;
    const s = Math.max(open, toMin(slot.from));
    const e = Math.min(close, toMin(slot.to));
    if (e > s && (!best || s < best[0])) best = [s, Math.max(e, best?.[1] ?? 0)];
  }
  return best;
}

/**
 * ¿Se puede entregar en esa fecha y horario? Devuelve null si sí, o el motivo.
 * @param {{hours: object[], timezone?: string, min_lead_hours?: number}} store
 */
export function slotProblem(store, date, slotId, now = new Date()) {
  const slot = SLOT_BY_ID[slotId];
  if (!slot) return 'Elige el horario de entrega.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return 'Elige la fecha de entrega.';
  const tz = store.timezone || DEFAULT_TZ;
  const lead = Number.isFinite(Number(store.min_lead_hours)) ? Number(store.min_lead_hours) : DEFAULT_LEAD_HOURS;
  const today = localNow(tz, now);
  const offset = daysBetween(today.date, date);
  if (offset < 0) return 'Esa fecha ya pasó.';
  if (offset > MAX_DAYS_AHEAD) return `Puedes programar hasta ${MAX_DAYS_AHEAD} días antes.`;
  const win = slotWindow(store.hours, date, slot);
  if (!win) return `No entregamos el ${WEEKDAYS[weekdayOf(date)]} en la ${slot.label.toLowerCase()}.`;
  const earliest = today.minutes + lead * 60; // minutos desde el inicio de hoy
  // Debe quedar al menos media hora del horario después de la anticipación mínima.
  if (offset * 1440 + win[1] - MIN_WINDOW < earliest)
    return lead > 0 ? `Necesitamos al menos ${lead} horas de anticipación para ese horario.` : 'Ese horario ya pasó.';
  return null;
}

/** Horario real de una franja ese día, ej. "16:00–19:00". */
export function slotRange(store, date, slotId) {
  const slot = SLOT_BY_ID[slotId];
  if (!slot) return '';
  const win = date ? slotWindow(store.hours, date, slot) : null;
  return win ? `${fromMin(win[0])}–${fromMin(win[1])}` : `${slot.from}–${slot.to}`;
}

/** Próximos días con horarios disponibles: [{ date, label, slots: [{id, label, range, available, reason}] }]. */
export function deliveryCalendar(store, now = new Date(), days = 14) {
  const tz = store.timezone || DEFAULT_TZ;
  const today = localNow(tz, now).date;
  const out = [];
  for (let i = 0; i <= Math.min(days, MAX_DAYS_AHEAD); i++) {
    const date = addDays(today, i);
    const lead = Number.isFinite(Number(store.min_lead_hours)) ? Number(store.min_lead_hours) : DEFAULT_LEAD_HOURS;
    const earliestToday = localNow(tz, now).minutes + lead * 60 - i * 1440;
    const slots = DELIVERY_SLOTS.map((s) => {
      const reason = slotProblem(store, date, s.id, now);
      let range = slotRange(store, date, s.id);
      // Hoy: muestra desde qué hora se puede entregar (ej. "15:30–16:00").
      const [from, to] = range.split('–');
      if (!reason && toMin(from) < earliestToday) range = `${fromMin(Math.ceil(earliestToday / 15) * 15)}–${to}`;
      return { id: s.id, label: s.label, emoji: s.emoji, range, available: !reason, reason };
    });
    out.push({ date, label: dayLabel(date, today), short: shortDay(date, today), slots, available: slots.some((s) => s.available) });
  }
  return out;
}

/** Primer día y horario disponible (para preseleccionar). */
export function firstAvailable(store, now = new Date()) {
  for (const d of deliveryCalendar(store, now, MAX_DAYS_AHEAD)) {
    const s = d.slots.find((x) => x.available);
    if (s) return { date: d.date, slot: s.id };
  }
  return null;
}

/** "Hoy", "Mañana", "sábado 13 dic". */
export function dayLabel(date, today) {
  const diff = today ? daysBetween(today, date) : null;
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  const [, m, d] = date.split('-').map(Number);
  return `${WEEKDAYS[weekdayOf(date)]} ${d} ${MONTHS[m - 1]}`;
}

function shortDay(date, today) {
  const diff = daysBetween(today, date);
  const [, , d] = date.split('-').map(Number);
  const wd = WEEKDAYS[weekdayOf(date)].slice(0, 3);
  return { top: diff === 0 ? 'Hoy' : diff === 1 ? 'Mañ' : wd.charAt(0).toUpperCase() + wd.slice(1), day: d };
}

/** "Sábado 13 de diciembre · Tarde (12:00–16:00)" para el cliente y el panel. */
export function deliveryText(order, store, { withRange = true, today } = {}) {
  if (!order?.delivery_date) return '';
  const tz = store?.timezone || DEFAULT_TZ;
  const t = today ?? localNow(tz).date;
  const slot = SLOT_BY_ID[order.delivery_slot];
  const rel = dayLabel(order.delivery_date, t);
  const full = dayLabel(order.delivery_date);
  const day = rel === 'Hoy' || rel === 'Mañana' ? `${rel}, ${full}` : full;
  const cap = day.charAt(0).toUpperCase() + day.slice(1);
  const range = withRange && store ? slotRange(store, order.delivery_date, order.delivery_slot) : slot ? `${slot.from}–${slot.to}` : '';
  return `${cap}${slot ? ` · por la ${slot.label.toLowerCase()}${range ? ` (${range})` : ''}` : ''}`;
}

/** Clave para ordenar pedidos por fecha y horario de entrega. */
export function deliverySortKey(order) {
  const i = DELIVERY_SLOTS.findIndex((s) => s.id === order.delivery_slot);
  return `${order.delivery_date ?? '9999-12-31'}#${i < 0 ? 9 : i}#${order.created_at ?? ''}`;
}

export const CARD_MESSAGE_MAX = 200;
