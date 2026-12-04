import { useEffect, useState } from 'react';
import { bankFromClabe, isValidClabe } from '../lib/banks';
import { ChevronRight, ExternalLink, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { storeUrl } from '../lib/config';
import { WEEKDAYS, statusLabel, storeStatus } from '../lib/dates';
import { centsToInput, parseMoney } from '../lib/money';
import { PAYMENT_METHODS } from '../lib/payments';
import { isValidWhatsApp, toWhatsAppNumber, waLink } from '../lib/whatsapp';
import { Button, CopyButton, Field, Input, Segmented, Switch, Textarea, cx, useToast } from '../components/ui';
import { useRestaurant } from './AdminApp';

function Card({ title, description, children, footer }) {
  return (
    <section className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
      <div className="px-5 pt-5">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-2">{description}</p>}
      </div>
      <div className="space-y-4 px-5 py-4">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-line bg-sunken/50 px-5 py-3">{footer}</div>}
    </section>
  );
}

function useSaver() {
  const toast = useToast();
  const [saving, setSaving] = useState(null);
  const save = async (key, fn, msg = 'Cambios guardados') => {
    setSaving(key);
    try {
      await fn();
      toast(msg, 'success');
      return true;
    } catch (e) {
      toast(errorMessage(e), 'danger');
      return false;
    } finally {
      setSaving(null);
    }
  };
  return [saving, save];
}

export default function SettingsPage() {
  const { restaurant, hours, bank, rid, update, setState } = useRestaurant();
  const [saving, save] = useSaver();
  const status = storeStatus(restaurant, hours);
  const link = storeUrl(restaurant.slug);

  /* --- general --- */
  const [general, setGeneral] = useState({});
  const [generalErr, setGeneralErr] = useState({});
  useEffect(() => {
    setGeneral({
      name: restaurant.name ?? '',
      whatsapp: restaurant.whatsapp ?? '',
      phone: restaurant.phone ?? '',
      address_line: restaurant.address_line ?? '',
      city: restaurant.city ?? '',
      description: restaurant.description ?? '',
    });
  }, [restaurant]);

  const saveGeneral = () => {
    const e = {};
    if ((general.name ?? '').trim().length < 2) e.name = 'Escribe el nombre.';
    if (!isValidWhatsApp(general.whatsapp)) e.whatsapp = 'Número inválido. Incluye código de país, ej. 5216311234567.';
    setGeneralErr(e);
    if (Object.keys(e).length) return;
    save('general', () =>
      update({
        name: general.name.trim(),
        whatsapp: toWhatsAppNumber(general.whatsapp),
        phone: general.phone.replace(/\D/g, '') || null,
        address_line: general.address_line.trim() || null,
        city: general.city.trim() || null,
        description: general.description.trim() || null,
      }),
    );
  };

  /* --- entrega --- */
  const [delivery, setDelivery] = useState({});
  const [deliveryErr, setDeliveryErr] = useState(null);
  useEffect(() => {
    setDelivery({
      pickup_enabled: restaurant.pickup_enabled,
      delivery_enabled: restaurant.delivery_enabled,
      delivery_fee: centsToInput(restaurant.delivery_fee),
      free_delivery_from: centsToInput(restaurant.free_delivery_from),
      min_order_amount: centsToInput(restaurant.min_order_amount),
      prep_time_minutes: String(restaurant.prep_time_minutes ?? 25),
      delivery_time_minutes: String(restaurant.delivery_time_minutes ?? 45),
      delivery_area_note: restaurant.delivery_area_note ?? '',
    });
  }, [restaurant]);

  const saveDelivery = () => {
    if (!delivery.pickup_enabled && !delivery.delivery_enabled) return setDeliveryErr('Activa al menos un tipo de entrega.');
    const prep = Number(delivery.prep_time_minutes);
    const del = Number(delivery.delivery_time_minutes);
    if (!(prep > 0 && prep <= 240) || !(del > 0 && del <= 240)) return setDeliveryErr('Los tiempos deben estar entre 1 y 240 minutos.');
    setDeliveryErr(null);
    save('delivery', () =>
      update({
        pickup_enabled: delivery.pickup_enabled,
        delivery_enabled: delivery.delivery_enabled,
        delivery_fee: parseMoney(delivery.delivery_fee) ?? 0,
        free_delivery_from: parseMoney(delivery.free_delivery_from),
        min_order_amount: parseMoney(delivery.min_order_amount) ?? 0,
        prep_time_minutes: Math.round(prep),
        delivery_time_minutes: Math.round(del),
        delivery_area_note: delivery.delivery_area_note.trim() || null,
      }),
    );
  };

  /* --- horarios --- */
  const [week, setWeek] = useState([]);
  useEffect(() => {
    setWeek(
      WEEKDAYS.map((_, d) => {
        const h = hours.find((x) => x.weekday === d);
        return { weekday: d, open: !!h, opens_at: (h?.opens_at ?? '12:00').slice(0, 5), closes_at: (h?.closes_at ?? '22:00').slice(0, 5) };
      }),
    );
  }, [hours]);
  const setDay = (d, patch) => setWeek((w) => w.map((x) => (x.weekday === d ? { ...x, ...patch } : x)));
  const saveWeek = () =>
    save('hours', async () => {
      const payload = week.filter((d) => d.open).map((d) => ({ weekday: d.weekday, opens_at: d.opens_at, closes_at: d.closes_at }));
      await api.saveHours(rid, payload);
      setState((s) => ({ ...s, hours: payload }));
    }, 'Horario guardado');

  /* --- pagos --- */
  const [methods, setMethods] = useState([]);
  const [bankForm, setBankForm] = useState({});
  const [bankErr, setBankErr] = useState({});
  useEffect(() => setMethods(restaurant.payment_methods?.length ? restaurant.payment_methods : ['cash', 'card', 'transfer']), [restaurant]);
  useEffect(
    () =>
      setBankForm({
        bank_name: bank?.bank_name ?? '',
        account_holder: bank?.account_holder ?? '',
        clabe: bank?.clabe ?? '',
        card_number: bank?.card_number ?? '',
        instructions: bank?.instructions ?? '',
      }),
    [bank],
  );

  const savePayments = () => {
    const e = {};
    if (methods.length === 0) e.methods = 'Activa al menos un método de pago.';
    const clabe = bankForm.clabe.replace(/\D/g, '');
    const card = bankForm.card_number.replace(/\D/g, '');
    if (methods.includes('transfer')) {
      if (!clabe && !card) e.clabe = 'Para aceptar transferencias agrega una CLABE o número de tarjeta.';
      if (clabe && clabe.length !== 18) e.clabe = 'La CLABE tiene 18 dígitos.';
      else if (clabe.startsWith('999')) e.clabe = 'Esta es la CLABE de demostración. Escribe la CLABE real de tu cuenta.';
      else if (clabe && !isValidClabe(clabe)) e.clabe = 'Esa CLABE no es válida (el último dígito no coincide). Revísala en tu app del banco.';
      if (card && (card.length < 15 || card.length > 16)) e.card = 'La tarjeta tiene 16 dígitos.';
      if (!bankForm.account_holder.trim()) e.holder = 'Escribe el titular de la cuenta.';
    }
    setBankErr(e);
    if (Object.keys(e).length) return;
    save('payments', async () => {
      const savedBank = await api.saveBank(rid, methods.includes('transfer') || clabe || card ? bankForm : null);
      setState((s) => ({ ...s, bank: savedBank }));
      await update({ payment_methods: methods });
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pt-4 lg:px-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Ajustes</h1>
        <p className="text-sm text-ink-2">Configura cómo recibes pedidos.</p>
      </div>

      <Link to="/admin/cuenta" className="flex items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line hover:bg-sunken">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken">
          <UserRound className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Mi cuenta</span>
          <span className="block text-sm text-ink-2">Cambiar correo, contraseña o nombre</span>
        </span>
        <ChevronRight className="size-4 text-ink-3" />
      </Link>

      {/* Estado */}
      <Card title="Estado de la tienda" description={statusLabel(status)}>
        <Segmented
          value={restaurant.store_mode ?? 'auto'}
          onChange={(mode) => save('mode', () => update({ store_mode: mode }), mode === 'closed' ? 'Tienda cerrada' : 'Tienda actualizada')}
          options={[
            { value: 'auto', label: 'Según horario' },
            { value: 'open', label: 'Abierta' },
            { value: 'closed', label: 'Cerrada' },
          ]}
        />
        <p className="text-xs text-ink-3">
          “Abierta” y “Cerrada” ignoran el horario hasta que vuelvas a “Según horario”. Con la tienda cerrada los clientes ven el menú pero no pueden pedir.
        </p>
        <div className="flex items-center gap-2 rounded-xl bg-sunken px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{link}</p>
          <CopyButton value={link} label="Copiar link" />
          <a href={link} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-lg text-ink-2 hover:bg-surface" aria-label="Abrir tienda">
            <ExternalLink className="size-4" />
          </a>
        </div>
      </Card>

      {/* General / WhatsApp */}
      <Card
        title="WhatsApp y datos del restaurante"
        description="Los pedidos de la tienda en línea se envían a este número."
        footer={
          <Button variant="dark" loading={saving === 'general'} onClick={saveGeneral}>
            Guardar
          </Button>
        }
      >
        <Field label="Número de WhatsApp receptor de pedidos" error={generalErr.whatsapp} hint="Con código de país, sin espacios. México: 52 + 10 dígitos.">
          {(p) => (
            <div className="flex gap-2">
              <Input {...p} type="tel" inputMode="numeric" value={general.whatsapp ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, whatsapp: e.target.value }))} placeholder="5216311234567" />
              <Button
                variant="secondary"
                onClick={() => window.open(waLink(general.whatsapp, '✅ Prueba de pedidos: este número recibirá los pedidos de la tienda en línea.'), '_blank', 'noopener')}
                disabled={!isValidWhatsApp(general.whatsapp)}
              >
                Probar
              </Button>
            </div>
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" error={generalErr.name}>
            {(p) => <Input {...p} value={general.name ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, name: e.target.value }))} />}
          </Field>
          <Field label="Teléfono para llamadas" optional>
            {(p) => <Input {...p} type="tel" value={general.phone ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, phone: e.target.value }))} />}
          </Field>
          <Field label="Dirección de la sucursal" optional>
            {(p) => <Input {...p} value={general.address_line ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, address_line: e.target.value }))} placeholder="Calle, número, colonia" />}
          </Field>
          <Field label="Ciudad" optional>
            {(p) => <Input {...p} value={general.city ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, city: e.target.value }))} placeholder="Nogales, Sonora" />}
          </Field>
        </div>
        <Field label="Descripción corta" optional>
          {(p) => <Textarea {...p} rows={2} maxLength={200} value={general.description ?? ''} onChange={(e) => setGeneral((g) => ({ ...g, description: e.target.value }))} />}
        </Field>
      </Card>

      {/* Entrega */}
      <Card
        title="Entrega, costo de envío y tiempos"
        footer={
          <Button variant="dark" loading={saving === 'delivery'} onClick={saveDelivery}>
            Guardar
          </Button>
        }
      >
        <div className="divide-y divide-line rounded-xl ring-1 ring-line">
          <label className="flex items-center gap-3 px-3.5 py-3">
            <span className="flex-1 text-sm font-medium">🏪 Recoger en sucursal</span>
            <Switch checked={!!delivery.pickup_enabled} onChange={(v) => setDelivery((d) => ({ ...d, pickup_enabled: v }))} label="Recoger en sucursal" />
          </label>
          <label className="flex items-center gap-3 px-3.5 py-3">
            <span className="flex-1 text-sm font-medium">🛵 Envío a domicilio</span>
            <Switch checked={!!delivery.delivery_enabled} onChange={(v) => setDelivery((d) => ({ ...d, delivery_enabled: v }))} label="Envío a domicilio" />
          </label>
        </div>
        <div className={cx('grid gap-4 sm:grid-cols-3', !delivery.delivery_enabled && 'opacity-50')}>
          <Field label="Costo de envío">
            {(p) => <Input {...p} inputMode="decimal" prefix="$" value={delivery.delivery_fee ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, delivery_fee: e.target.value }))} placeholder="30" />}
          </Field>
          <Field label="Envío gratis desde" optional>
            {(p) => <Input {...p} inputMode="decimal" prefix="$" value={delivery.free_delivery_from ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, free_delivery_from: e.target.value }))} placeholder="—" />}
          </Field>
          <Field label="Tiempo de entrega (min)">
            {(p) => <Input {...p} type="number" min={1} max={240} value={delivery.delivery_time_minutes ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, delivery_time_minutes: e.target.value }))} />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tiempo de preparación (min)">
            {(p) => <Input {...p} type="number" min={1} max={240} value={delivery.prep_time_minutes ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, prep_time_minutes: e.target.value }))} />}
          </Field>
          <Field label="Pedido mínimo" optional>
            {(p) => <Input {...p} inputMode="decimal" prefix="$" value={delivery.min_order_amount ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, min_order_amount: e.target.value }))} placeholder="0" />}
          </Field>
          <Field label="Zona de entrega" optional>
            {(p) => <Input {...p} value={delivery.delivery_area_note ?? ''} onChange={(e) => setDelivery((d) => ({ ...d, delivery_area_note: e.target.value }))} placeholder="Solo Nogales" />}
          </Field>
        </div>
        {deliveryErr && <p className="text-sm font-medium text-danger">{deliveryErr}</p>}
      </Card>

      {/* Horario */}
      <Card
        title="Horario de apertura y cierre"
        description={`Zona horaria: ${restaurant.timezone}. Si cierras después de medianoche, pon la hora de cierre menor a la de apertura.`}
        footer={
          <Button variant="dark" loading={saving === 'hours'} onClick={saveWeek}>
            Guardar horario
          </Button>
        }
      >
        <ul className="space-y-2">
          {week.map((d) => (
            <li key={d.weekday} className="flex flex-wrap items-center gap-3">
              <span className="w-24 text-sm font-medium">{WEEKDAYS[d.weekday]}</span>
              <Switch size="sm" checked={d.open} onChange={(v) => setDay(d.weekday, { open: v })} label={`Abrir el ${WEEKDAYS[d.weekday]}`} />
              {d.open ? (
                <div className="flex items-center gap-2">
                  <input type="time" value={d.opens_at} onChange={(e) => setDay(d.weekday, { opens_at: e.target.value })} className="h-9 rounded-lg bg-surface px-2 ring-1 ring-line-strong" aria-label={`Abre ${WEEKDAYS[d.weekday]}`} />
                  <span className="text-ink-3">a</span>
                  <input type="time" value={d.closes_at} onChange={(e) => setDay(d.weekday, { closes_at: e.target.value })} className="h-9 rounded-lg bg-surface px-2 ring-1 ring-line-strong" aria-label={`Cierra ${WEEKDAYS[d.weekday]}`} />
                </div>
              ) : (
                <span className="text-sm text-ink-3">Cerrado</span>
              )}
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            const first = week.find((d) => d.open) ?? week[0];
            setWeek((w) => w.map((d) => ({ ...d, open: true, opens_at: first.opens_at, closes_at: first.closes_at })));
          }}
        >
          Copiar el primer horario a toda la semana
        </Button>
      </Card>

      {/* Pagos */}
      <Card
        title="Métodos de pago"
        description="Lo que el cliente puede elegir al hacer su pedido."
        footer={
          <Button variant="dark" loading={saving === 'payments'} onClick={savePayments}>
            Guardar
          </Button>
        }
      >
        <div className="divide-y divide-line rounded-xl ring-1 ring-line">
          {Object.entries(PAYMENT_METHODS).map(([key, m]) => (
            <label key={key} className="flex items-center gap-3 px-3.5 py-3">
              <span className="flex-1">
                <span className="block text-sm font-medium">{m.label}</span>
                <span className="block text-xs text-ink-3">{m.hint}</span>
              </span>
              <Switch checked={methods.includes(key)} onChange={(v) => setMethods((list) => (v ? [...new Set([...list, key])] : list.filter((x) => x !== key)))} label={m.label} />
            </label>
          ))}
        </div>
        {bankErr.methods && <p className="text-sm font-medium text-danger">{bankErr.methods}</p>}
        {methods.includes('transfer') && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Banco">{(p) => <Input {...p} value={bankForm.bank_name ?? ''} onChange={(e) => setBankForm((b) => ({ ...b, bank_name: e.target.value }))} placeholder="BBVA" />}</Field>
            <Field label="Titular" error={bankErr.holder}>
              {(p) => <Input {...p} value={bankForm.account_holder ?? ''} onChange={(e) => setBankForm((b) => ({ ...b, account_holder: e.target.value }))} />}
            </Field>
            <Field
              label="CLABE (18 dígitos)"
              error={bankErr.clabe}
              hint={clabeHint(bankForm.clabe)}
            >
              {(p) => <Input {...p} inputMode="numeric" value={bankForm.clabe ?? ''} onChange={(e) => setBankForm((b) => ({ ...b, clabe: e.target.value }))} maxLength={22} />}
            </Field>
            <Field label="Número de tarjeta" optional error={bankErr.card}>
              {(p) => <Input {...p} inputMode="numeric" value={bankForm.card_number ?? ''} onChange={(e) => setBankForm((b) => ({ ...b, card_number: e.target.value }))} maxLength={20} />}
            </Field>
            <Field label="Instrucciones" optional className="sm:col-span-2">
              {(p) => <Input {...p} value={bankForm.instructions ?? ''} onChange={(e) => setBankForm((b) => ({ ...b, instructions: e.target.value }))} placeholder="Envía tu comprobante por WhatsApp" />}
            </Field>
          </div>
        )}
      </Card>
    </div>
  );
}

/** Ayuda bajo la CLABE: banco detectado y si sirve para verificar pagos con Banxico. */
function clabeHint(value) {
  const d = String(value ?? '').replace(/\D/g, '');
  if (!d) return 'Con CLABE, los pagos se verifican solos con Banxico (SPEI) y el pedido entra a la cocina al confirmarse.';
  if (d.length !== 18) return `${d.length}/18 dígitos`;
  if (d.startsWith('999')) return '⚠️ CLABE de demostración: los clientes no podrán pagar hasta que pongas la real.';
  if (!isValidClabe(d)) return undefined;
  const bank = bankFromClabe(d);
  return `✅ CLABE válida${bank ? ` · ${bank.name}` : ''}. Las transferencias se verificarán automáticamente con Banxico.`;
}
