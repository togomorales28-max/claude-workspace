import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { centsToInput, parseMoney } from '@shared/money.ts';
import type { OptionKind } from '@shared/types.ts';
import { errorMessage } from '@/lib/api';
import { getSupabase } from '@/lib/supabase';
import { Button, Confirm, Field, Input, Sheet, Textarea } from '@/components/ui';
import { Select, Switch } from '@/components/ui/Controls';
import { useRestaurant } from './context';
import { removeMenuImage, saveProduct, toDraft, uploadMenuImage, type AdminCategory, type AdminProduct, type OptionDraft } from './menuApi';

const KIND_LABEL: Record<OptionKind, string> = {
  size: 'Tamaño', preparation: 'Preparación / sabor', extras: 'Extras con costo', ingredients: 'Ingredientes (se pueden quitar)', custom: 'Otro',
};

interface Props {
  product: AdminProduct | null;
  categoryId: string | null;
  categories: AdminCategory[];
  nextSort: number;
  onClose: () => void;
  onSaved: () => void;
}

export function ProductEditor({ product, categoryId, categories, nextSort, onClose, onSaved }: Props) {
  const { restaurant } = useRestaurant();
  const [d, setD] = useState(() => toDraft(product, categoryId));
  const [price, setPrice] = useState(product ? centsToInput(product.base_price) : '');
  const [promoPrice, setPromoPrice] = useState(product?.promo ? centsToInput(product.promo.price) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [originalImage] = useState(product?.image_url ?? null);

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));
  const setGroup = (i: number, patch: Partial<OptionDraft>) => setD((x) => ({ ...x, options: x.options.map((g, gi) => (gi === i ? { ...g, ...patch } : g)) }));

  const onImage = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    try {
      const url = await uploadMenuImage(restaurant.id, f, 'products');
      if (d.image_url && d.image_url !== originalImage) void removeMenuImage(d.image_url);
      set('image_url', url);
    } catch (e) {
      toast.error(errorMessage(e, e instanceof Error ? e.message : undefined));
    } finally {
      setUploading(false);
      if (file.current) file.current.value = '';
    }
  };

  const save = async () => {
    const found: Record<string, string> = {};
    const cents = parseMoney(price);
    if (!d.name.trim()) found.name = 'Escribe el nombre.';
    if (cents === null) found.price = 'Precio inválido (ej. 140 o 140.50).';
    let promo: { q: number | null; p: number | null } = { q: null, p: null };
    if (d.promo_quantity) {
      const pc = parseMoney(promoPrice);
      if (pc === null || pc <= 0) found.promo = 'Escribe el precio de la promoción.';
      else if (cents !== null && pc >= d.promo_quantity * cents) found.promo = `Debe ser menor a ${d.promo_quantity} × precio normal.`;
      else promo = { q: d.promo_quantity, p: pc };
    }
    d.options.forEach((g, i) => {
      if (!g.name.trim()) found[`g${i}`] = 'Ponle nombre al grupo.';
      else if (g.values.length === 0) found[`g${i}`] = 'Agrega al menos una opción.';
      else if (g.values.some((v) => !v.name.trim())) found[`g${i}`] = 'Hay opciones sin nombre.';
      else if (g.min_select > g.max_select) found[`g${i}`] = 'El mínimo no puede ser mayor al máximo.';
      else if (g.max_select > g.values.length) found[`g${i}`] = 'El máximo es mayor que las opciones disponibles.';
    });
    setErrors(found);
    if (Object.keys(found).length) return void toast.error('Revisa los campos marcados.');

    setSaving(true);
    try {
      await saveProduct(restaurant.id, product?.id ?? null, { ...d, base_price: cents!, promo_quantity: promo.q, promo_price: promo.p }, nextSort);
      if (originalImage && originalImage !== d.image_url) void removeMenuImage(originalImage);
      toast.success(product ? 'Producto actualizado' : 'Producto creado');
      onSaved();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const { error } = await getSupabase().from('products').delete().eq('id', product!.id);
    if (error) return void toast.error(errorMessage(error));
    void removeMenuImage(product!.image_url);
    toast.success('Producto eliminado');
    onSaved();
  };

  return (
    <>
      <Sheet open onClose={onClose} variant="side" title={product ? 'Editar producto' : 'Nuevo producto'}
        footer={
          <div className="flex gap-2">
            {product && <Button variant="ghost" onClick={() => setConfirmDelete(true)} aria-label="Eliminar producto"><Trash2 className="size-4" /></Button>}
            <Button variant="secondary" onClick={onClose} className="ml-auto">Cancelar</Button>
            <Button onClick={save} loading={saving}>Guardar</Button>
          </div>
        }>
        <div className="space-y-5 px-5 py-5">
          <div className="flex items-start gap-4">
            <button type="button" onClick={() => file.current?.click()} className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-control border border-dashed border-line-strong bg-sunken text-ink-3" aria-label="Subir foto">
              {d.image_url ? <img src={d.image_url} alt="" className="size-full object-cover" /> : <ImagePlus className="size-6" />}
              {uploading && <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs">Subiendo…</span>}
            </button>
            <div className="text-sm text-ink-2">
              <p>Foto cuadrada, buena luz. Se optimiza sola.</p>
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => file.current?.click()} loading={uploading}>{d.image_url ? 'Cambiar' : 'Subir foto'}</Button>
                {d.image_url && <Button size="sm" variant="ghost" onClick={() => set('image_url', null)}>Quitar</Button>}
              </div>
            </div>
            <input ref={file} type="file" accept="image/*" className="sr-only" onChange={(e) => onImage(e.target.files?.[0])} />
          </div>

          <Field label="Nombre" error={errors.name}>{(p) => <Input {...p} value={d.name} onChange={(e) => set('name', e.target.value)} maxLength={80} />}</Field>
          <Field label="Descripción">{(p) => <Textarea {...p} value={d.description} onChange={(e) => set('description', e.target.value)} rows={2} maxLength={400} className="min-h-0" />}</Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Precio" error={errors.price}>{(p) => <Input {...p} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="0.00" />}</Field>
            <Field label="Categoría">
              {(p) => (
                <Select {...p} value={d.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
                  <option value="">Sin categoría</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              )}
            </Field>
          </div>

          <div className="space-y-3 rounded-control border border-line p-4">
            <Switch label="Visible en el menú" checked={d.is_active} onChange={(v) => set('is_active', v)} />
            <Switch label="Disponible" description="Apágalo si se agotó hoy." checked={d.is_available} onChange={(v) => set('is_available', v)} />
            <Switch label="Destacado" description="Aparece en “Lo más pedido” (necesita foto)." checked={d.is_featured} onChange={(v) => set('is_featured', v)} />
          </div>

          <div className="rounded-control border border-line p-4">
            <Switch label="Promoción por cantidad" description="Ej. 3 por $250." checked={!!d.promo_quantity} onChange={(v) => set('promo_quantity', v ? 3 : null)} />
            {d.promo_quantity && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Field label="Piezas">{(p) => <Input {...p} type="number" min={2} max={20} value={d.promo_quantity ?? 3} onChange={(e) => set('promo_quantity', Math.min(20, Math.max(2, Number(e.target.value) || 2)))} />}</Field>
                <Field label="Precio de la promo" error={errors.promo}>{(p) => <Input {...p} value={promoPrice} onChange={(e) => setPromoPrice(e.target.value)} inputMode="decimal" placeholder="250" />}</Field>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Opciones</h3>
              <Button size="sm" variant="secondary" onClick={() => set('options', [...d.options, { name: '', kind: 'preparation', min_select: 1, max_select: 1, values: [{ key: crypto.randomUUID(), name: '', price_delta: 0, is_default: true, is_available: true }] }])}>
                <Plus className="size-4" /> Grupo
              </Button>
            </div>
            <p className="mt-1 text-sm text-ink-3">Tamaños, salsas, sabores, término, extras con costo…</p>
            <div className="mt-3 space-y-4">
              {d.options.map((g, gi) => (
                <fieldset key={gi} className="rounded-control border border-line p-3">
                  <div className="flex gap-2">
                    <Input value={g.name} onChange={(e) => setGroup(gi, { name: e.target.value })} placeholder="Nombre (ej. Salsa)" aria-label="Nombre del grupo" maxLength={60} />
                    <button onClick={() => set('options', d.options.filter((_, i) => i !== gi))} className="grid size-11 shrink-0 place-items-center rounded-control text-ink-3 hover:bg-sunken" aria-label="Quitar grupo"><Trash2 className="size-4" /></button>
                  </div>
                  <div className="mt-2 grid grid-cols-[1fr_4.5rem_4.5rem] gap-2">
                    <Select value={g.kind} onChange={(e) => setGroup(gi, { kind: e.target.value as OptionKind })} aria-label="Tipo de grupo">
                      {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </Select>
                    <Input type="number" min={0} max={20} value={g.min_select} onChange={(e) => setGroup(gi, { min_select: Math.max(0, Number(e.target.value) || 0) })} aria-label="Mínimo a elegir" title="Mínimo" />
                    <Input type="number" min={1} max={20} value={g.max_select} onChange={(e) => setGroup(gi, { max_select: Math.max(1, Number(e.target.value) || 1) })} aria-label="Máximo a elegir" title="Máximo" />
                  </div>
                  <p className="mt-1 text-xs text-ink-3">Mín. {g.min_select} · Máx. {g.max_select} {g.min_select > 0 ? '(obligatorio)' : '(opcional)'}</p>
                  <ul className="mt-2 space-y-2">
                    {g.values.map((v, vi) => (
                      <li key={v.key ?? vi} className="grid grid-cols-[1fr_5.5rem_auto_auto] items-center gap-2">
                        <Input value={v.name} onChange={(e) => setGroup(gi, { values: g.values.map((x, i) => (i === vi ? { ...x, name: e.target.value } : x)) })} placeholder="Opción" aria-label="Nombre de la opción" maxLength={60} className="h-10" />
                        <Input defaultValue={v.price_delta ? centsToInput(v.price_delta) : ''} onBlur={(e) => setGroup(gi, { values: g.values.map((x, i) => (i === vi ? { ...x, price_delta: parseMoney(e.target.value || '0') ?? 0 } : x)) })}
                          placeholder="+ $0" inputMode="decimal" aria-label="Costo extra" className="h-10" />
                        <label className="flex items-center gap-1 text-xs text-ink-2" title="Preseleccionada">
                          <input type="checkbox" checked={v.is_default} onChange={(e) => setGroup(gi, { values: g.values.map((x, i) => (i === vi ? { ...x, is_default: e.target.checked } : x)) })} /> Def.
                        </label>
                        <button onClick={() => setGroup(gi, { values: g.values.filter((_, i) => i !== vi) })} className="grid size-8 place-items-center rounded text-ink-3 hover:bg-sunken" aria-label="Quitar opción"><X className="size-4" /></button>
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => setGroup(gi, { values: [...g.values, { key: crypto.randomUUID(), name: '', price_delta: 0, is_default: false, is_available: true }] })} className="mt-2 text-sm font-medium text-ink-2 hover:text-ink">+ Agregar opción</button>
                  {errors[`g${gi}`] && <p className="mt-1 text-sm text-danger">{errors[`g${gi}`]}</p>}
                </fieldset>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
      <Confirm open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Eliminar producto" confirmLabel="Eliminar" danger onConfirm={remove}>
        Se quitará de tu menú. Los pedidos anteriores conservan su información. Si solo se acabó, mejor márcalo como agotado.
      </Confirm>
    </>
  );
}
