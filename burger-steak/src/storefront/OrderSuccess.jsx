import { CheckCircle2, Clock3 } from 'lucide-react';
import { Button } from '../components/ui';
import { money } from '../lib/money';
import { FULFILLMENT, paymentSummary } from '../lib/payments';
import { addressText, lineNote, openExternal } from '../lib/whatsapp';
import { WhatsAppGlyph } from './CheckoutSheet';
import { InstallBanner } from '../components/install';
import TransferPayment, { VerifiedBadge } from './TransferPayment';

export default function OrderSuccess({ placed, restaurant, bank, onVerified, onBack }) {
  const { order, waUrl, access, verified, tracking_key } = placed;
  const eta = order.fulfillment === 'delivery' ? restaurant.delivery_time_minutes : restaurant.prep_time_minutes;
  const mustPay = order.payment_method === 'transfer' && !verified;
  return (
    <main className="mx-auto min-h-dvh max-w-lg px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-10" style={restaurant.brand_color ? { '--brand': restaurant.brand_color } : undefined}>
      {mustPay ? (
        <>
          <div className="animate-pop text-center">
            <Clock3 className="mx-auto size-14 text-warning" strokeWidth={1.75} />
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Pedido #{order.order_number} apartado</h1>
            <p className="mt-2 text-ink-2">Falta tu pago. En cuanto se confirme la transferencia, tu pedido llega a la cocina de {restaurant.name}.</p>
          </div>
          <div className="mt-6">
            {access?.order_id ? (
              <TransferPayment order={order} access={access} bank={bank} restaurant={restaurant} onVerified={onVerified} />
            ) : (
              <p className="rounded-card bg-warning-soft p-4 text-sm text-warning">Envía tu comprobante por WhatsApp para que el restaurante confirme tu pago.</p>
            )}
          </div>
          <Button variant="ghost" size="sm" block className="mt-3" onClick={() => openExternal(waUrl)}>
            <WhatsAppGlyph className="size-4" /> ¿Dudas? Escríbenos por WhatsApp
          </Button>
        </>
      ) : (
        <>
          <div className="animate-pop text-center">
            <CheckCircle2 className="mx-auto size-16 text-success" strokeWidth={1.75} />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
              {verified ? `¡Pago confirmado! Pedido #${order.order_number} en la sucursal` : `¡Pedido #${order.order_number} registrado!`}
            </h1>
            <p className="mt-2 text-ink-2">
              {verified
                ? `${restaurant.name} ya recibió tu pedido y tu pago. Tiempo estimado: ~${eta} min.`
                : `Envía el mensaje que se abrió en WhatsApp para confirmarlo con ${restaurant.name}. Tiempo estimado: ~${eta} min.`}
            </p>
          </div>
          {verified && (
            <div className="mt-5">
              <VerifiedBadge trackingKey={tracking_key} />
            </div>
          )}

          <div className="mt-6 space-y-2">
            <Button size="lg" variant="whatsapp" block onClick={() => openExternal(waUrl)}>
              <WhatsAppGlyph className="size-5" />
              {verified ? 'Avisar por WhatsApp (opcional)' : 'Abrir WhatsApp de nuevo'}
            </Button>
            {!verified && <p className="text-center text-xs text-ink-3">¿No se abrió? Toca el botón de arriba.</p>}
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

      <InstallBanner target="store" className="mt-6" />

      <Button variant="ghost" block className="mt-6" onClick={onBack}>
        Volver al menú
      </Button>
    </main>
  );
}
