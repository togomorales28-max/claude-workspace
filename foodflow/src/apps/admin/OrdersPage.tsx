import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bike, Inbox, Search, Store } from 'lucide-react';
import { formatMoney } from '@shared/money.ts';
import { ORDER_STATUS_LABEL } from '@shared/orderStatus.ts';
import { PAYMENT_STATUS_LABEL } from '@shared/payments.ts';
import type { OrderStatus, PaymentStatus } from '@shared/types.ts';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/api';
import { formatTime, startOfDayInTz, timeAgo } from '@/lib/dates';
import { Badge, Input, Skeleton, type Tone } from '@/components/ui';
import { EmptyState, ErrorState, Segmented } from '@/components/ui/Controls';
import { useRestaurant } from './context';
import { fetchOrders, type AdminOrder } from './orders';
import { OrderDrawer } from './OrderDrawer';

type Tab = 'active' | 'unpaid' | 'history';

export const STATUS_TONE: Record<OrderStatus, Tone> = {
  received: 'warning', accepted: 'neutral', preparing: 'neutral', ready: 'success', on_the_way: 'neutral', delivered: 'success', cancelled: 'danger',
};
export const PAYMENT_TONE: Record<PaymentStatus, Tone> = {
  pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'neutral', refunded: 'neutral',
};

const COLUMNS: Array<{ status: OrderStatus; title: string }> = [
  { status: 'received', title: 'Nuevos' },
  { status: 'accepted', title: 'Aceptados' },
  { status: 'preparing', title: 'Preparando' },
  { status: 'ready', title: 'Listos' },
  { status: 'on_the_way', title: 'En camino' },
];

export function OrdersPage() {
  const { restaurant, ordersVersion } = useRestaurant();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>('active');
  const [day, setDay] = useState(() => toInputDate(startOfDayInTz(restaurant.timezone), restaurant.timezone));
  const [number, setNumber] = useState('');
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const openId = params.get('pedido');

  const load = useCallback(async () => {
    try {
      const n = Number(number.replace(/\D/g, ''));
      const filter = n
        ? ({ kind: 'number', number: n } as const)
        : tab === 'history'
          ? (() => {
              const from = dayStart(day, restaurant.timezone);
              return { kind: 'history', from: from.toISOString(), to: new Date(from.getTime() + 86400000).toISOString() } as const;
            })()
          : ({ kind: tab } as const);
      setOrders(await fetchOrders(restaurant.id, filter));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [restaurant.id, restaurant.timezone, tab, day, number]);

  useEffect(() => {
    setOrders(null);
  }, [tab, day]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), number ? 300 : 0);
    return () => window.clearTimeout(t);
  }, [load, ordersVersion, number]);

  // "hace 3 min" se refresca solo.
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const open = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('pedido', id);
    else next.delete('pedido');
    setParams(next, { replace: true });
  };

  const columns = useMemo(() => {
    const visible = restaurant.delivery_enabled ? COLUMNS : COLUMNS.filter((c) => c.status !== 'on_the_way');
    return visible.map((c) => ({ ...c, orders: (orders ?? []).filter((o) => o.status === c.status) }));
  }, [orders, restaurant.delivery_enabled]);

  return (
    <div className="px-4 py-5 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Pedidos</h1>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative block sm:w-40">
            <span className="sr-only">Buscar por número</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
            <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="N.º de pedido" inputMode="numeric" className="h-10 pl-9" />
          </label>
          <div className="sm:w-80">
            <Segmented label="Vista" value={tab} onChange={(v) => { setTab(v); setNumber(''); }}
              options={[{ value: 'active', label: 'Activos' }, { value: 'unpaid', label: 'Por cobrar' }, { value: 'history', label: 'Historial' }]} />
          </div>
        </div>
      </div>

      {tab === 'history' && !number && (
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="day" className="text-sm text-ink-2">Día</label>
          <Input id="day" type="date" value={day} onChange={(e) => setDay(e.target.value)} className="h-10 w-auto" />
        </div>
      )}

      <div className="mt-5">
        {error && <ErrorState message={error} onRetry={load} />}
        {!error && orders === null && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>}
        {!error && orders && orders.length === 0 && (
          <EmptyState icon={<Inbox className="size-5" />} title={number ? 'No hay un pedido con ese número' : tab === 'active' ? 'Sin pedidos activos' : tab === 'unpaid' ? 'No hay pagos pendientes' : 'Sin pedidos ese día'}>
            {tab === 'active' && !number && 'Los pedidos nuevos aparecen aquí al instante, con aviso sonoro.'}
          </EmptyState>
        )}
        {!error && orders && orders.length > 0 && (
          tab === 'active' && !number ? (
            <div className="flex gap-4 overflow-x-auto pb-2 xl:grid xl:grid-cols-[repeat(auto-fit,minmax(0,1fr))] xl:overflow-visible">
              {columns.map((c) => (
                <section key={c.status} className="w-[82vw] max-w-sm shrink-0 sm:w-80 xl:w-auto xl:max-w-none" aria-label={c.title}>
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-2">
                    {c.title} <span className="rounded-full bg-sunken px-2 text-xs tabular">{c.orders.length}</span>
                  </h2>
                  <div className="space-y-3">
                    {c.orders.map((o) => <OrderCard key={o.id} order={o} onOpen={() => open(o.id)} tz={restaurant.timezone} />)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {orders.map((o) => <OrderCard key={o.id} order={o} onOpen={() => open(o.id)} tz={restaurant.timezone} showStatus />)}
            </div>
          )
        )}
      </div>

      <OrderDrawer orderId={openId} onClose={() => open(null)} />
    </div>
  );
}

function OrderCard({ order: o, onOpen, tz, showStatus }: { order: AdminOrder; onOpen: () => void; tz: string; showStatus?: boolean }) {
  const isNew = o.status === 'received' && Date.now() - Date.parse(o.created_at) < 120000;
  const items = o.order_items.reduce((s, i) => s + i.quantity, 0);
  return (
    <button onClick={onOpen} className={cn('block w-full rounded-panel border bg-surface p-4 text-left transition-shadow duration-150 hover:shadow-md', o.status === 'received' ? 'border-ink' : 'border-line', isNew && 'ff-new')}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-semibold tabular">#{o.order_number}</p>
          <p className="text-xs text-ink-3">{formatTime(o.created_at, tz)} · {timeAgo(o.created_at)}</p>
        </div>
        <p className="font-semibold tabular">{formatMoney(o.total)}</p>
      </div>
      <p className="mt-2 truncate font-medium">{o.customer_name}</p>
      <p className="truncate text-sm text-ink-2">
        {items} {items === 1 ? 'producto' : 'productos'} · {o.order_items.slice(0, 2).map((i) => i.product_name).join(', ')}{o.order_items.length > 2 ? '…' : ''}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral">{o.fulfillment === 'delivery' ? <Bike className="size-3.5" /> : <Store className="size-3.5" />}{o.fulfillment === 'delivery' ? 'Domicilio' : 'Recoger'}</Badge>
        <Badge tone={PAYMENT_TONE[o.payment_status]} dot>
          {o.payment_status === 'pending' && o.payments?.proof_path ? 'Comprobante por revisar' : `Pago ${PAYMENT_STATUS_LABEL[o.payment_status].toLowerCase()}`}
        </Badge>
        {showStatus && <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>}
      </div>
    </button>
  );
}

function toInputDate(d: Date, tz: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** "2026-11-29" en la zona del restaurante → instante del inicio de ese día. */
function dayStart(value: string, tz: string): Date {
  const today = toInputDate(new Date(), tz);
  const diff = Math.round((Date.parse(today) - Date.parse(value)) / 86400000);
  return startOfDayInTz(tz, diff);
}
