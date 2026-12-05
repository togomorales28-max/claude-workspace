export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_TZ = 'America/Hermosillo';

/** "02/12/2026 14:30" en la zona horaria de la florería. */
export function formatDateTime(date, timeZone = DEFAULT_TZ) {
  const d = date instanceof Date ? date : new Date(date);
  const parts = new Intl.DateTimeFormat('es-MX', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
}

export function formatTime(date, timeZone = DEFAULT_TZ) {
  return new Intl.DateTimeFormat('es-MX', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    date instanceof Date ? date : new Date(date),
  );
}

/** "hace 3 min" */
export function timeAgo(date, now = Date.now()) {
  const diff = Math.max(0, Math.round((now - new Date(date).getTime()) / 60000));
  if (diff < 1) return 'ahora';
  if (diff < 60) return `hace ${diff} min`;
  const h = Math.floor(diff / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.floor(h / 24)} d`;
}

export function startOfToday(timeZone = DEFAULT_TZ) {
  const { minutes } = localClock(new Date(), timeZone);
  const d = new Date();
  d.setSeconds(0, 0);
  return new Date(d.getTime() - minutes * 60000);
}

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '');
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

function fromMinutes(total) {
  const t = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function localClock(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return { weekday: SHORT.indexOf(get('weekday')), minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
}

function weekRanges(hours) {
  const ranges = [];
  for (const h of hours) {
    const start = h.weekday * 1440 + toMinutes(h.opens_at);
    let end = h.weekday * 1440 + toMinutes(h.closes_at);
    if (end <= start) end += 1440;
    ranges.push([start, end]);
    if (end > 7 * 1440) ranges.push([0, end - 7 * 1440]);
  }
  return ranges.sort((a, b) => a[0] - b[0]);
}

/** Estado según horario semanal (misma lógica que la edge function create-order). */
export function scheduleStatus(hours, timeZone = DEFAULT_TZ, now = new Date()) {
  if (!hours || hours.length === 0) return { open: false };
  const { weekday, minutes } = localClock(now, timeZone);
  const t = weekday * 1440 + minutes;
  const ranges = weekRanges(hours);
  const current = ranges.find(([s, e]) => t >= s && t < e);
  if (current) {
    let end = current[1];
    for (const [s, e] of ranges) if (s <= end && e > end) end = e;
    return { open: true, closes_at: fromMinutes(end) };
  }
  const nextStart = ranges.map(([s]) => s).find((s) => s > t) ?? ranges[0][0] + 7 * 1440;
  const nextDay = Math.floor(nextStart / 1440) % 7;
  return {
    open: false,
    next_open: { weekday: nextDay, time: fromMinutes(nextStart), today: nextDay === weekday, tomorrow: nextDay === (weekday + 1) % 7 },
  };
}

/**
 * Estado real de la tienda combinando el interruptor manual (store_mode) y el horario.
 * store_mode: 'auto' (según horario) | 'open' (abierta manualmente) | 'closed' (cerrada manualmente)
 */
export function storeStatus(restaurant, hours, now = new Date()) {
  const mode = restaurant?.store_mode ?? (restaurant?.accepting_orders === false ? 'closed' : 'auto');
  if (mode === 'closed' || restaurant?.accepting_orders === false) return { open: false, manual: true };
  if (mode === 'open') return { open: true, manual: true };
  return scheduleStatus(hours, restaurant?.timezone ?? DEFAULT_TZ, now);
}

export function statusLabel(status) {
  if (status.open) {
    if (status.manual) return 'Abierto';
    return status.closes_at ? `Abierto · cierra a las ${status.closes_at}` : 'Abierto';
  }
  if (status.manual) return 'Cerrado por el momento';
  if (!status.next_open) return 'Cerrado';
  const n = status.next_open;
  const day = n.today ? 'hoy' : n.tomorrow ? 'mañana' : `el ${WEEKDAYS[n.weekday].toLowerCase()}`;
  return `Cerrado · abre ${day} a las ${n.time}`;
}

/** La florería recibe pedidos programados a cualquier hora, salvo que se cierre la tienda a mano. */
export function acceptsOrders(restaurant) {
  return restaurant?.status !== 'suspended' && restaurant?.store_mode !== 'closed' && restaurant?.accepting_orders !== false;
}
