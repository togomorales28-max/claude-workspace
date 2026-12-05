import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, CalendarDays, Gift, Landmark, LocateFixed, MapPin, Pencil, ShoppingBag, Store, Truck, Trash2, X } from 'lucide-react';
import { Button, CopyButton, Field, Input, QtyStepper, Segmented, Sheet, Switch, Textarea, cx } from '../components/ui';
import { money, parseMoney, centsToInput } from '../lib/money';
import { computeOrder, deliveryFeeFor } from '../lib/pricing';
import { PAYMENT_METHODS, acceptedMethods, changeFor, groupDigits } from '../lib/payments';
import { lineNote, mapsLink } from '../lib/whatsapp';
import { CARD_MESSAGE_MAX, deliveryCalendar, firstAvailable, slotProblem } from '../lib/delivery';

const CUSTOMER_KEY = 'fs.customer';

function loadCustomer() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? 'null') ?? {};
  } catch {
    return {};
  }
}

const METHOD_ICON = { cash: Banknote, transfer: Landmark };

/** Billetes sugeridos para "¿Con cuánto pagas?". */
function cashSuggestions(total) {
  const bills = [10000, 20000, 50000, 100000];
  const out = new Set();
  for (const b of bills) {
    const v = Math.ceil(total / b) * b;
    if (v > total) out.add(v);
  }
  return [...out].sort((a, b) => a - b).slice(0, 3);
}

/**
 * Carrito + checkout en un solo paso: tipo de entrega, datos, pago y confirmación.
 */
export default function CheckoutSheet({ open, onClose, data, cart, onEditLine, onSubmit, submitting, submitError, isOpen }) {
  const { restaurant, products, bank, hours } = data;
  const store = useMemo(() => ({ hours, timezone: restaurant.timezone, min_lead_hours: restaurant.min_lead_hours }), [hours, restaurant]);
  const saved = useRef(loadCustomer());
  const methods = useMemo(() => acceptedMethods(restaurant, bank), [restaurant, bank]);

  const [fulfillment, setFulfillment] = useState(() => (restaurant.delivery_enabled ? 'delivery' : 'pickup'));
  const [name, setName] = useState(saved.current.name ?? '');
  const [phone, setPhone] = useState(saved.current.phone ?? '');
  const [street, setStreet] = useState(saved.current.street ?? '');
  const [neighborhood, setNeighborhood] = useState(saved.current.neighborhood ?? '');
  const [references, setReferences] = useState(saved.current.references ?? '');
  const [mapsUrl, setMapsUrl] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(null);
  const [payment, setPayment] = useState(methods[0] ?? 'cash');
  const [paysWith, setPaysWith] = useState('');
  const [notes, setNotes] = useState('');
  // Florería: quién recibe, tarjeta, fecha y horario, sorpresa.
  const [selfRecipient, setSelfRecipient] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const [surprise, setSurprise] = useState(false);
  const calendar = useMemo(() => (open ? deliveryCalendar(store, new Date(), 21) : []), [store, open]);
  const [deliveryDate, setDeliveryDate] = useState(null);
  const [deliverySlot, setDeliverySlot] = useState(null);
  useEffect(() => {
    // Preselecciona el primer horario disponible (y corrige si el elegido dejó de estarlo).
    if (!open) return;
    if (deliveryDate && deliverySlot && !slotProblem(store, deliveryDate, deliverySlot)) return;
    const first = firstAvailable(store);
    setDeliveryDate(first?.date ?? null);
    setDeliverySlot(first?.slot ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, store]);
  const day = calendar.find((d) => d.date === deliveryDate);
  const pickDay = (d) => {
    setDeliveryDate(d.date);
    if (!d.slots.find((x) => x.id === deliverySlot)?.available) setDeliverySlot(d.slots.find((x) => x.available)?.id ?? null);
  };
  const rName = selfRecipient ? name : recipientName;
  const rPhone = selfRecipient ? phone : recipientPhone;
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    if (!methods.includes(payment) && methods[0]) setPayment(methods[0]);
  }, [methods, payment]);
  useEffect(() => {
    if (fulfillment === 'delivery' && !restaurant.delivery_enabled) setFulfillment('pickup');
    if (fulfillment === 'pickup' && !restaurant.pickup_enabled && restaurant.delivery_enabled) setFulfillment('delivery');
  }, [restaurant, fulfillment]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const calc = useMemo(
    () => computeOrder({ products, items: cart.lines, settings: restaurant, fulfillment }),
    [products, cart.lines, restaurant, fulfillment],
  );
  const subtotal = calc.ok ? calc.value.subtotal : cart.lines.reduce((s, l) => s + (byId.get(l.product_id)?.base_price ?? 0) * l.quantity, 0);
  const fee = calc.ok ? calc.value.delivery_fee : deliveryFeeFor(restaurant, fulfillment, subtotal);
  const total = calc.ok ? calc.value.total : subtotal + fee;
  const tendered = parseMoney(paysWith);
  const change = changeFor(total, tendered);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setLocError('Tu navegador no permite compartir ubicación.');
      return;
    }
    setLocating(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMapsUrl(mapsLink(pos.coords.latitude, pos.coords.longitude));
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocError(err.code === 1 ? 'Permite el acceso a tu ubicación en el navegador para adjuntarla.' : 'No pudimos obtener tu ubicación. Intenta de nuevo.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const validate = () => {
    const e = {};
    if (name.trim().length < 2) e.name = 'Escribe tu nombre.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 13) e.phone = 'Escribe un teléfono de 10 dígitos.';
    if (fulfillment === 'delivery') {
      if (street.trim().length < 3) e.street = 'Escribe la calle y el número.';
      if (neighborhood.trim().length < 2) e.neighborhood = 'Escribe la colonia.';
    }
    if (payment === 'cash' && paysWith.trim() && (tendered === null || tendered < total)) e.paysWith = `Debe ser igual o mayor a ${money(total)}.`;
    if (rName.trim().length < 2) e.recipientName = fulfillment === 'pickup' ? 'Escribe quién recoge.' : 'Escribe el nombre de quien recibe.';
    const rDigits = rPhone.replace(/\D/g, '');
    if (rDigits.length < 10 || rDigits.length > 13) e.recipientPhone = 'Escribe un teléfono de 10 dígitos.';
    if (cardMessage.trim().length > CARD_MESSAGE_MAX) e.cardMessage = `Máximo ${CARD_MESSAGE_MAX} letras.`;
    const slotIssue = slotProblem(store, deliveryDate, deliverySlot);
    if (slotIssue) e.slot = slotIssue;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Tras el primer intento, los errores se actualizan mientras el cliente corrige.
  useEffect(() => {
    if (attempted) validate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempted, name, phone, street, neighborhood, fulfillment, payment, paysWith, total, rName, rPhone, cardMessage, deliveryDate, deliverySlot]);

  const submit = (ev) => {
    ev.preventDefault();
    setAttempted(true);
    if (!calc.ok || !validate()) {
      const first = document.querySelector('[aria-invalid="true"]');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      first?.focus?.();
      return;
    }
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: name.trim(), phone: phone.trim(), street: street.trim(), neighborhood: neighborhood.trim(), references: references.trim() }));
    } catch {
      /* sin almacenamiento */
    }
    onSubmit({
      fulfillment,
      payment_method: payment,
      cash_tendered: payment === 'cash' && tendered ? tendered : null,
      customer: { name: name.trim(), phone: phone.replace(/\D/g, '') },
      address:
        fulfillment === 'delivery'
          ? { street: street.trim(), neighborhood: neighborhood.trim(), city: restaurant.city ?? '', postal_code: '', references: references.trim(), maps_url: mapsUrl }
          : null,
      notes: notes.trim() || null,
      recipient: { name: rName.trim(), phone: rPhone.replace(/\D/g, '') },
      card_message: cardMessage.trim() || null,
      delivery_date: deliveryDate,
      delivery_slot: deliverySlot,
      is_surprise: fulfillment === 'delivery' && surprise,
      summary: calc.value,
    });
  };

  const fulfillmentOptions = [
    { value: 'delivery', label: 'A domicilio', icon: <Truck className="size-4" />, disabled: !restaurant.delivery_enabled },
    { value: 'pickup', label: 'Recoger en tienda', icon: <Store className="size-4" />, disabled: !restaurant.pickup_enabled },
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Tu pedido"
      wide
      footer={
        <div className="space-y-2">
          {(submitError || (!calc.ok && cart.lines.length > 0)) && (
            <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
              {submitError ?? calc.error.message}
            </p>
          )}
          <Button
            type="submit"
            form="checkout-form"
            size="lg"
            variant="primary"
            block
            loading={submitting}
            disabled={!isOpen || cart.lines.length === 0 || methods.length === 0}
          >
            {payment === 'transfer' ? <Landmark className="size-5" /> : <ShoppingBag className="size-5" />}
            {isOpen ? (
              <>
                {payment === 'transfer' ? 'Continuar al pago' : 'Hacer pedido'} · <span className="tabular">{money(total)}</span>
              </>
            ) : (
              'La florería no recibe pedidos por ahora'
            )}
          </Button>
          <p className="text-center text-[11px] text-ink-3">
            {payment === 'transfer'
              ? 'Después subes tu comprobante y verificamos la transferencia con Banxico.'
              : 'Tu pedido llega directo al taller de la florería. Aquí mismo ves su estatus en vivo.'}
          </p>
        </div>
      }
    >
      <form id="checkout-form" onSubmit={submit} noValidate className="space-y-7 px-5 py-5">
        {/* Carrito */}
        <section aria-label="Productos" className="space-y-3">
          {cart.lines.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center text-sm text-ink-2">
              <ShoppingBag className="mb-2 size-8 text-ink-3" />
              Tu carrito está vacío.
            </div>
          ) : (
            cart.lines.map((line) => {
              const product = byId.get(line.product_id);
              const priced = calc.ok ? calc.value.lines[cart.lines.indexOf(line)] : null;
              if (!product)
                return (
                  <div key={line.key} className="flex items-center justify-between rounded-card bg-danger-soft px-3 py-2 text-sm text-danger">
                    Un arreglo ya no está en el catálogo.
                    <button type="button" onClick={() => cart.setQty(line.key, 0)} className="font-semibold underline">
                      Quitar
                    </button>
                  </div>
                );
              const note = priced ? lineNote(priced) : line.notes;
              return (
                <div key={line.key} className="flex gap-3">
                  {product.image_url ? (
                    <img src={product.image_url} alt="" className="size-16 shrink-0 rounded-xl bg-sunken object-cover" />
                  ) : (
                    <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-brand-soft text-2xl">💐</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold leading-tight">{product.name}</p>
                      <p className="tabular shrink-0 text-sm font-bold">{money(priced?.line_total ?? product.base_price * line.quantity)}</p>
                    </div>
                    {note && <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{note}</p>}
                    {!product.is_available && <p className="mt-0.5 text-xs font-semibold text-danger">Agotado: quítalo para continuar</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <QtyStepper size="sm" value={line.quantity} min={0} onChange={(q) => cart.setQty(line.key, q)} />
                      <button type="button" onClick={() => onEditLine(line)} className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-sunken" aria-label={`Editar ${product.name}`}>
                        <Pencil className="size-4" />
                      </button>
                      <button type="button" onClick={() => cart.setQty(line.key, 0)} className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-sunken" aria-label={`Quitar ${product.name}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {cart.lines.length > 0 && (
          <>
            {/* Entrega */}
            <section className="space-y-3">
              <h3 className="text-base font-bold">¿Cómo lo quieres?</h3>
              <Segmented value={fulfillment} onChange={setFulfillment} options={fulfillmentOptions} />
              <p className="text-xs text-ink-2">
                {fulfillment === 'delivery'
                  ? `Envío ${fee ? money(fee) : 'gratis'}${restaurant.free_delivery_from && fee ? ` · gratis desde ${money(restaurant.free_delivery_from)}` : ''}${restaurant.delivery_area_note ? ` · ${restaurant.delivery_area_note}` : ''}`
                  : `Recoges en la florería${restaurant.address_line ? ` · ${restaurant.address_line}` : ''}`}
              </p>
            </section>

            {/* Fecha y horario */}
            <section className="space-y-3" aria-labelledby="when-title">
              <h3 id="when-title" className="flex items-center gap-2 text-base font-bold">
                <CalendarDays className="size-4 text-brand" /> {fulfillment === 'pickup' ? '¿Cuándo pasas por él?' : '¿Cuándo lo entregamos?'}
              </h3>
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label="Fecha de entrega">
                {calendar.map((d) => {
                  const on = d.date === deliveryDate;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={d.label}
                      data-date={d.date}
                      disabled={!d.available}
                      onClick={() => pickDay(d)}
                      className={cx(
                        'flex w-14 shrink-0 flex-col items-center rounded-xl py-2 ring-1 transition-colors',
                        on ? 'bg-brand text-brand-ink ring-brand' : d.available ? 'bg-surface ring-line-strong hover:bg-sunken' : 'bg-sunken text-ink-3 ring-line line-through opacity-60',
                      )}
                    >
                      <span className="text-[11px] font-semibold">{d.short.top}</span>
                      <span className="tabular text-lg leading-6 font-extrabold">{d.short.day}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Horario de entrega">
                {(day?.slots ?? []).map((sl) => {
                  const on = sl.id === deliverySlot;
                  return (
                    <button
                      key={sl.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      data-slot={sl.id}
                      disabled={!sl.available}
                      title={sl.reason ?? undefined}
                      onClick={() => setDeliverySlot(sl.id)}
                      className={cx(
                        'rounded-xl px-2 py-2.5 text-center ring-1 transition-colors',
                        on ? 'bg-brand-soft ring-2 ring-brand' : sl.available ? 'bg-surface ring-line-strong hover:bg-sunken' : 'bg-sunken text-ink-3 ring-line opacity-60',
                      )}
                    >
                      <span className="block text-sm font-bold">
                        {sl.emoji} {sl.label}
                      </span>
                      <span className="tabular block text-[11px] text-ink-2">{sl.available ? sl.range : 'No disponible'}</span>
                    </button>
                  );
                })}
              </div>
              {errors.slot ? (
                <p className="text-xs font-medium text-danger" role="alert">
                  {errors.slot}
                </p>
              ) : (
                <p className="text-xs text-ink-3">
                  Pide con al menos {restaurant.min_lead_hours ?? 3} horas de anticipación. Solo mostramos días y horarios en que la florería abre.
                </p>
              )}
            </section>

            {/* Quien recibe + tarjeta */}
            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-base font-bold">
                <Gift className="size-4 text-brand" /> {fulfillment === 'pickup' ? '¿Quién recoge?' : '¿Para quién es?'}
              </h3>
              <label className="flex items-center gap-3 rounded-xl bg-sunken px-3.5 py-2.5 text-sm">
                <span className="flex-1 font-medium">{fulfillment === 'pickup' ? 'Lo recojo yo' : 'Lo recibo yo'}</span>
                <Switch checked={selfRecipient} onChange={setSelfRecipient} label={fulfillment === 'pickup' ? 'Lo recojo yo' : 'Lo recibo yo'} />
              </label>
              {!selfRecipient && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={fulfillment === 'pickup' ? 'Nombre de quien recoge' : 'Nombre de quien recibe'} error={errors.recipientName}>
                    {(p) => <Input {...p} value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="María López" maxLength={80} />}
                  </Field>
                  <Field label={fulfillment === 'pickup' ? 'Teléfono de quien recoge' : 'Teléfono de quien recibe'} error={errors.recipientPhone}>
                    {(p) => <Input {...p} type="tel" inputMode="tel" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} placeholder="631 765 4321" maxLength={16} />}
                  </Field>
                </div>
              )}
              <Field
                label="Mensaje para la tarjeta"
                optional
                error={errors.cardMessage}
                hint={`${cardMessage.length}/${CARD_MESSAGE_MAX} letras · Lo escribimos a mano en la tarjeta.`}
              >
                {(p) => (
                  <Textarea
                    {...p}
                    rows={3}
                    maxLength={CARD_MESSAGE_MAX}
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value.slice(0, CARD_MESSAGE_MAX))}
                    placeholder="¡Feliz cumpleaños, mamá! Te quiero mucho."
                  />
                )}
              </Field>
              {fulfillment === 'delivery' && (
                <label className="flex items-start gap-3 rounded-xl bg-brand-soft px-3.5 py-3 text-sm">
                  <span className="flex-1">
                    <span className="block font-semibold">🎁 Es sorpresa</span>
                    <span className="block text-xs text-ink-2">No llamaremos a quien recibe antes de entregar.</span>
                  </span>
                  <Switch checked={surprise} onChange={setSurprise} label="Es sorpresa" />
                </label>
              )}
            </section>

            {/* Datos */}
            <section className="space-y-3">
              <h3 className="text-base font-bold">Tus datos (quien envía)</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nombre" error={errors.name}>
                  {(p) => <Input {...p} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Juan Pérez" maxLength={80} />}
                </Field>
                <Field label="Teléfono (WhatsApp)" error={errors.phone}>
                  {(p) => (
                    <Input {...p} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="631 123 4567" maxLength={16} />
                  )}
                </Field>
              </div>
              {fulfillment === 'delivery' && (
                <div className="space-y-3">
                  <Field label="Calle y número" error={errors.street}>
                    {(p) => <Input {...p} autoComplete="address-line1" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Av. Obregón #123" maxLength={160} />}
                  </Field>
                  <Field label="Colonia" error={errors.neighborhood}>
                    {(p) => <Input {...p} autoComplete="address-level3" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Centro" maxLength={120} />}
                  </Field>
                  <Field label="Referencias" optional>
                    {(p) => <Input {...p} value={references} onChange={(e) => setReferences(e.target.value)} placeholder="Casa azul, portón negro" maxLength={300} />}
                  </Field>
                  {mapsUrl ? (
                    <div className="flex items-center gap-3 rounded-card bg-success-soft px-3.5 py-3 text-sm text-success">
                      <MapPin className="size-5 shrink-0" />
                      <a href={mapsUrl} target="_blank" rel="noreferrer" className="flex-1 font-semibold underline-offset-2 hover:underline">
                        Ubicación adjunta
                      </a>
                      <button type="button" onClick={() => setMapsUrl(null)} className="grid size-7 place-items-center rounded-full hover:bg-white/60" aria-label="Quitar ubicación">
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <Button variant="secondary" block onClick={locate} loading={locating}>
                      {!locating && <LocateFixed className="size-4" />}
                      Usar mi ubicación actual
                    </Button>
                  )}
                  {locError && <p className="text-xs font-medium text-danger">{locError}</p>}
                </div>
              )}
            </section>

            {/* Pago */}
            <section className="space-y-3">
              <h3 className="text-base font-bold">Método de pago</h3>
              {methods.length === 0 && (
                <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
                  Por ahora no podemos recibir pedidos en línea. Intenta más tarde.
                </p>
              )}
              <div className="grid gap-2" role="radiogroup">
                {methods.map((m) => {
                  const Icon = METHOD_ICON[m];
                  const on = payment === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setPayment(m)}
                      className={cx(
                        'flex items-center gap-3 rounded-card px-4 py-3 text-left ring-1 transition-colors',
                        on ? 'bg-brand-soft ring-2 ring-brand' : 'bg-surface ring-line-strong hover:bg-sunken',
                      )}
                    >
                      <Icon className={cx('size-5', on ? 'text-brand' : 'text-ink-2')} />
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">{PAYMENT_METHODS[m].label}</span>
                        <span className="block text-xs text-ink-2">{PAYMENT_METHODS[m].hint}</span>
                      </span>
                      <span className={cx('size-5 rounded-full border-2', on ? 'border-[6px] border-brand' : 'border-line-strong')} />
                    </button>
                  );
                })}
              </div>

              {payment === 'cash' && (
                <div className="space-y-2 rounded-card bg-sunken p-4">
                  <Field label="¿Con cuánto pagas?" optional error={errors.paysWith} hint="Para llevarte el cambio exacto.">
                    {(p) => (
                      <Input {...p} inputMode="decimal" prefix="$" value={paysWith} onChange={(e) => setPaysWith(e.target.value)} placeholder={centsToInput(total)} />
                    )}
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setPaysWith('')} className={cx('h-8 rounded-full px-3 text-xs font-semibold ring-1', !paysWith ? 'bg-ink text-white ring-ink' : 'bg-surface ring-line-strong')}>
                      Pago exacto
                    </button>
                    {cashSuggestions(total).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setPaysWith(centsToInput(v))}
                        className={cx('tabular h-8 rounded-full px-3 text-xs font-semibold ring-1', tendered === v ? 'bg-ink text-white ring-ink' : 'bg-surface ring-line-strong')}
                      >
                        {money(v)}
                      </button>
                    ))}
                  </div>
                  {change !== null && change > 0 && (
                    <p className="text-sm font-semibold text-success">
                      Tu cambio: <span className="tabular">{money(change)}</span>
                    </p>
                  )}
                </div>
              )}

              {payment === 'transfer' && bank && (
                <div className="space-y-3 rounded-card bg-sunken p-4 text-sm">
                  <p className="text-ink-2">
                    Transfiere <strong className="tabular text-ink">{money(total)}</strong> a {bank.bank_name || 'la cuenta'} a nombre de{' '}
                    <strong className="text-ink">{bank.account_holder || restaurant.name}</strong>:
                  </p>
                  {bank.clabe && (
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-wide text-ink-3 uppercase">CLABE</p>
                        <p className="tabular font-mono text-[15px] font-semibold break-all">{groupDigits(bank.clabe, 3)}</p>
                      </div>
                      <CopyButton value={bank.clabe} />
                    </div>
                  )}
                  <p className="text-xs text-ink-2">
                    {bank.instructions ? `${bank.instructions} · ` : ''}Al confirmar te pedimos tu comprobante y la clave de rastreo: verificamos el pago con Banxico y tu pedido
                    entra a la florería en cuanto se confirma.
                  </p>
                </div>
              )}
            </section>

            <Field label="Notas para la florería" optional>
              {(p) => <Textarea {...p} rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. dejar en recepción, tocar el timbre…" />}
            </Field>

            {/* Totales */}
            <section className="space-y-1.5 rounded-card bg-sunken p-4 text-sm">
              <Row label="Subtotal" value={money(subtotal)} />
              {calc.ok && calc.value.promo_savings > 0 && <Row label="Ahorro por promos" value={`−${money(calc.value.promo_savings)}`} tone="text-success" />}
              {fulfillment === 'delivery' && <Row label="Envío" value={fee ? money(fee) : 'Gratis'} />}
              <div className="my-2 border-t border-line-strong" />
              <Row label="Total" value={money(total)} strong />
              {payment === 'cash' && change !== null && change > 0 && <Row label={`Pagas con ${money(tendered)} · cambio`} value={money(change)} />}
            </section>
          </>
        )}
      </form>
    </Sheet>
  );
}

function Row({ label, value, strong, tone }) {
  return (
    <div className={cx('flex items-center justify-between', strong && 'text-base font-bold', tone)}>
      <span className={strong ? '' : 'text-ink-2'}>{label}</span>
      <span className="tabular">{value}</span>
    </div>
  );
}

export function WhatsAppGlyph({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.6l6-1.57a11.3 11.3 0 0 0 5.43 1.38h.01c6.26 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.32-8.02" />
    </svg>
  );
}
