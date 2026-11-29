const cache = new Map<string, Intl.DateTimeFormat>();

function fmt(tz: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = tz + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat('es-MX', { timeZone: tz, ...opts })));
  return f;
}

export const formatTime = (iso: string, tz: string) => fmt(tz, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
export const formatDate = (iso: string, tz: string) => fmt(tz, { day: 'numeric', month: 'short' }).format(new Date(iso));
export const formatDateTime = (iso: string, tz: string) =>
  fmt(tz, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

/** "hace 3 min", "hace 2 h" */
export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return 'ahora';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

/** Inicio del día local del restaurante, como instante UTC. */
export function startOfDayInTz(tz: string, daysAgo = 0, now = new Date()): Date {
  const parts = fmt(tz, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(now)
    .reduce<Record<string, string>>((a, p) => ((a[p.type] = p.value), a), {});
  const localNowAsUtc = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day!, +parts.hour! % 24, +parts.minute!, +parts.second!);
  const offset = localNowAsUtc - now.getTime();
  const localMidnight = Date.UTC(+parts.year!, +parts.month! - 1, +parts.day! - daysAgo);
  return new Date(localMidnight - offset);
}
