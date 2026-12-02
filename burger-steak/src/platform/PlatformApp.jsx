import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, errorMessage } from '../lib/api';
import { storeUrl } from '../lib/config';
import { money } from '../lib/money';
import { timeAgo } from '../lib/dates';
import { Badge, Button, EmptyState, Segmented, Spinner, Switch, useDocumentTitle, useToast } from '../components/ui';

const RANGES = {
  today: { label: 'Hoy', days: 1 },
  week: { label: '7 días', days: 7 },
  month: { label: '30 días', days: 30 },
};

/** Gestión multi-restaurante (solo superadmin). */
export default function PlatformApp() {
  const { isSuperadmin, signOut, memberships } = useAuth();
  const toast = useToast();
  const [range, setRange] = useState('week');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useDocumentTitle('Plataforma', '#111110');

  const period = useMemo(() => {
    const to = new Date();
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (RANGES[range].days - 1));
    return { from, to };
  }, [range]);

  const load = useCallback(async () => {
    try {
      setData(await api.platformOverview(period.from, new Date(period.to.getTime() + 60000)));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [period]);

  useEffect(() => {
    if (isSuperadmin) load();
  }, [isSuperadmin, load]);

  if (!isSuperadmin)
    return (
      <main data-surface="panel" className="grid min-h-dvh place-items-center">
        <EmptyState title="Sin acceso a la plataforma" action={<Link to="/admin" className="font-semibold underline">Ir a mi panel</Link>}>
          Esta sección es solo para administradores de la plataforma.
        </EmptyState>
      </main>
    );

  const setStatus = async (r, active) => {
    try {
      await api.setRestaurantStatus(r.id, active ? 'active' : 'suspended');
      toast(`${r.name} ${active ? 'activado' : 'suspendido'}`, active ? 'success' : 'neutral');
      load();
    } catch (e) {
      toast(errorMessage(e), 'danger');
    }
  };

  return (
    <main data-surface="panel" className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-10 border-b border-line bg-surface pt-safe">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          {memberships.length > 0 && (
            <Link to="/admin" className="grid size-9 place-items-center rounded-lg hover:bg-sunken" aria-label="Volver al panel">
              <ArrowLeft className="size-4" />
            </Link>
          )}
          <h1 className="flex-1 font-semibold">Plataforma</h1>
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="size-4" /> Salir
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-5 px-4 py-5">
        <Segmented className="max-w-xs" size="sm" value={range} onChange={setRange} options={Object.entries(RANGES).map(([value, r]) => ({ value, label: r.label }))} />

        {error && !data && (
          <EmptyState title="No pudimos cargar la plataforma" action={<Button onClick={load}>Reintentar</Button>}>
            {error}
          </EmptyState>
        )}
        {!data && !error && (
          <div className="grid place-items-center py-16">
            <Spinner />
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Restaurantes activos" value={data.restaurants_active} />
              <Stat label="Suspendidos" value={data.restaurants_suspended} />
              <Stat label="Pedidos" value={data.orders} />
              <Stat label="Ventas cobradas" value={money(data.sales)} />
            </div>

            <section className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              <div className="hidden grid-cols-[1fr_90px_110px_110px_90px] gap-3 border-b border-line px-4 py-2.5 text-xs font-semibold text-ink-3 sm:grid">
                <span>Restaurante</span>
                <span className="text-right">Pedidos</span>
                <span className="text-right">Ventas</span>
                <span>Último pedido</span>
                <span className="text-right">Activo</span>
              </div>
              <ul className="divide-y divide-line">
                {data.by_restaurant.map((r) => (
                  <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_90px_110px_110px_90px]">
                    <div className="min-w-0">
                      <a href={storeUrl(r.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium hover:underline">
                        {r.name} <ExternalLink className="size-3 text-ink-3" />
                      </a>
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                        /{r.slug} <Badge>{r.plan_id ?? 'sin plan'}</Badge>
                        {r.subscription_status && <Badge tone={r.subscription_status === 'active' ? 'success' : 'warning'}>{r.subscription_status}</Badge>}
                        <span className="sm:hidden">
                          · {r.orders} pedidos · {money(r.sales)}
                        </span>
                      </p>
                    </div>
                    <span className="tabular hidden text-right sm:block">{r.orders}</span>
                    <span className="tabular hidden text-right sm:block">{money(r.sales)}</span>
                    <span className="hidden text-sm text-ink-2 sm:block">{r.last_order_at ? timeAgo(r.last_order_at) : '—'}</span>
                    <span className="flex justify-end">
                      <Switch checked={r.status === 'active'} onChange={(v) => setStatus(r, v)} label={`${r.name} activo`} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
      <p className="text-xs font-medium text-ink-3">{label}</p>
      <p className="tabular mt-1 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}
