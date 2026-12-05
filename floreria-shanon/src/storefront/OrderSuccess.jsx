import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Check, CheckCircle2, Clock3, Flower2, Store, Truck, XCircle } from 'lucide-react';
import { Button, cx } from '../components/ui';
import { api } from '../lib/api';
import { money } from '../lib/money';
import { FULFILLMENT, paymentSummary } from '../lib/payments';
import { addressText, lineNote } from '../lib/whatsapp';
import TransferPayment, { VerifiedBadge } from './TransferPayment';
import { deliveryText } from '../lib/delivery';

/** Pasos que ve el cliente (recoger en tienda / a domicilio). */
function stepsFor(fulfillment) {
  return [
    { id: 'received', label: 'Recibido', icon: Clock3, match: ['received', 'accepted'] },
    { id: 'preparing', label: 'En preparación', icon: Flower2, match: ['preparing'] },
    fulfillment === 'delivery'
      ? { id: 'on_the_way', label: 'En camino', icon: Truck, match: ['ready', 'on_the_way'] }
      : { id: 'ready', label: 'Listo para recoger', icon: Store, match: ['ready'] },
    { id: 'delivered', label: 'Entregado', icon: Check, match: ['delivered'] },
  ];
}

/** Estatus del pedido en vivo (se actualiza solo cada 15 s y al volver a la página). */
function useTracking(token) {
  const [info, setInfo] = useState(null);
  const refresh = useCallback(async () => {
    if (!token || !api.trackOrder) return;
    try {
      const t = await api.trackOrder(token);
      if (t) setInfo(t);
    } catch {
      /* sin conexión: se reintenta en el siguiente ciclo */
    }
  }, [token]);
  useEffect(() => {
    refresh();
    const t = window.setInterval(refresh, 15_000);
    const onVis = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [refresh]);
  return info;
}

function OrderTracker({ order, info, restaurant }) {
  const status = info?.status ?? 'received';
  if (status === 'cancelled') {
    return (
      <div className="flex items-start gap-3 rounded-card bg-danger-soft p-4 text-sm text-danger">
        <XCircle className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-bold">Pedido cancelado</p>
          {info?.cancel_reason && <p className="mt-0.5">{info.cancel_reason}</p>}
        </div>
      </div>
    );
  }
  const steps = stepsFor(order.fulfillment);
  const current = Math.max(0, steps.findIndex((s) => s.match.includes(status)));
  return (
    <section className="rounded-card bg-surface p-4 ring-1 ring-line" aria-label="Estatus del pedido">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">Estatus de tu pedido</h2>
        <span className="flex items-center gap-1.5 text-xs text-ink-3">
          <span className="size-2 animate-pulse rounded-full bg-success" /> En vivo
        </span>
      </div>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => {
          const done = i < current || status === 'delivered';
          const active = i === current && status !== 'delivered';
          return (
            <li key={s.id} className="flex items-center gap-3">
              <span
                className={cx(
                  'grid size-9 shrink-0 place-items-center rounded-full',
                  done ? 'bg-success text-white' : active ? 'bg-brand text-brand-ink' : 'bg-sunken text-ink-3',
                )}
              >
                {done ? <Check className="size-4" /> : <s.icon className="size-4" />}
              </span>
              <span className={cx('text-sm', active ? 'font-bold' : done ? 'font-medium' : 'text-ink-3')}>{s.label}</span>
              {active && <span className="ml-auto text-xs text-ink-3">ahora</span>}
            </li>
          );
        })}
      </ol>
      {status !== 'delivered' && (
        <p className="mt-4 border-t border-line pt-3 text-xs text-ink-2">
          {order.fulfillment === 'pickup' ? 'Recoges' : 'Entrega'}: <strong className="text-ink">{deliveryText(order, { hours: restaurant.hours, timezone: restaurant.timezone })}</strong>. Esta página se actualiza sola.
        </p>
      )}
    </section>
  );
}

export default function OrderSuccess({ placed, restaurant: r, hours, bank, onVerified, onBack }) {
  const restaurant = { ...r, hours };
  const { order, access, verified, tracking_key } = placed;
  const mustPay = order.payment_method === 'transfer' && !verified;
  const info = useTracking(mustPay ? null : access?.public_token);
  const delivered = info?.status === 'delivered';
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-10" style={restaurant.brand_color ? { '--brand': restaurant.brand_color } : undefined}>
      {mustPay ? (
        <>
          <div className="animate-pop text-center">
            <Clock3 className="mx-auto size-14 text-warning" strokeWidth={1.75} />
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Pedido #{order.order_number} apartado</h1>
            <p className="mt-2 text-ink-2">Falta tu pago. En cuanto se confirme la transferencia, tu pedido llega al taller de {restaurant.name}.</p>
          </div>
          <div className="mt-6">
            {access?.order_id ? (
              <TransferPayment order={order} access={access} bank={bank} restaurant={restaurant} onVerified={onVerified} />
            ) : (
              <p className="rounded-card bg-warning-soft p-4 text-sm text-warning">No pudimos cargar los datos de pago. Vuelve a abrir la página.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="animate-pop text-center">
            <CheckCircle2 className="mx-auto size-16 text-success" strokeWidth={1.75} />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
              {delivered ? `¡Gracias! Pedido #${order.order_number} entregado 💐` : `¡Pedido #${order.order_number} recibido! 💐`}
            </h1>
            <p className="mt-2 text-ink-2">
              {verified ? `${restaurant.name} ya recibió tu pedido y tu pago.` : `${restaurant.name} ya recibió tu pedido.`}{' '}
              {order.fulfillment === 'pickup' && !delivered ? 'Te esperamos en la florería en el horario que elegiste.' : ''}
            </p>
          </div>
          {verified && (
            <div className="mt-5">
              <VerifiedBadge trackingKey={tracking_key} />
            </div>
          )}
          <div className="mt-5">
            <OrderTracker order={order} info={info} restaurant={restaurant} />
          </div>
        </>
      )}

      <section className="mt-8 rounded-card bg-surface p-4 ring-1 ring-line">
        <h2 className="font-bold">Resumen</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-3">
              <span>
                <span className="font-semibold">
                  {i.quantity}× {i.product_name}
                </span>
                {lineNote(i) && <span className="block text-xs text-ink-2">{lineNote(i)}</span>}
              </span>
              <span className="tabular shrink-0">{money(i.line_total)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          <div className="flex justify-between text-ink-2">
            <span>Subtotal</span>
            <span className="tabular">{money(order.subtotal)}</span>
          </div>
          {order.fulfillment === 'delivery' && (
            <div className="flex justify-between text-ink-2">
              <span>Envío</span>
              <span className="tabular">{order.delivery_fee ? money(order.delivery_fee) : 'Gratis'}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold">
            <span>Total</span>
            <span className="tabular">{money(order.total)}</span>
          </div>
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-ink-2">Entrega</dt>
            <dd className="text-right font-medium">{FULFILLMENT[order.fulfillment].label}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="flex items-center gap-1 text-ink-2">
              <CalendarDays className="size-3.5" /> Fecha y horario
            </dt>
            <dd className="text-right font-medium">{deliveryText(order, restaurant)}</dd>
          </div>
          {order.recipient_name && (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-2">{order.fulfillment === 'pickup' ? 'Recoge' : 'Recibe'}</dt>
              <dd className="text-right font-medium">
                {order.recipient_name} · {order.recipient_phone}
                {order.is_surprise && <span className="block text-xs text-brand">🎁 Sorpresa: no le llamaremos</span>}
              </dd>
            </div>
          )}
          {order.card_message && (
            <div className="rounded-xl bg-brand-soft p-3 text-center">
              <dt className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">Tarjeta</dt>
              <dd className="mt-1 font-medium italic">“{order.card_message}”</dd>
            </div>
          )}
          {order.address && (
            <div className="flex justify-between gap-3">
              <dt className="text-ink-2">Dirección</dt>
              <dd className="text-right font-medium">{addressText(order.address)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="text-ink-2">Pago</dt>
            <dd className="text-right font-medium">{paymentSummary(order)}</dd>
          </div>
        </dl>
      </section>

      <Button variant={delivered ? 'primary' : 'ghost'} block className="mt-6" onClick={onBack}>
        {delivered ? 'Hacer otro pedido' : 'Volver al catálogo'}
      </Button>
    </main>
  );
}
