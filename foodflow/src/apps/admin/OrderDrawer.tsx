import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, MapPin, Phone, Printer, RotateCcw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatMoney } from '@shared/money.ts';
import { canTransition, nextStatus, ORDER_STATUS_LABEL } from '@shared/orderStatus.ts';
import { blockedByPayment, PAYMENT_STATUS_LABEL } from '@shared/payments.ts';
import { errorMessage } from '@/lib/api';
import { formatDateTime, formatTime } from '@/lib/dates';
import { storeUrl } from '@/lib/env';
import { getSupabase } from '@/lib/supabase';
import { Badge, Button, Confirm, Input, Sheet, Skeleton } from '@/components/ui';
import { whatsappLink } from '@/apps/storefront/contact';
import { WhatsAppIcon } from '@/apps/storefront/MenuPage';
import { useRestaurant } from './context';
import { customerMessage, fetchOrder, nextActionLabel, type AdminOrder } from './orders';
import { printOrder } from './print';
import { PAYMENT_TONE, STATUS_TONE } from './OrdersPage';

export function OrderDrawer({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { restaurant, ordersVersion, bumpOrders, isManager } = useRestaurant();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tracking, setTracking] = useState('');
  const [dialog, setDialog] = useState<'cancel' | 'reject' | 'refund' | null>(null);

  const load = useCallback(async () => {
    if (!orderId) return;
    try {
      const o = await fetchOrder(orderId);
      setOrder(o);
      if (o?.payments?.proof_path) {
        const { data } = await getSupabase().storage.from('payment-proofs').createSignedUrl(o.payments.proof_path, 600);
        setProofUrl(data?.signedUrl ?? null);
      } else setProofUrl(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }, [orderId]);

  useEffect(() => {
    setOrder(null);
    setTracking('');
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load, ordersVersion]);

  const run = async (label: string, fn: () => PromiseLike<{ error: unknown }>, success: string) => {
    setBusy(label);
    try {
      const { error } = await fn();
      if (error) throw error;
      toast.success(success);
      bumpOrders();
      await load();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const db = getSupabase();
  const setStatus = (status: string, note?: string) =>
    run(status, () => db.rpc('update_order_status', { p_order_id: orderId, p_status: status, p_note: note ?? null }), `Pedido: ${ORDER_STATUS_LABEL[status as keyof typeof ORDER_STATUS_LABEL]}`);
  const review = (status: string, note?: string) =>
    run(status, () => db.rpc('review_payment', { p_order_id: orderId, p_status: status, p_tracking_key: tracking || null, p_note: note ?? null }),
      status === 'approved' ? 'Pago confirmado' : status === 'rejected' ? 'Pago rechazado; el cliente verá el motivo' : 'Reembolso registrado');

  const o = order;
  const tz = restaurant.timezone;
  const next = o ? nextStatus(o.status, o.fulfillment) : null;
  const nextLabel = o ? nextActionLabel(o.status, o.fulfillment) : null;
  const gated = o && next ? blockedByPayment(next, o.payment_status) : false;
  const base = storeUrl(restaurant);
  const trackingUrl = o && base ? `${base}/pedido/${o.public_token}` : '';

  return (
    <>
      <Sheet
        open={!!orderId}
        onClose={onClose}
        variant="side"
        title={o ? `Pedido #${o.order_number}` : 'Pedido'}
        footer={o && (o.status !== 'delivered' && o.status !== 'cancelled') ? (
          <div className="space-y-2">
            {gated && <p className="text-sm text-warning">Confirma el pago antes de empezar a preparar.</p>}
            <div className="flex gap-2">
              {canTransition(o.status, 'cancelled', o.fulfillment) && (
                <Button variant="secondary" size="lg" onClick={() => setDialog('cancel')}>Cancelar</Button>
              )}
              {next && nextLabel && (
                <Button size="lg" block loading={busy === next} disabled={gated} onClick={() => setStatus(next)}>{nextLabel}</Button>
              )}
            </div>
          </div>
        ) : undefined}
      >
        {!o ? (
          <div className="space-y-3 p-5"><Skeleton className="h-6 w-40" /><Skeleton className="h-28" /><Skeleton className="h-40" /></div>
        ) : (
          <div className="divide-y divide-line">
            <section className="flex flex-wrap items-center gap-2 px-5 py-4">
              <Badge tone={STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
              <Badge tone={PAYMENT_TONE[o.payment_status]} dot>Pago {PAYMENT_STATUS_LABEL[o.payment_status].toLowerCase()}</Badge>
              <span className="text-sm text-ink-3">{formatDateTime(o.created_at, tz)}</span>
              <button onClick={() => printOrder(o, restaurant)} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-medium hover:bg-sunken">
                <Printer className="size-4" /> Imprimir comanda
              </button>
            </section>

            <section className="px-5 py-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Cliente</h3>
              <p className="mt-1 text-[15px] font-medium">{o.customer_name}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`tel:${o.customer_phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-medium"><Phone className="size-4" /> {o.customer_phone}</a>
                <a href={whatsappLink(o.customer_phone, customerMessage(o, restaurant.name, trackingUrl))} target="_blank" rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-medium"><WhatsAppIcon className="size-4" /> Avisar por WhatsApp</a>
              </div>
              <p className="mt-3 text-sm text-ink-2">{o.fulfillment === 'pickup' ? 'Recoge en el restaurante' : 'Envío a domicilio'}</p>
              {o.addresses && (
                <a className="mt-1 flex gap-2 text-sm text-ink" target="_blank" rel="noreferrer"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.addresses.street}, ${o.addresses.neighborhood}, ${o.addresses.city || restaurant.city || ''}`)}`}>
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ink-3" />
                  <span>{o.addresses.street}, {o.addresses.neighborhood}{o.addresses.postal_code ? `, C.P. ${o.addresses.postal_code}` : ''}
                    {o.addresses.references && <span className="block text-ink-2">{o.addresses.references}</span>}</span>
                </a>
              )}
              {o.notes && <p className="mt-3 rounded-control bg-warning-soft px-3 py-2 text-sm text-warning">“{o.notes}”</p>}
            </section>

            <section className="px-5 py-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Productos</h3>
              <ul className="mt-2 space-y-3">
                {o.order_items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[15px]"><span className="font-semibold tabular">{i.quantity}×</span> {i.product_name}</p>
                      {i.order_item_options.length > 0 && <p className="text-sm text-ink-2">{i.order_item_options.map((x) => x.value_name).join(' · ')}</p>}
                      {i.removed_ingredients.length > 0 && <p className="text-sm text-ink-2">Sin {i.removed_ingredients.join(', ').toLowerCase()}</p>}
                      {i.notes && <p className="text-sm font-medium text-warning">“{i.notes}”</p>}
                      {i.promo_label && <p className="text-xs font-semibold text-success">Promo {i.promo_label}</p>}
                    </div>
                    <span className="text-sm tabular">{formatMoney(i.line_total)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-ink-2">
                <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular">{formatMoney(o.subtotal)}</dd></div>
                {o.delivery_fee > 0 && <div className="flex justify-between"><dt>Envío</dt><dd className="tabular">{formatMoney(o.delivery_fee)}</dd></div>}
                {o.discount > 0 && <div className="flex justify-between"><dt>Cupón {o.coupon_code}</dt><dd className="tabular">−{formatMoney(o.discount)}</dd></div>}
                <div className="flex justify-between pt-1 text-base font-semibold text-ink"><dt>Total</dt><dd className="tabular">{formatMoney(o.total)}</dd></div>
              </dl>
            </section>

            {o.payments && (
              <section className="px-5 py-4">
                <h3 className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Pago por transferencia</h3>
                <dl className="mt-2 grid grid-cols-2 gap-y-1.5 text-sm">
                  <dt className="text-ink-3">Concepto</dt><dd className="font-mono">{o.payments.reference}</dd>
                  <dt className="text-ink-3">Monto</dt><dd className="font-semibold tabular">{formatMoney(o.payments.amount)}</dd>
                  {o.payments.tracking_key && <><dt className="text-ink-3">Clave de rastreo</dt><dd className="font-mono">{o.payments.tracking_key}</dd></>}
                  {o.payments.reviewed_at && <><dt className="text-ink-3">Revisado</dt><dd>{formatDateTime(o.payments.reviewed_at, tz)}</dd></>}
                </dl>
                {o.payments.rejection_reason && o.payment_status === 'rejected' && <p className="mt-2 text-sm text-danger">Rechazado: {o.payments.rejection_reason}</p>}

                {proofUrl ? (
                  <div className="mt-3">
                    {o.payments.proof_path?.endsWith('.pdf') ? (
                      <a href={proofUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-control border border-line-strong px-3 text-sm font-medium"><FileText className="size-4" /> Ver comprobante (PDF)</a>
                    ) : (
                      <a href={proofUrl} target="_blank" rel="noreferrer" className="block">
                        <img src={proofUrl} alt="Comprobante de transferencia" className="max-h-80 w-full rounded-control border border-line bg-sunken object-contain" />
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-ink-3"><ExternalLink className="size-3" /> Abrir en grande</span>
                      </a>
                    )}
                    <p className="mt-1 text-xs text-ink-3">Recibido {o.payments.proof_uploaded_at && formatTime(o.payments.proof_uploaded_at, tz)} · envío {o.payments.proof_uploads} de 5</p>
                  </div>
                ) : (o.payment_status === 'pending' && (
                  <p className="mt-3 rounded-control bg-sunken px-3 py-2 text-sm text-ink-2">El cliente aún no sube su comprobante. Puedes confirmar el pago si ya lo ves en tu banca.</p>
                ))}

                {(o.payment_status === 'pending' || o.payment_status === 'rejected') && o.status !== 'cancelled' && (
                  <div className="mt-4 space-y-2 rounded-control border border-line p-3">
                    <p className="text-sm font-medium">Verifica en tu banca que llegó {formatMoney(o.payments.amount)} con el concepto {o.payments.reference}.</p>
                    <Input value={tracking} onChange={(e) => setTracking(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 30))}
                      placeholder="Clave de rastreo SPEI (opcional)" aria-label="Clave de rastreo SPEI" className="font-mono" />
                    <div className="flex gap-2">
                      {o.payment_status === 'pending' && (
                        <Button variant="secondary" onClick={() => setDialog('reject')}><XCircle className="size-4" /> Rechazar</Button>
                      )}
                      <Button block loading={busy === 'approved'} onClick={() => review('approved')}><CheckCircle2 className="size-4" /> Confirmar pago</Button>
                    </div>
                  </div>
                )}
                {o.payment_status === 'approved' && isManager && (
                  <button onClick={() => setDialog('refund')} className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><RotateCcw className="size-4" /> Registrar reembolso</button>
                )}
              </section>
            )}

            <section className="px-5 py-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-3 uppercase">Historial</h3>
              <ol className="mt-2 space-y-1.5 text-sm">
                {o.order_status_history.map((h, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>{ORDER_STATUS_LABEL[h.to_status]}{h.note && <span className="text-ink-2"> · {h.note}</span>}</span>
                    <span className="text-ink-3 tabular">{formatTime(h.created_at, tz)}</span>
                  </li>
                ))}
              </ol>
              {trackingUrl && (
                <a href={trackingUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-ink-2 underline-offset-4 hover:underline">
                  <ExternalLink className="size-3.5" /> Ver lo que ve el cliente
                </a>
              )}
            </section>
          </div>
        )}
      </Sheet>

      <Confirm open={dialog === 'cancel'} onClose={() => setDialog(null)} title="Cancelar pedido" confirmLabel="Cancelar pedido" danger
        reason={{ label: 'Motivo (lo verá el cliente)', placeholder: 'Ej. se nos terminó el producto' }}
        onConfirm={(r) => setStatus('cancelled', r || undefined)}>
        {o?.payment_status === 'approved' ? 'El pago ya estaba confirmado: después registra el reembolso.' : 'El cliente verá el pedido como cancelado.'}
      </Confirm>
      <Confirm open={dialog === 'reject'} onClose={() => setDialog(null)} title="Rechazar pago" confirmLabel="Rechazar pago" danger
        reason={{ label: 'Motivo (lo verá el cliente)', required: true, placeholder: 'Ej. no vemos la transferencia; el monto no coincide' }}
        onConfirm={(r) => review('rejected', r)}>
        El cliente podrá enviar un comprobante nuevo.
      </Confirm>
      <Confirm open={dialog === 'refund'} onClose={() => setDialog(null)} title="Registrar reembolso" confirmLabel="Registrar reembolso"
        reason={{ label: 'Nota', placeholder: 'Ej. se devolvió por transferencia el 29/11' }}
        onConfirm={(r) => review('refunded', r || undefined)}>
        Registra aquí el reembolso después de hacer la transferencia de regreso al cliente.
      </Confirm>
    </>
  );
}
