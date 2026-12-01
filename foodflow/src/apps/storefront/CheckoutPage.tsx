import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bike, Landmark, Store } from 'lucide-react';
import { toast } from 'sonner';
import { describeOpenStatus } from '@shared/hours.ts';
import { formatMoney } from '@shared/money.ts';
import { addressSchema, customerSchema } from '@shared/schemas.ts';
import type { Coupon, FulfillmentType } from '@shared/types.ts';
import { errorMessage } from '@/lib/api';
import { readJSON, writeJSON } from '@/lib/storage';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { Button, Field, Input, Textarea } from '@/components/ui';
import { Segmented } from '@/components/ui/Controls';
import { checkCoupon, createOrder } from './data';
import { useCart } from './cart';
import { useOrderQuote, useStore } from './store';

interface SavedCustomer {
  name: string;
  phone: string;
  street: string;
  neighborhood: string;
  postal_code: string;
  references: string;
}

const EMPTY: SavedCustomer = { name: '', phone: '', street: '', neighborhood: '', postal_code: '', references: '' };

/** Llave de idempotencia por intento de compra: si se reintenta (doble toque, red lenta) no se duplica el pedido. */
function attemptKey(slug: string): string {
  const k = `ff:attempt:${slug}`;
  let v = sessionStorage.getItem(k);
  if (!v) sessionStorage.setItem(k, (v = crypto.randomUUID()));
  return v;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { restaurant, canOrder, status } = useStore();
  const cart = useCart();
  const [fulfillment, setFulfillment] = useState<FulfillmentType>(restaurant.pickup_enabled ? 'pickup' : 'delivery');
  const [form, setForm] = useState<SavedCustomer>(() => ({ ...EMPTY, ...readJSON<Partial<SavedCustomer>>('ff:customer', {}) }));
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useDocumentMeta(`Finalizar pedido · ${restaurant.name}`, { themeColor: restaurant.brand_color });
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const quote = useOrderQuote(fulfillment, coupon);
  const quoteNoCoupon = useOrderQuote(fulfillment, null);
  const couponError = coupon && !quote.ok && quote.error.code.startsWith('COUPON') ? quote.error.message : null;
  const shown = couponError ? quoteNoCoupon : quote;

  const set = (k: keyof SavedCustomer) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: '' }));
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponBusy(true);
    try {
      const c = await checkCoupon(restaurant.slug, code);
      if (!c) toast.error('Ese cupón no existe.');
      else setCoupon(c);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setCouponBusy(false);
    }
  };

  const deliveryHint = useMemo(() => {
    if (!restaurant.delivery_enabled) return null;
    if (restaurant.free_delivery_from) return `Envío gratis desde ${formatMoney(restaurant.free_delivery_from)}`;
    return restaurant.delivery_area_note;
  }, [restaurant]);

  if (cart.lines.length === 0 && !submitting) return <Navigate to=".." relative="path" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    const c = customerSchema.safeParse({ name: form.name, phone: form.phone });
    if (!c.success) for (const i of c.error.issues) found[String(i.path[0])] = i.message;
    if (fulfillment === 'delivery') {
      const a = addressSchema.safeParse(form);
      if (!a.success) for (const i of a.error.issues) found[String(i.path[0])] = i.message;
    }
    setErrors(found);
    if (Object.keys(found).length) {
      // Tras pintar los errores, lleva al primer campo con problema.
      window.setTimeout(() => {
        const el = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el?.focus({ preventScroll: true });
      }, 0);
      return;
    }
    if (!shown.ok) {
      toast.error(shown.error.message);
      return;
    }

    setSubmitting(true);
    writeJSON('ff:customer', form);
    try {
      const created = await createOrder({
        restaurant_slug: restaurant.slug,
        idempotency_key: attemptKey(restaurant.slug),
        fulfillment,
        payment_method: 'transfer',
        customer: { name: form.name, phone: form.phone },
        address: fulfillment === 'delivery'
          ? { street: form.street, neighborhood: form.neighborhood, postal_code: form.postal_code, references: form.references, city: restaurant.city ?? '' }
          : null,
        coupon_code: coupon && !couponError ? coupon.code : null,
        notes: notes.trim() || null,
        items: cart.lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity, option_value_ids: l.option_value_ids, notes: l.notes || null })),
      });
      sessionStorage.removeItem(`ff:attempt:${restaurant.slug}`);
      const recent = readJSON<Array<{ token: string; number: number; at: string }>>(`ff:orders:${restaurant.slug}`, []);
      writeJSON(`ff:orders:${restaurant.slug}`, [{ token: created.public_token, number: created.order_number, at: new Date().toISOString() }, ...recent].slice(0, 10));
      writeJSON(`ff:last:${restaurant.slug}`, cart.lines.map(({ product_id, quantity, option_value_ids, notes }) => ({ product_id, quantity, option_value_ids, notes })));
      cart.clear();
      navigate(`../pedido/${created.public_token}`, { relative: 'path', replace: true, state: { justCreated: true } });
    } catch (err) {
      toast.error(errorMessage(err), { duration: 6000 });
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-2xl pb-36">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-canvas/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur">
        <Link to=".." relative="path" className="grid size-11 place-items-center rounded-full text-ink" aria-label="Volver al menú">
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="py-3.5 text-base font-semibold">Finalizar pedido</h1>
      </header>

      {!canOrder && (
        <p className="mx-4 mt-4 rounded-control bg-warning-soft px-4 py-3 text-sm text-warning" role="status">
          {restaurant.accepting_orders ? describeOpenStatus(status) : 'El restaurante pausó los pedidos en línea por un momento.'}. Podrás enviar tu pedido cuando abra.
        </p>
      )}

      <Section title="¿Cómo lo quieres?">
        {restaurant.pickup_enabled && restaurant.delivery_enabled ? (
          <Segmented
            label="Tipo de entrega"
            value={fulfillment}
            onChange={setFulfillment}
            options={[
              { value: 'pickup', label: <><Store className="size-4" /> Recoger</> },
              { value: 'delivery', label: <><Bike className="size-4" /> A domicilio</> },
            ]}
          />
        ) : (
          <p className="flex items-center gap-2 text-[15px] text-ink">
            {restaurant.pickup_enabled ? <><Store className="size-4" /> Para recoger en el restaurante</> : <><Bike className="size-4" /> Envío a domicilio</>}
          </p>
        )}
        <p className="mt-2 text-sm text-ink-3">
          {fulfillment === 'pickup'
            ? `Listo en unos ${restaurant.prep_time_minutes} min después de confirmar tu pago.${restaurant.address_line ? ` ${restaurant.address_line}.` : ''}`
            : `Llega en unos ${restaurant.delivery_time_minutes} min. ${deliveryHint ?? ''}`}
        </p>
      </Section>

      <Section title="Tus datos">
        <div className="space-y-4">
          <Field label="Nombre" error={errors.name}>
            {(p) => <Input {...p} value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} />}
          </Field>
          <Field label="Teléfono (WhatsApp)" error={errors.phone} hint="Para avisarte sobre tu pedido.">
            {(p) => <Input {...p} value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />}
          </Field>
        </div>
      </Section>

      {fulfillment === 'delivery' && (
        <Section title="Dirección de entrega">
          <div className="space-y-4">
            <Field label="Calle y número" error={errors.street}>
              {(p) => <Input {...p} value={form.street} onChange={set('street')} autoComplete="street-address" maxLength={160} />}
            </Field>
            <div className="grid grid-cols-[1fr_8rem] gap-3">
              <Field label="Colonia" error={errors.neighborhood}>
                {(p) => <Input {...p} value={form.neighborhood} onChange={set('neighborhood')} maxLength={120} />}
              </Field>
              <Field label="C.P." error={errors.postal_code}>
                {(p) => <Input {...p} value={form.postal_code} onChange={set('postal_code')} inputMode="numeric" autoComplete="postal-code" maxLength={5} />}
              </Field>
            </div>
            <Field label="Referencias" error={errors.references} hint="Color de la casa, entre qué calles, etc.">
              {(p) => <Textarea {...p} value={form.references} onChange={set('references')} rows={2} maxLength={300} className="min-h-0" />}
            </Field>
          </div>
        </Section>
      )}

      <Section title="Comentarios para el restaurante">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={500} className="min-h-0" placeholder="Opcional" aria-label="Comentarios" />
      </Section>

      <Section title="Cupón">
        {coupon ? (
          <div className="flex items-center justify-between rounded-control border border-line bg-surface px-4 py-3">
            <div>
              <p className="font-mono text-sm font-semibold">{coupon.code}</p>
              <p className={couponError ? 'text-sm text-danger' : 'text-sm text-success'}>{couponError ?? 'Cupón aplicado'}</p>
            </div>
            <button type="button" onClick={() => { setCoupon(null); setCouponInput(''); }} className="text-sm font-medium text-ink-2 underline-offset-4 hover:underline">Quitar</button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Input value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} placeholder="Código" aria-label="Código de cupón" maxLength={32} className="uppercase"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(); } }} />
            <Button type="button" variant="secondary" size="lg" loading={couponBusy} onClick={applyCoupon} disabled={!couponInput.trim()}>Aplicar</Button>
          </div>
        )}
      </Section>

      <Section title="Pago">
        <div className="flex gap-3 rounded-control border-2 border-brand bg-brand-soft/40 px-4 py-3.5">
          <Landmark className="mt-0.5 size-5 shrink-0 text-brand" />
          <div>
            <p className="font-medium text-ink">Transferencia bancaria (SPEI)</p>
            <p className="mt-0.5 text-sm text-ink-2">Al confirmar verás la cuenta del restaurante. Transfiere el total y sube tu comprobante; el restaurante lo confirma y empieza a preparar.</p>
          </div>
        </div>
      </Section>

      <Section title="Resumen">
        {shown.ok ? (
          <>
            <ul className="space-y-2.5">
              {shown.value.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-4 text-[15px]">
                  <span className="min-w-0 text-ink">
                    <span className="font-medium tabular">{l.quantity}×</span> {l.product_name}
                    {l.options.length > 0 && <span className="block text-sm text-ink-3">{l.options.map((o) => o.value_name).join(' · ')}</span>}
                    {l.notes && <span className="block text-sm text-ink-3 italic">“{l.notes}”</span>}
                  </span>
                  <span className="text-ink tabular">{formatMoney(l.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-3 text-[15px]">
              {shown.value.promo_savings > 0 && <Row label="Promociones" value={`−${formatMoney(shown.value.promo_savings)}`} tone="success" />}
              <Row label="Subtotal" value={formatMoney(shown.value.subtotal)} />
              {fulfillment === 'delivery' && <Row label="Envío" value={shown.value.delivery_fee ? formatMoney(shown.value.delivery_fee) : 'Gratis'} />}
              {shown.value.discount > 0 && <Row label={`Cupón ${shown.value.coupon_code}`} value={`−${formatMoney(shown.value.discount)}`} tone="success" />}
              <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Total</dt><dd className="tabular">{formatMoney(shown.value.total)}</dd></div>
            </dl>
          </>
        ) : (
          <p className="text-sm text-danger" role="alert">{shown.error.message}</p>
        )}
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <Button type="submit" size="lg" block className="h-14 rounded-full text-base" loading={submitting} disabled={!canOrder || !shown.ok}>
            Confirmar pedido{shown.ok && <> · <span className="tabular">{formatMoney(shown.value.total)}</span></>}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-5">
      <h2 className="mb-3 font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'success' }) {
  return (
    <div className={`flex justify-between ${tone === 'success' ? 'text-success' : 'text-ink-2'}`}>
      <dt>{label}</dt><dd className="tabular">{value}</dd>
    </div>
  );
}
