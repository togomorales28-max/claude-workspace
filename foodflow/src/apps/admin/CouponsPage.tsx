import { useCallback, useEffect, useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { centsToInput, formatMoney, parseMoney } from '@shared/money.ts';
import type { CouponType } from '@shared/types.ts';
import { errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/dates';
import { getSupabase } from '@/lib/supabase';
import { Badge, Button, Confirm, Field, Input, Sheet, Skeleton } from '@/components/ui';
import { EmptyState, Select, Switch } from '@/components/ui/Controls';
import { useRestaurant } from './context';

interface CouponRow {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses_count: number;
  is_active: boolean;
}

export function CouponsPage() {
  const { restaurant, isManager } = useRestaurant();
  const [rows, setRows] = useState<CouponRow[] | null>(null);
  const [editing, setEditing] = useState<CouponRow | 'new' | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from('coupons').select('*').eq('restaurant_id', restaurant.id).order('created_at', { ascending: false });
    if (error) toast.error(errorMessage(error));
    setRows((data ?? []) as CouponRow[]);
  }, [restaurant.id]);

  useEffect(() => { void load(); }, [load]);

  const describe = (c: CouponRow) =>
    c.type === 'percent' ? `${c.value}% de descuento${c.max_discount ? ` (hasta ${formatMoney(c.max_discount)})` : ''}`
      : c.type === 'fixed' ? `${formatMoney(c.value)} de descuento` : 'Envío gratis';

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 lg:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Cupones</h1>
        {isManager && <Button onClick={() => setEditing('new')}><Plus className="size-4" /> Cupón</Button>}
      </div>
      {!rows ? <Skeleton className="mt-5 h-40" /> : rows.length === 0 ? (
        <EmptyState icon={<Tag className="size-5" />} title="Sin cupones">Crea un código para promociones, clientes frecuentes o redes sociales.</EmptyState>
      ) : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
          {rows.map((c) => {
            const expired = c.ends_at && Date.parse(c.ends_at) < Date.now();
            const exhausted = c.max_uses !== null && c.uses_count >= c.max_uses;
            return (
              <li key={c.id}>
                <button onClick={() => isManager && setEditing(c)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-sunken/50">
                  <span className="min-w-0 flex-1">
                    <span className="font-mono font-semibold">{c.code}</span>
                    <span className="block text-sm text-ink-2">{describe(c)}{c.min_subtotal ? ` · compra mínima ${formatMoney(c.min_subtotal)}` : ''}</span>
                    <span className="block text-xs text-ink-3">
                      {c.uses_count} uso{c.uses_count === 1 ? '' : 's'}{c.max_uses ? ` de ${c.max_uses}` : ''}
                      {c.ends_at && ` · vence ${formatDate(c.ends_at, restaurant.timezone)}`}
                    </span>
                  </span>
                  <Badge tone={!c.is_active || expired || exhausted ? 'neutral' : 'success'} dot>
                    {!c.is_active ? 'Inactivo' : expired ? 'Vencido' : exhausted ? 'Agotado' : 'Activo'}
                  </Badge>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <CouponEditor coupon={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}
    </div>
  );
}

function CouponEditor({ coupon, onClose, onSaved }: { coupon: CouponRow | null; onClose: () => void; onSaved: () => void }) {
  const { restaurant } = useRestaurant();
  const [f, setF] = useState({
    code: coupon?.code ?? '', type: coupon?.type ?? ('percent' as CouponType),
    value: coupon ? (coupon.type === 'fixed' ? centsToInput(coupon.value) : String(coupon.value)) : '10',
    min_subtotal: coupon?.min_subtotal ? centsToInput(coupon.min_subtotal) : '', max_discount: coupon?.max_discount ? centsToInput(coupon.max_discount) : '',
    ends_at: coupon?.ends_at?.slice(0, 10) ?? '', max_uses: coupon?.max_uses ? String(coupon.max_uses) : '', is_active: coupon?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    const code = f.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return void toast.error('El código lleva de 3 a 32 letras o números, sin espacios.');
    let value = 0;
    if (f.type === 'percent') {
      value = Number(f.value);
      if (!(value >= 1 && value <= 100)) return void toast.error('El porcentaje va de 1 a 100.');
    } else if (f.type === 'fixed') {
      const v = parseMoney(f.value);
      if (!v) return void toast.error('Escribe el monto del descuento.');
      value = v;
    }
    const min = f.min_subtotal ? parseMoney(f.min_subtotal) : 0;
    const max = f.max_discount ? parseMoney(f.max_discount) : null;
    if (min === null || (f.max_discount && !max)) return void toast.error('Revisa los importes.');
    const row = {
      restaurant_id: restaurant.id, code, type: f.type, value, min_subtotal: min, max_discount: f.type === 'percent' ? max : null,
      ends_at: f.ends_at ? new Date(`${f.ends_at}T23:59:59`).toISOString() : null, max_uses: f.max_uses ? Number(f.max_uses) : null, is_active: f.is_active,
    };
    setSaving(true);
    const db = getSupabase();
    const { error } = coupon ? await db.from('coupons').update(row).eq('id', coupon.id) : await db.from('coupons').insert(row);
    setSaving(false);
    if (error) return void toast.error(error.code === '23505' ? 'Ya existe un cupón con ese código.' : errorMessage(error));
    toast.success('Cupón guardado');
    onSaved();
  };

  return (
    <>
      <Sheet open onClose={onClose} title={coupon ? 'Editar cupón' : 'Nuevo cupón'}
        footer={<div className="flex gap-2">
          {coupon && <Button variant="ghost" onClick={() => setDel(true)}>Eliminar</Button>}
          <Button variant="secondary" className="ml-auto" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} loading={saving}>Guardar</Button>
        </div>}>
        <div className="space-y-4 px-5 py-5">
          <Field label="Código">{(p) => <Input {...p} value={f.code} onChange={(e) => setF((x) => ({ ...x, code: e.target.value.toUpperCase().replace(/\s/g, '') }))} className="font-mono uppercase" maxLength={32} placeholder="BIENVENIDA" />}</Field>
          <Field label="Tipo">
            {(p) => (
              <Select {...p} value={f.type} onChange={(e) => setF((x) => ({ ...x, type: e.target.value as CouponType }))}>
                <option value="percent">Porcentaje</option>
                <option value="fixed">Monto fijo</option>
                <option value="free_delivery">Envío gratis</option>
              </Select>
            )}
          </Field>
          {f.type !== 'free_delivery' && (
            <div className="grid grid-cols-2 gap-3">
              <Field label={f.type === 'percent' ? 'Porcentaje' : 'Descuento ($)'}>{(p) => <Input {...p} value={f.value} onChange={set('value')} inputMode="decimal" />}</Field>
              {f.type === 'percent' && <Field label="Tope ($)" hint="Opcional">{(p) => <Input {...p} value={f.max_discount} onChange={set('max_discount')} inputMode="decimal" />}</Field>}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Compra mínima ($)" hint="Opcional">{(p) => <Input {...p} value={f.min_subtotal} onChange={set('min_subtotal')} inputMode="decimal" />}</Field>
            <Field label="Usos máximos" hint="Opcional">{(p) => <Input {...p} value={f.max_uses} onChange={set('max_uses')} inputMode="numeric" />}</Field>
          </div>
          <Field label="Vence" hint="Opcional">{(p) => <Input {...p} type="date" value={f.ends_at} onChange={set('ends_at')} />}</Field>
          <Switch label="Activo" checked={f.is_active} onChange={(v) => setF((x) => ({ ...x, is_active: v }))} />
        </div>
      </Sheet>
      <Confirm open={del} onClose={() => setDel(false)} title="Eliminar cupón" confirmLabel="Eliminar" danger
        onConfirm={async () => {
          const { error } = await getSupabase().from('coupons').delete().eq('id', coupon!.id);
          if (error) toast.error(errorMessage(error));
          else onSaved();
        }}>
        Los pedidos que ya lo usaron conservan su descuento.
      </Confirm>
    </>
  );
}
