import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { WEEKDAY_NAMES } from '@shared/hours.ts';
import { centsToInput, parseMoney } from '@shared/money.ts';
import { formatClabe, isValidClabe, normalizeClabe } from '@shared/payments.ts';
import { errorMessage } from '@/lib/api';
import { getSupabase } from '@/lib/supabase';
import { Button, Field, Input, Skeleton, Textarea } from '@/components/ui';
import { Switch } from '@/components/ui/Controls';
import { useRestaurant } from './context';
import { removeMenuImage, uploadMenuImage } from './menuApi';

export function SettingsPage() {
  const { isManager } = useRestaurant();
  if (!isManager) return <p className="px-8 py-10 text-ink-2">Solo el dueño o un administrador puede cambiar los ajustes.</p>;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-5 lg:px-8">
      <h1 className="text-xl font-semibold tracking-tight">Ajustes</h1>
      <InfoSection />
      <OperationSection />
      <HoursSection />
      <BankSection />
    </div>
  );
}

function Card({ title, description, children, onSave, saving, dirty }: { title: string; description?: string; children: ReactNode; onSave: () => void; saving: boolean; dirty?: boolean }) {
  return (
    <section className="rounded-panel border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        {description && <p className="text-sm text-ink-3">{description}</p>}
      </div>
      <div className="space-y-4 px-5 py-5">{children}</div>
      <div className="flex justify-end border-t border-line px-5 py-3">
        <Button onClick={onSave} loading={saving} disabled={dirty === false}>Guardar</Button>
      </div>
    </section>
  );
}

const digits = (v: string) => v.replace(/\D/g, '');

function InfoSection() {
  const { restaurant, update } = useRestaurant();
  const [f, setF] = useState({
    name: restaurant.name, description: restaurant.description ?? '', phone: restaurant.phone ?? '', whatsapp: restaurant.whatsapp ?? '',
    email: restaurant.email ?? '', website_url: restaurant.website_url ?? '', address_line: restaurant.address_line ?? '', city: restaurant.city ?? '', brand_color: restaurant.brand_color,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'cover' | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    const phone = digits(f.phone), wa = digits(f.whatsapp);
    if (f.name.trim().length < 2) return void toast.error('Escribe el nombre del restaurante.');
    if (phone && (phone.length < 10 || phone.length > 13)) return void toast.error('El teléfono debe tener 10 dígitos.');
    if (wa && (wa.length < 10 || wa.length > 13)) return void toast.error('El WhatsApp debe tener 10 dígitos.');
    const web = f.website_url.trim().replace(/\/$/, '');
    if (web && !/^https:\/\/[^\s/$.?#].[^\s]*$/.test(web)) return void toast.error('La dirección de tu tienda debe empezar con https://');
    setSaving(true);
    try {
      await update({
        name: f.name.trim(), description: f.description.trim() || null, phone: phone || null, whatsapp: wa || null,
        email: f.email.trim() || null, website_url: web || null, address_line: f.address_line.trim() || null, city: f.city.trim() || null, brand_color: f.brand_color,
      });
      toast.success('Información guardada');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (kind: 'logo' | 'cover', file: File | undefined) => {
    if (!file) return;
    setUploading(kind);
    try {
      const url = await uploadMenuImage(restaurant.id, file, 'brand');
      const old = kind === 'logo' ? restaurant.logo_url : restaurant.cover_url;
      await update(kind === 'logo' ? { logo_url: url } : { cover_url: url });
      void removeMenuImage(old);
      toast.success(kind === 'logo' ? 'Logo actualizado' : 'Portada actualizada');
    } catch (e) {
      toast.error(errorMessage(e, e instanceof Error ? e.message : undefined));
    } finally {
      setUploading(null);
    }
  };

  return (
    <Card title="Información" description="Lo que ven tus clientes en la tienda." onSave={save} saving={saving}>
      <div className="flex flex-wrap gap-4">
        <ImagePick label="Logo" url={restaurant.logo_url} busy={uploading === 'logo'} onPick={() => logoInput.current?.click()} square />
        <ImagePick label="Portada" url={restaurant.cover_url} busy={uploading === 'cover'} onPick={() => coverInput.current?.click()} />
        <input ref={logoInput} type="file" accept="image/*" className="sr-only" onChange={(e) => upload('logo', e.target.files?.[0])} />
        <input ref={coverInput} type="file" accept="image/*" className="sr-only" onChange={(e) => upload('cover', e.target.files?.[0])} />
      </div>
      <Field label="Nombre">{(p) => <Input {...p} value={f.name} onChange={set('name')} maxLength={80} />}</Field>
      <Field label="Descripción">{(p) => <Textarea {...p} value={f.description} onChange={set('description')} rows={2} maxLength={500} className="min-h-0" />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Teléfono">{(p) => <Input {...p} value={f.phone} onChange={set('phone')} type="tel" inputMode="tel" />}</Field>
        <Field label="WhatsApp" hint="Los clientes te escriben aquí.">{(p) => <Input {...p} value={f.whatsapp} onChange={set('whatsapp')} type="tel" inputMode="tel" />}</Field>
        <Field label="Dirección">{(p) => <Input {...p} value={f.address_line} onChange={set('address_line')} maxLength={200} />}</Field>
        <Field label="Ciudad">{(p) => <Input {...p} value={f.city} onChange={set('city')} maxLength={80} />}</Field>
        <Field label="Correo">{(p) => <Input {...p} value={f.email} onChange={set('email')} type="email" />}</Field>
        <Field label="Dirección de tu tienda en internet" hint="Donde piden tus clientes, por ejemplo https://burgersteak.netlify.app. Se usa en el QR y los mensajes." className="sm:col-span-2">
          {(p) => <Input {...p} value={f.website_url} onChange={set('website_url')} type="url" inputMode="url" placeholder="https://" />}
        </Field>
        <Field label="Color de tu marca">
          {(p) => (
            <div className="flex gap-2">
              <input type="color" value={f.brand_color} onChange={set('brand_color')} className="h-11 w-14 cursor-pointer rounded-control border border-line-strong bg-surface p-1" aria-label="Elegir color" />
              <Input {...p} value={f.brand_color} onChange={set('brand_color')} pattern="#[0-9a-fA-F]{6}" className="font-mono" />
            </div>
          )}
        </Field>
      </div>
    </Card>
  );
}

function ImagePick({ label, url, busy, onPick, square }: { label: string; url: string | null; busy: boolean; onPick: () => void; square?: boolean }) {
  return (
    <button type="button" onClick={onPick} className="text-left" aria-label={`Cambiar ${label.toLowerCase()}`}>
      <span className={`relative grid place-items-center overflow-hidden rounded-control border border-dashed border-line-strong bg-sunken text-ink-3 ${square ? 'size-24' : 'h-24 w-44'}`}>
        {url ? <img src={url} alt="" className={`size-full ${square ? 'object-contain' : 'object-cover'}`} /> : <ImagePlus className="size-6" />}
        {busy && <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs">Subiendo…</span>}
      </span>
      <span className="mt-1 block text-xs font-medium text-ink-2">{label}</span>
    </button>
  );
}

function OperationSection() {
  const { restaurant, update } = useRestaurant();
  const [f, setF] = useState({
    pickup_enabled: restaurant.pickup_enabled, delivery_enabled: restaurant.delivery_enabled,
    delivery_fee: centsToInput(restaurant.delivery_fee), free_delivery_from: restaurant.free_delivery_from ? centsToInput(restaurant.free_delivery_from) : '',
    min_order_amount: restaurant.min_order_amount ? centsToInput(restaurant.min_order_amount) : '',
    prep_time_minutes: String(restaurant.prep_time_minutes), delivery_time_minutes: String(restaurant.delivery_time_minutes),
    delivery_area_note: restaurant.delivery_area_note ?? '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!f.pickup_enabled && !f.delivery_enabled) return void toast.error('Activa al menos recoger o envío a domicilio.');
    const fee = parseMoney(f.delivery_fee || '0');
    const free = f.free_delivery_from ? parseMoney(f.free_delivery_from) : null;
    const min = parseMoney(f.min_order_amount || '0');
    const prep = Number(f.prep_time_minutes), del = Number(f.delivery_time_minutes);
    if (fee === null || min === null || (f.free_delivery_from && free === null)) return void toast.error('Revisa los importes (ej. 35 o 35.50).');
    if (!(prep >= 1 && prep <= 300) || !(del >= 1 && del <= 300)) return void toast.error('Los tiempos van de 1 a 300 minutos.');
    setSaving(true);
    try {
      await update({
        pickup_enabled: f.pickup_enabled, delivery_enabled: f.delivery_enabled, delivery_fee: fee, free_delivery_from: free || null,
        min_order_amount: min, prep_time_minutes: prep, delivery_time_minutes: del, delivery_area_note: f.delivery_area_note.trim() || null,
      });
      toast.success('Ajustes de pedidos guardados');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <Card title="Pedidos y entregas" onSave={save} saving={saving}>
      <Switch label="Para recoger" checked={f.pickup_enabled} onChange={(v) => setF((x) => ({ ...x, pickup_enabled: v }))} />
      <Switch label="Envío a domicilio" checked={f.delivery_enabled} onChange={(v) => setF((x) => ({ ...x, delivery_enabled: v }))} />
      {f.delivery_enabled && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Costo de envío">{(p) => <Input {...p} value={f.delivery_fee} onChange={set('delivery_fee')} inputMode="decimal" />}</Field>
          <Field label="Envío gratis desde" hint="Vacío = nunca.">{(p) => <Input {...p} value={f.free_delivery_from} onChange={set('free_delivery_from')} inputMode="decimal" />}</Field>
          <Field label="Zona de entrega" className="sm:col-span-2">{(p) => <Input {...p} value={f.delivery_area_note} onChange={set('delivery_area_note')} placeholder="Ej. 5 km a la redonda" maxLength={300} />}</Field>
          <Field label="Tiempo de entrega (min)">{(p) => <Input {...p} value={f.delivery_time_minutes} onChange={set('delivery_time_minutes')} inputMode="numeric" />}</Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Pedido mínimo" hint="Vacío = sin mínimo.">{(p) => <Input {...p} value={f.min_order_amount} onChange={set('min_order_amount')} inputMode="decimal" />}</Field>
        <Field label="Tiempo de preparación (min)">{(p) => <Input {...p} value={f.prep_time_minutes} onChange={set('prep_time_minutes')} inputMode="numeric" />}</Field>
      </div>
    </Card>
  );
}

type DayRow = { open: boolean; opens_at: string; closes_at: string };

function HoursSection() {
  const { restaurant } = useRestaurant();
  const [rows, setRows] = useState<DayRow[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSupabase().from('restaurant_hours').select('weekday, opens_at, closes_at').eq('restaurant_id', restaurant.id).then(({ data }) => {
      setRows(Array.from({ length: 7 }, (_, d) => {
        const h = (data ?? []).find((x) => x.weekday === d);
        return h ? { open: true, opens_at: String(h.opens_at).slice(0, 5), closes_at: String(h.closes_at).slice(0, 5) } : { open: false, opens_at: '12:00', closes_at: '22:00' };
      }));
    });
  }, [restaurant.id]);

  const save = async () => {
    if (!rows) return;
    setSaving(true);
    const hours = rows.flatMap((r, weekday) => (r.open ? [{ weekday, opens_at: r.opens_at, closes_at: r.closes_at }] : []));
    const { error } = await getSupabase().rpc('set_restaurant_hours', { p_restaurant_id: restaurant.id, p_hours: hours });
    setSaving(false);
    if (error) toast.error(errorMessage(error));
    else toast.success('Horario guardado');
  };

  return (
    <Card title="Horario" description="Fuera de horario la tienda muestra el menú pero no recibe pedidos. Si cierras después de medianoche, pon la hora tal cual (ej. 01:00)." onSave={save} saving={saving}>
      {!rows ? <Skeleton className="h-64" /> : (
        <ul className="divide-y divide-line">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const r = rows[d]!;
            const patch = (p: Partial<DayRow>) => setRows((all) => all!.map((x, i) => (i === d ? { ...x, ...p } : x)));
            return (
              <li key={d} className="flex flex-wrap items-center gap-3 py-2.5">
                <label className="flex w-32 items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={r.open} onChange={(e) => patch({ open: e.target.checked })} className="size-4" />
                  {WEEKDAY_NAMES[d]}
                </label>
                {r.open ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Input type="time" value={r.opens_at} onChange={(e) => patch({ opens_at: e.target.value })} className="h-10 w-28" aria-label={`${WEEKDAY_NAMES[d]} abre`} />
                    <span className="text-ink-3">a</span>
                    <Input type="time" value={r.closes_at} onChange={(e) => patch({ closes_at: e.target.value })} className="h-10 w-28" aria-label={`${WEEKDAY_NAMES[d]} cierra`} />
                  </div>
                ) : <span className="text-sm text-ink-3">Cerrado</span>}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function BankSection() {
  const { restaurant } = useRestaurant();
  const [f, setF] = useState<{ bank_name: string; account_holder: string; clabe: string; instructions: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const db = getSupabase();

  useEffect(() => {
    db.from('restaurant_bank_accounts').select('bank_name, account_holder, clabe, instructions').eq('restaurant_id', restaurant.id).maybeSingle().then(({ data }) => {
      setF(data ? { ...data, clabe: formatClabe(data.clabe), instructions: data.instructions ?? '' } : { bank_name: '', account_holder: '', clabe: '', instructions: '' });
    });
  }, [db, restaurant.id]);

  const clabeOk = f && isValidClabe(f.clabe);
  const save = async () => {
    if (!f) return;
    if (f.bank_name.trim().length < 2 || f.account_holder.trim().length < 2) return void toast.error('Escribe el banco y el titular.');
    if (!clabeOk) return void toast.error('La CLABE no es válida. Revisa los 18 dígitos.');
    setSaving(true);
    const { error } = await db.from('restaurant_bank_accounts').upsert({
      restaurant_id: restaurant.id, bank_name: f.bank_name.trim(), account_holder: f.account_holder.trim(),
      clabe: normalizeClabe(f.clabe), instructions: f.instructions.trim() || null,
    });
    setSaving(false);
    if (error) toast.error(errorMessage(error));
    else toast.success('Cuenta guardada');
  };

  return (
    <Card title="Cuenta para transferencias" description="El dinero llega directo a esta cuenta. El cliente la ve solo al hacer su pedido." onSave={save} saving={saving}>
      {!f ? <Skeleton className="h-40" /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Banco">{(p) => <Input {...p} value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} maxLength={60} />}</Field>
            <Field label="Titular de la cuenta">{(p) => <Input {...p} value={f.account_holder} onChange={(e) => setF({ ...f, account_holder: e.target.value })} maxLength={120} />}</Field>
          </div>
          <Field label="CLABE interbancaria (18 dígitos)" error={f.clabe && !clabeOk ? 'CLABE inválida: revisa los dígitos.' : null} hint={clabeOk ? 'CLABE válida ✓' : undefined}>
            {(p) => <Input {...p} value={f.clabe} onChange={(e) => setF({ ...f, clabe: e.target.value.replace(/[^\d ]/g, '').slice(0, 21) })} inputMode="numeric" className="font-mono" />}
          </Field>
          <Field label="Instrucciones para el cliente (opcional)">
            {(p) => <Textarea {...p} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} rows={2} maxLength={300} className="min-h-0" placeholder="Ej. Envía tu comprobante; confirmamos en 5 minutos." />}
          </Field>
        </>
      )}
    </Card>
  );
}
