import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, Clock, Copy, FileUp, Share2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatMoney } from '@shared/money.ts';
import { customerStatusText, isTerminal, ORDER_STATUS_LABEL, statusSteps } from '@shared/orderStatus.ts';
import { formatClabe, PROOF_MAX_BYTES } from '@shared/payments.ts';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/api';
import { formatTime } from '@/lib/dates';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { Button, Skeleton } from '@/components/ui';
import { ErrorState } from '@/components/ui/Controls';
import { getTracking, uploadProof, type Tracking } from './data';
import { useStore } from './store';
import { whatsappLink } from './contact';
import { WhatsAppIcon } from './MenuPage';

export function OrderPage() {
  const { token = '' } = useParams();
  const { state } = useLocation() as { state?: { justCreated?: boolean } };
  const { restaurant } = useStore();
  const [order, setOrder] = useState<Tracking | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setOrder(await getTracking(token));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [token]);

  useEffect(() => {
    window.scrollTo(0, 0);
    void refresh();
  }, [refresh]);

  // Seguimiento: se actualiza cada 12 s mientras el pedido sigue abierto y la pestaña está visible.
  useEffect(() => {
    if (!order || isTerminal(order.status)) return;
    const id = window.setInterval(() => document.visibilityState === 'visible' && void refresh(), 12000);
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [order, refresh]);

  useDocumentMeta(order ? `Pedido #${order.order_number} · ${restaurant.name}` : restaurant.name, { themeColor: restaurant.brand_color });

  if (error && order === undefined) return <ErrorState message={error} onRetry={refresh} />;
  if (order === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-4 pt-16" aria-busy="true">
        <Skeleton className="h-8 w-40" /><Skeleton className="h-24" /><Skeleton className="h-48" />
      </div>
    );
  }
  if (order === null) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <h1 className="font-display text-2xl">No encontramos este pedido</h1>
          <p className="mt-2 text-ink-2">Revisa que el enlace esté completo.</p>
          <Link to="../.." relative="path" className="mt-6 inline-block font-medium underline underline-offset-4">Ver el menú</Link>
        </div>
      </main>
    );
  }

  const steps = statusSteps(order.fulfillment);
  const current = steps.indexOf(order.status);
  const reached = (s: string) => order.history.find((h) => h.status === s)?.at;
  const summary = [
    `Hola, soy ${order.customer_name}. Mi pedido es el #${order.order_number}:`,
    ...order.items.map((i) => `• ${i.quantity}× ${i.name}${i.options.length ? ` (${i.options.map((o) => o.value).join(', ')})` : ''}${i.notes ? ` — ${i.notes}` : ''}`),
    `Total: ${formatMoney(order.total)} · ${order.fulfillment === 'pickup' ? 'Para recoger' : 'A domicilio'}`,
    `Pago por transferencia, concepto ${order.payment.reference}.`,
  ].join('\n');
  const wa = order.restaurant.whatsapp ? whatsappLink(order.restaurant.whatsapp, summary) : null;

  // Hora estimada: desde que el restaurante acepta (o empieza a preparar).
  const startAt = reached('preparing') ?? reached('accepted');
  const etaMinutes = order.restaurant.prep_time_minutes + (order.fulfillment === 'delivery' ? order.restaurant.delivery_time_minutes : 0);
  const eta = ['accepted', 'preparing', 'on_the_way'].includes(order.status) && startAt
    ? formatTime(new Date(Date.parse(startAt) + etaMinutes * 60000).toISOString(), restaurant.timezone)
    : null;

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `Pedido #${order.order_number}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Enlace copiado');
      }
    } catch {
      /* el usuario canceló */
    }
  };

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <header className="flex items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <Link to="../.." relative="path" className="flex h-11 items-center gap-1 rounded-full px-2 text-sm font-medium text-ink" aria-label="Volver al menú">
          <ArrowLeft className="size-5" /> Menú
        </Link>
        <button onClick={share} className="grid size-11 place-items-center rounded-full text-ink" aria-label="Compartir enlace del pedido">
          <Share2 className="size-5" />
        </button>
      </header>

      <section className="px-4 pt-2">
        {state?.justCreated && <p className="mb-2 text-sm font-medium text-success">¡Pedido enviado!</p>}
        <p className="text-sm text-ink-3">{order.restaurant.name} · {formatTime(order.created_at, restaurant.timezone)}</p>
        <h1 className="mt-1 font-display text-4xl font-semibold tabular">#{order.order_number}</h1>
        <p className="mt-2 text-[17px] text-ink" aria-live="polite">{customerStatusText(order.status, order.fulfillment)}</p>
        {eta && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
            <Clock className="size-4" /> {order.fulfillment === 'delivery' ? 'Llega' : 'Listo'} aprox. a las {eta}
          </p>
        )}
        {order.cancel_reason && <p className="mt-1 text-sm text-ink-2">Motivo: {order.cancel_reason}</p>}
      </section>

      {order.status !== 'cancelled' && (
        <ol className="mx-4 mt-6 grid gap-0" aria-label="Estado del pedido">
          {steps.map((s, i) => {
            const done = i <= current;
            const at = reached(s);
            return (
              <li key={s} className="relative flex gap-3 pb-5 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden className={cn('absolute top-6 left-[11px] h-full w-0.5', i < current ? 'bg-brand' : 'bg-line')} />}
                <span className={cn('relative grid size-6 shrink-0 place-items-center rounded-full border-2', done ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong bg-surface')}>
                  {done && <Check className="size-3.5" strokeWidth={3} />}
                </span>
                <span className="flex flex-1 justify-between text-[15px]">
                  <span className={done ? 'font-medium text-ink' : 'text-ink-3'}>{ORDER_STATUS_LABEL[s]}</span>
                  {at && <span className="text-sm text-ink-3 tabular">{formatTime(at, restaurant.timezone)}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <PaymentCard order={order} token={token} onChange={refresh} />

      <section className="mx-4 mt-6 rounded-panel border border-line bg-surface p-4">
        <h2 className="font-semibold">Tu pedido</h2>
        <ul className="mt-3 space-y-2.5">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-4 text-[15px]">
              <span className="min-w-0">
                <span className="font-medium tabular">{it.quantity}×</span> {it.name}
                {it.options.length > 0 && <span className="block text-sm text-ink-3">{it.options.map((o) => o.value).join(' · ')}</span>}
                {it.notes && <span className="block text-sm text-ink-3 italic">“{it.notes}”</span>}
                {it.promo_label && <span className="block text-xs font-semibold text-success">Promo {it.promo_label}</span>}
              </span>
              <span className="tabular">{formatMoney(it.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-[15px] text-ink-2">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular">{formatMoney(order.subtotal)}</dd></div>
          {order.fulfillment === 'delivery' && <div className="flex justify-between"><dt>Envío</dt><dd className="tabular">{order.delivery_fee ? formatMoney(order.delivery_fee) : 'Gratis'}</dd></div>}
          {order.discount > 0 && <div className="flex justify-between text-success"><dt>Cupón {order.coupon_code}</dt><dd className="tabular">−{formatMoney(order.discount)}</dd></div>}
          <div className="flex justify-between pt-1 text-lg font-semibold text-ink"><dt>Total</dt><dd className="tabular">{formatMoney(order.total)}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-ink-3">{order.fulfillment === 'pickup' ? 'Para recoger en el restaurante' : 'Envío a domicilio'} · Pago por transferencia</p>
      </section>

      {wa && (
        <div className="mx-4 mt-6">
          <a href={wa} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface font-medium text-ink">
            <WhatsAppIcon className="size-5" /> Enviar mi pedido por WhatsApp
          </a>
        </div>
      )}
      <p className="mx-4 mt-4 text-center text-xs text-ink-3">Guarda esta página para consultar tu pedido. Se actualiza sola.</p>
    </div>
  );
}

function PaymentCard({ order, token, onChange }: { order: Tracking; token: string; onChange: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  if (order.status === 'cancelled') return null;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > PROOF_MAX_BYTES) return void toast.error('El archivo pesa más de 5 MB.');
    setUploading(true);
    try {
      await uploadProof(token, file);
      toast.success('Comprobante enviado');
      await onChange();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  if (order.payment_status === 'approved' || order.payment_status === 'refunded') {
    return (
      <section className="mx-4 mt-6 flex items-center gap-3 rounded-panel bg-success-soft p-4 text-success">
        <CheckCircle2 className="size-6 shrink-0" />
        <div>
          <p className="font-semibold">{order.payment_status === 'approved' ? 'Pago confirmado' : 'Pago reembolsado'}</p>
          <p className="text-sm">{formatMoney(order.payment.amount)} · {order.payment.reference}</p>
        </div>
      </section>
    );
  }

  const picker = (
    <>
      <input ref={input} type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} aria-label="Subir comprobante" />
      <Button size="lg" block className="rounded-full" loading={uploading} onClick={() => input.current?.click()}>
        <FileUp className="size-5" /> {order.payment.proof_uploaded ? 'Enviar otro comprobante' : 'Subir comprobante'}
      </Button>
    </>
  );

  return (
    <section className="mx-4 mt-6 rounded-panel border border-line bg-surface p-4" aria-labelledby="pay-title">
      {order.payment_status === 'rejected' ? (
        <div className="mb-4 flex gap-3 rounded-control bg-danger-soft p-3 text-danger">
          <XCircle className="size-5 shrink-0" />
          <div>
            <p className="font-semibold">El restaurante no pudo confirmar tu pago</p>
            {order.payment.rejection_reason && <p className="text-sm">{order.payment.rejection_reason}</p>}
          </div>
        </div>
      ) : order.payment.proof_uploaded ? (
        <div className="mb-4 flex gap-3 rounded-control bg-sunken p-3 text-ink">
          <Clock className="size-5 shrink-0 text-ink-2" />
          <div>
            <p className="font-semibold">Recibimos tu comprobante</p>
            <p className="text-sm text-ink-2">El restaurante lo está revisando. Esta página se actualizará sola.</p>
          </div>
        </div>
      ) : null}

      <h2 id="pay-title" className="font-semibold">{order.payment.proof_uploaded && order.payment_status !== 'rejected' ? 'Datos de tu transferencia' : 'Paga por transferencia'}</h2>
      {order.bank ? (
        <dl className="mt-3 divide-y divide-line rounded-control border border-line">
          <CopyRow label="Monto" value={formatMoney(order.payment.amount)} copy={(order.payment.amount / 100).toFixed(2)} big />
          <CopyRow label="CLABE" value={formatClabe(order.bank.clabe)} copy={order.bank.clabe} mono />
          <CopyRow label="Concepto" value={order.payment.reference} copy={order.payment.reference} mono />
          <div className="px-3.5 py-2.5 text-sm">
            <dt className="text-ink-3">Banco · Titular</dt>
            <dd className="text-ink">{order.bank.bank_name} · {order.bank.account_holder}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-2 text-sm text-ink-2">El restaurante te compartirá sus datos bancarios.</p>
      )}
      {order.bank?.instructions && <p className="mt-3 text-sm text-ink-2">{order.bank.instructions}</p>}
      <p className="mt-3 text-sm text-ink-2">Escribe el concepto tal cual para que identifiquen tu pago. Después sube la captura o el PDF del comprobante.</p>
      <div className="mt-4">{picker}</div>
    </section>
  );
}

function CopyRow({ label, value, copy, mono, big }: { label: string; value: string; copy: string; mono?: boolean; big?: boolean }) {
  const [done, setDone] = useState(false);
  const doCopy = async () => {
    try {
      await navigator.clipboard.writeText(copy);
      setDone(true);
      window.setTimeout(() => setDone(false), 1600);
    } catch {
      toast.error('No se pudo copiar. Mantén presionado para seleccionar.');
    }
  };
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <div className="min-w-0">
        <dt className="text-sm text-ink-3">{label}</dt>
        <dd className={cn('text-ink select-all', mono && 'font-mono tracking-tight', big ? 'text-xl font-semibold tabular' : 'text-[15px]')}>{value}</dd>
      </div>
      <button onClick={doCopy} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-3 text-sm font-medium text-ink" aria-label={`Copiar ${label}`}>
        {done ? <Check className="size-4 text-success" /> : <Copy className="size-4" />} {done ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}
