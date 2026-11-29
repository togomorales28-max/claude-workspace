import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMoney } from '@shared/money.ts';
import { errorMessage } from '@/lib/api';
import { startOfDayInTz } from '@/lib/dates';
import { getSupabase } from '@/lib/supabase';
import { Skeleton } from '@/components/ui';
import { ErrorState, Segmented } from '@/components/ui/Controls';
import { useRestaurant } from './context';

interface Stats {
  orders: number;
  sales: number;
  pending: number;
  awaiting_payment: number;
  completed: number;
  cancelled: number;
  average_ticket: number;
  top_products: Array<{ name: string; quantity: number; revenue: number }>;
}

type Range = 'today' | '7' | '30';

export function DashboardPage() {
  const { restaurant, ordersVersion } = useRestaurant();
  const [range, setRange] = useState<Range>('today');
  const [stats, setStats] = useState<Stats | null>(null);
  const [daily, setDaily] = useState<Array<{ day: string; orders: number; sales: number }>>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const days = range === 'today' ? 0 : Number(range) - 1;
    const from = startOfDayInTz(restaurant.timezone, days);
    const to = new Date(Date.now() + 60000);
    const db = getSupabase();
    const [s, d] = await Promise.all([
      db.rpc('restaurant_stats', { p_restaurant_id: restaurant.id, p_from: from.toISOString(), p_to: to.toISOString() }),
      db.rpc('restaurant_daily_sales', { p_restaurant_id: restaurant.id, p_days: range === '30' ? 30 : 14 }),
    ]);
    if (s.error || d.error) return setError(errorMessage(s.error ?? d.error));
    setStats(s.data as Stats);
    setDaily((d.data ?? []) as typeof daily);
    setError(null);
  }, [restaurant.id, restaurant.timezone, range]);

  useEffect(() => { void load(); }, [load, ordersVersion]);

  const max = Math.max(1, ...daily.map((d) => d.sales));
  const label = range === 'today' ? 'hoy' : `últimos ${range} días`;

  return (
    <div className="px-4 py-5 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Resumen</h1>
        <div className="sm:w-72">
          <Segmented label="Periodo" value={range} onChange={(v) => { setRange(v); setStats(null); }}
            options={[{ value: 'today', label: 'Hoy' }, { value: '7', label: '7 días' }, { value: '30', label: '30 días' }]} />
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label={`Pedidos ${label}`} value={stats?.orders} />
            <Metric label="Ventas cobradas" value={stats && formatMoney(stats.sales)} hint="Pagos confirmados" />
            <Metric label="En curso" value={stats?.pending} to="../pedidos" />
            <Metric label="Completados" value={stats?.completed} />
            <Metric label="Ticket promedio" value={stats && formatMoney(stats.average_ticket)} />
            <Metric label="Por cobrar" value={stats?.awaiting_payment} to="../pedidos" tone={stats && stats.awaiting_payment > 0 ? 'warning' : undefined} />
            <Metric label="Cancelados" value={stats?.cancelled} />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <section className="rounded-panel border border-line bg-surface p-4">
              <h2 className="text-sm font-semibold">Ventas cobradas por día</h2>
              {daily.length ? (
                <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Gráfica de ventas por día">
                  {daily.map((d) => (
                    <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end">
                      <div className="w-full rounded-t-[3px] bg-ink/85 transition-colors group-hover:bg-ink" style={{ height: `${Math.max(2, (d.sales / max) * 100)}%`, opacity: d.sales ? 1 : 0.15 }} />
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block">
                        {new Date(`${d.day}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}: {formatMoney(d.sales)} · {d.orders} ped.
                      </span>
                    </div>
                  ))}
                </div>
              ) : <Skeleton className="mt-4 h-40" />}
              <div className="mt-2 flex justify-between text-xs text-ink-3">
                <span>{daily[0] && new Date(`${daily[0].day}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</span>
                <span>Hoy</span>
              </div>
            </section>

            <section className="rounded-panel border border-line bg-surface p-4">
              <h2 className="text-sm font-semibold">Más vendidos · {label}</h2>
              {!stats ? <Skeleton className="mt-4 h-32" /> : stats.top_products.length === 0 ? (
                <p className="mt-4 text-sm text-ink-3">Aún no hay ventas en este periodo.</p>
              ) : (
                <ol className="mt-3 space-y-2.5">
                  {stats.top_products.map((p, i) => (
                    <li key={p.name} className="flex items-center gap-3 text-sm">
                      <span className="w-4 text-ink-3 tabular">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="text-ink-2 tabular">{p.quantity}</span>
                      <span className="w-20 text-right font-medium tabular">{formatMoney(p.revenue)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, hint, to, tone }: { label: string; value: number | string | null | undefined; hint?: string; to?: string; tone?: 'warning' }) {
  const body = (
    <>
      <p className="text-xs font-medium text-ink-3">{label}</p>
      {value === undefined || value === null ? <Skeleton className="mt-2 h-7 w-16" /> : (
        <p className={`mt-1 text-2xl font-semibold tracking-tight tabular ${tone === 'warning' ? 'text-warning' : ''}`}>{value}</p>
      )}
      {hint && <p className="text-xs text-ink-3">{hint}</p>}
    </>
  );
  const cls = 'block rounded-panel border border-line bg-surface p-4';
  return to ? <Link to={to} relative="path" className={`${cls} hover:border-line-strong`}>{body}</Link> : <div className={cls}>{body}</div>;
}
