import type { OpeningHours } from './types.ts';

export const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;
const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 24 * 60;

export function toMinutes(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  if (!m) throw new Error(`Hora inválida: ${hhmm}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export function fromMinutes(min: number): string {
  const m = ((min % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Día de la semana y minuto del día de `date` en la zona horaria indicada. */
export function localTime(date: Date, timeZone: string): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const weekday = SHORT.indexOf(get('weekday'));
  const hour = Number(get('hour')) % 24;
  return { weekday, minutes: hour * 60 + Number(get('minute')) };
}

/**
 * Convierte el horario en intervalos [inicio, fin) sobre la semana (0 … 7·1440).
 * Un turno que cruza la medianoche (closes <= opens) termina al día siguiente;
 * el turno del sábado que cruza a domingo se repite al inicio de la semana.
 */
function weekIntervals(hours: OpeningHours[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const h of hours) {
    const start = h.weekday * DAY + toMinutes(h.opens_at);
    let end = h.weekday * DAY + toMinutes(h.closes_at);
    if (end <= start) end += DAY;
    out.push([start, end]);
    if (end > 7 * DAY) out.push([0, end - 7 * DAY]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

export interface OpenStatus {
  open: boolean;
  /** Si está abierto: hora local de cierre ("23:00"). */
  closes_at?: string;
  /** Si está cerrado: próxima apertura. */
  next_open?: { weekday: number; time: string; today: boolean; tomorrow: boolean };
}

export function openStatus(hours: OpeningHours[], timeZone: string, now: Date = new Date()): OpenStatus {
  if (hours.length === 0) return { open: false };
  const { weekday, minutes } = localTime(now, timeZone);
  const t = weekday * DAY + minutes;
  const intervals = weekIntervals(hours);

  const current = intervals.find(([s, e]) => t >= s && t < e);
  if (current) {
    // Si dos turnos se tocan (p. ej. 08–16 y 16–23) reporta el cierre real.
    let end = current[1];
    for (const [s, e] of intervals) if (s <= end && e > end) end = e;
    return { open: true, closes_at: fromMinutes(end) };
  }

  const upcoming = intervals.map(([s]) => s).find((s) => s > t) ?? intervals[0]![0] + 7 * DAY;
  const day = Math.floor(upcoming / DAY) % 7;
  return {
    open: false,
    next_open: {
      weekday: day,
      time: fromMinutes(upcoming),
      today: day === weekday,
      tomorrow: day === (weekday + 1) % 7,
    },
  };
}

/** "Abierto · cierra a las 23:00" / "Cerrado · abre mañana a las 09:00" */
export function describeOpenStatus(s: OpenStatus): string {
  if (s.open) return s.closes_at ? `Abierto · cierra a las ${s.closes_at}` : 'Abierto';
  if (!s.next_open) return 'Cerrado';
  const when = s.next_open.today
    ? 'hoy'
    : s.next_open.tomorrow
      ? 'mañana'
      : `el ${WEEKDAY_NAMES[s.next_open.weekday]!.toLowerCase()}`;
  return `Cerrado · abre ${when} a las ${s.next_open.time}`;
}
