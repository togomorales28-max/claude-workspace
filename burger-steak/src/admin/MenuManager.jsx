import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Camera, ImagePlus, Pencil, Plus, Search, Tags, Trash2, X } from 'lucide-react';
import { checkImageFile } from '../lib/image';
import { api, errorMessage } from '../lib/api';
import { centsToInput, money, parseMoney } from '../lib/money';
import { Badge, Button, EmptyState, Field, Input, Select, Sheet, Spinner, Switch, Textarea, cx, useToast } from '../components/ui';
import { useRestaurant } from './AdminApp';

const KINDS = [
  { value: 'preparation', label: 'Preparación (ej. término)' },
  { value: 'ingredients', label: 'Ingredientes (se pueden quitar)' },
  { value: 'extras', label: 'Extras (con costo)' },
  { value: 'size', label: 'Tamaño' },
  { value: 'custom', label: 'Otro' },
];

const TEMPLATES = {
  termino: { name: 'Término de la carne', kind: 'preparation', min_select: 1, max_select: 1, values: ['Término medio', 'Tres cuartos', 'Bien cocida'] },
  ingredientes: { name: 'Ingredientes', kind: 'ingredients', min_select: 0, max_select: 6, values: ['Cebolla', 'Tomate', 'Lechuga', 'Pepinillos'], allDefault: true },
  extras: { name: 'Extras', kind: 'extras', min_select: 0, max_select: 4, values: [['Tocino', 2500], ['Queso extra', 1500], ['Jalapeños', 1000]] },
};

export default function MenuManager() {
  const { rid } = useRestaurant();
  const toast = useToast();
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState(null);
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // product | 'new'
  const [catsOpen, setCatsOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(null); // id del platillo subiendo foto
  const photoInput = useRef(null);
  const photoTarget = useRef(null);

  const load = useCallback(async () => {
    try {
      setMenu(await api.listMenu(rid));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [rid]);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    return menu.products.filter((p) => (cat === 'all' || (cat === 'none' ? !p.category_id : p.category_id === cat)) && (!q || p.name.toLowerCase().includes(q)));
  }, [menu, cat, query]);

  const soldOut = menu?.products.filter((p) => !p.is_available).length ?? 0;

  // Foto rápida desde la lista: toca la miniatura → cámara o galería → se guarda al instante.
  const pickPhoto = (p) => {
    photoTarget.current = p;
    photoInput.current.value = '';
    photoInput.current.click();
  };
  const savePhoto = async (file) => {
    const p = photoTarget.current;
    if (!file || !p) return;
    const bad = checkImageFile(file);
    if (bad) return toast(bad, 'danger');
    setPhotoBusy(p.id);
    try {
      const url = await api.uploadImage(rid, file);
      await api.setProductImage(p.id, url);
      setMenu((m) => ({ ...m, products: m.products.map((x) => (x.id === p.id ? { ...x, image_url: url } : x)) }));
      toast(`Foto de ${p.name} guardada`, 'success');
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setPhotoBusy(null);
    }
  };

  const toggleAvailable = async (p, available) => {
    setMenu((m) => ({ ...m, products: m.products.map((x) => (x.id === p.id ? { ...x, is_available: available } : x)) }));
    try {
      await api.setProductAvailability(p.id, available);
      toast(available ? `${p.name} disponible` : `${p.name} marcado como agotado`, available ? 'success' : 'neutral');
    } catch (e) {
      toast(errorMessage(e), 'danger');
      load();
    }
  };

  if (error && !menu)
    return (
      <EmptyState title="No pudimos cargar el menú" action={<Button onClick={load}>Reintentar</Button>}>
        {error}
      </EmptyState>
    );
  if (!menu)
    return (
      <div className="grid place-items-center py-20">
        <Spinner />
      </div>
    );

  const catName = (id) => menu.categories.find((c) => c.id === id)?.name ?? 'Sin categoría';

  return (
    <div className="mx-auto max-w-4xl px-4 pt-4 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Menú</h1>
          <p className="text-sm text-ink-2">
            {menu.products.length} platillos{soldOut > 0 && <span className="font-semibold text-danger"> · {soldOut} agotados</span>}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setCatsOpen(true)}>
            <Tags className="size-4" /> Categorías
          </Button>
          <Button variant="dark" onClick={() => setEditing('new')}>
            <Plus className="size-4" /> Nuevo platillo
          </Button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar platillo"
            aria-label="Buscar platillo"
            className="h-10 w-full rounded-control bg-surface pl-10 ring-1 ring-line-strong focus:ring-2 focus:ring-brand focus:outline-none"
          />
        </label>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {[{ id: 'all', name: 'Todos' }, ...menu.categories, ...(menu.products.some((p) => !p.category_id) ? [{ id: 'none', name: 'Sin categoría' }] : [])].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={cx('h-8 shrink-0 rounded-full px-3 text-sm font-medium', cat === c.id ? 'bg-ink text-white' : 'bg-surface text-ink-2 ring-1 ring-line')}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={(e) => savePhoto(e.target.files?.[0])} />
      {menu.products.some((p) => !p.image_url) && (
        <p className="mt-4 rounded-control bg-sunken px-3 py-2 text-sm text-ink-2">
          📸 Toca el cuadro de la izquierda de cada platillo para agregar o cambiar su foto. {menu.products.filter((p) => !p.image_url).length} sin foto.
        </p>
      )}

      <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {list.length === 0 && <li className="py-12 text-center text-sm text-ink-3">No hay platillos aquí.</li>}
        {list.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
            <button
              type="button"
              onClick={() => pickPhoto(p)}
              disabled={photoBusy === p.id}
              className="group relative size-14 shrink-0 overflow-hidden rounded-xl bg-sunken ring-1 ring-line hover:ring-ink-3"
              aria-label={p.image_url ? `Cambiar foto de ${p.name}` : `Agregar foto a ${p.name}`}
              title={p.image_url ? 'Cambiar foto' : 'Agregar foto'}
            >
              {p.image_url ? (
                <img src={p.image_url} alt="" className={cx('size-full object-cover', !p.is_available && 'grayscale')} />
              ) : (
                <span className="flex size-full flex-col items-center justify-center gap-0.5 text-ink-3">
                  <ImagePlus className="size-5" />
                  <span className="text-[10px] font-semibold">Foto</span>
                </span>
              )}
              {p.image_url && (
                <span className="absolute right-0.5 bottom-0.5 grid size-5 place-items-center rounded-full bg-ink/80 text-white">
                  <Camera className="size-3" />
                </span>
              )}
              {photoBusy === p.id && (
                <span className="absolute inset-0 grid place-items-center bg-white/75">
                  <Spinner className="size-4" />
                </span>
              )}
            </button>
            <button type="button" onClick={() => setEditing(p)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <div className="min-w-0">
                <p className={cx('truncate font-medium', !p.is_available && 'text-ink-3')}>{p.name}</p>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-3">
                  <span className="tabular font-semibold text-ink-2">{money(p.base_price)}</span>
                  <span>{catName(p.category_id)}</span>
                  {p.options.length > 0 && <span>{p.options.length} opciones</span>}
                  {!p.is_active && <Badge>Oculto</Badge>}
                  {p.is_featured && <span>★ Destacado</span>}
                </p>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <span className={cx('hidden w-20 text-right text-xs font-semibold sm:block', p.is_available ? 'text-success' : 'text-danger')}>{p.is_available ? 'Disponible' : 'Agotado'}</span>
              <Switch checked={p.is_available} onChange={(v) => toggleAvailable(p, v)} label={`${p.name}: ${p.is_available ? 'disponible' : 'agotado'}`} />
              <button type="button" onClick={() => setEditing(p)} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-sunken" aria-label={`Editar ${p.name}`}>
                <Pencil className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <ProductEditor
        product={editing}
        categories={menu.categories}
        defaultCategory={cat !== 'all' && cat !== 'none' ? cat : menu.categories[0]?.id}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
      <CategoriesSheet open={catsOpen} categories={menu.categories} products={menu.products} onClose={() => setCatsOpen(false)} onChanged={load} />
    </div>
  );
}

/* ------------------------------------------------------------ editor */

function blankProduct(categoryId) {
  return { name: '', description: '', price: '', category_id: categoryId ?? '', image_url: '', is_available: true, is_active: true, is_featured: false, promoQty: '', promoPrice: '', options: [] };
}

function toForm(p) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? '',
    price: centsToInput(p.base_price),
    category_id: p.category_id ?? '',
    image_url: p.image_url ?? '',
    is_available: p.is_available,
    is_active: p.is_active,
    is_featured: p.is_featured,
    promoQty: p.promo ? String(p.promo.quantity) : '',
    promoPrice: p.promo ? centsToInput(p.promo.price) : '',
    options: p.options.map((g) => ({ ...g, values: g.values.map((v) => ({ ...v, priceText: centsToInput(v.price_delta) })) })),
  };
}

function ProductEditor({ product, categories, defaultCategory, onClose, onSaved }) {
  const { rid } = useRestaurant();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!product) return;
    setForm(product === 'new' ? blankProduct(defaultCategory) : toForm(product));
    setErrors({});
    setConfirmDelete(false);
  }, [product, defaultCategory]);

  if (!product || !form) return null;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setGroup = (gi, patch) => set({ options: form.options.map((g, i) => (i === gi ? { ...g, ...patch } : g)) });
  const setValue = (gi, vi, patch) => setGroup(gi, { values: form.options[gi].values.map((v, i) => (i === vi ? { ...v, ...patch } : v)) });

  const addGroup = (tpl) => {
    const t = tpl ? TEMPLATES[tpl] : { name: '', kind: 'custom', min_select: 0, max_select: 1, values: [''] };
    set({
      options: [
        ...form.options,
        {
          name: t.name,
          kind: t.kind,
          min_select: t.min_select,
          max_select: t.max_select,
          values: t.values.map((v, i) => {
            const [name, delta] = Array.isArray(v) ? v : [v, 0];
            return { name, price_delta: delta, priceText: centsToInput(delta), is_default: t.allDefault || (t.kind === 'preparation' && i === 0), is_available: true };
          }),
        },
      ],
    });
  };

  // "¿Qué incluye?": texto separado por comas que se guarda como grupo de ingredientes (todos incluidos, el cliente puede quitarlos).
  const ingIdx = form.options.findIndex((g) => g.kind === 'ingredients');
  const includesText = ingIdx >= 0 ? form.options[ingIdx].values.map((v) => v.name).join(', ') : '';
  const setIncludes = (text) => {
    const names = text.split(/[,\n]/).map((n, i, arr) => (i === arr.length - 1 ? n.replace(/^\s+/, '') : n.trim()));
    const clean = names.filter((n, i) => n.trim() || i === names.length - 1);
    if (!clean.some((n) => n.trim())) {
      if (ingIdx >= 0) set({ options: form.options.filter((_, i) => i !== ingIdx) });
      return;
    }
    const prev = ingIdx >= 0 ? form.options[ingIdx].values : [];
    const values = clean.map((name, i) => {
      const old = prev.find((v) => v.name.trim().toLowerCase() === name.trim().toLowerCase()) ?? prev[i];
      return { ...(old ?? { priceText: '', is_available: true }), name, is_default: true, price_delta: old?.price_delta ?? 0 };
    });
    if (ingIdx >= 0) setGroup(ingIdx, { values, max_select: values.length });
    else set({ options: [{ name: 'Ingredientes', kind: 'ingredients', min_select: 0, max_select: values.length, values }, ...form.options] });
  };

  const moveGroup = (gi, dir) => {
    const next = [...form.options];
    const [g] = next.splice(gi, 1);
    next.splice(gi + dir, 0, g);
    set({ options: next });
  };

  const upload = async (file) => {
    if (!file) return;
    const bad = checkImageFile(file);
    if (bad) return toast(bad, 'danger');
    setUploading(true);
    try {
      set({ image_url: await api.uploadImage(rid, file) });
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Escribe el nombre.';
    const price = parseMoney(form.price);
    if (price === null || price <= 0) e.price = 'Escribe un precio válido.';
    if (form.promoQty || form.promoPrice) {
      const q = Number(form.promoQty);
      const pp = parseMoney(form.promoPrice);
      if (!Number.isInteger(q) || q < 2 || pp === null || pp <= 0) e.promo = 'Indica cantidad (2 o más) y precio de la promo.';
      else if (price && pp >= q * price) e.promo = 'La promo debe costar menos que comprarlos por separado.';
    }
    form.options.forEach((g, gi) => {
      if (!g.name.trim()) e[`g${gi}`] = 'Ponle nombre al grupo.';
      else if (g.values.filter((v) => v.name.trim()).length === 0) e[`g${gi}`] = 'Agrega al menos una opción.';
      else if (g.min_select > g.max_select) e[`g${gi}`] = 'El mínimo no puede ser mayor que el máximo.';
      else if (g.values.some((v) => v.priceText && parseMoney(v.priceText) === null)) e[`g${gi}`] = 'Revisa los precios extra.';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const promo = form.promoQty && form.promoPrice ? { quantity: Number(form.promoQty), price: parseMoney(form.promoPrice) } : null;
      await api.saveProduct(rid, {
        id: form.id,
        name: form.name,
        description: form.description,
        category_id: form.category_id || null,
        base_price: parseMoney(form.price),
        image_url: form.image_url || null,
        is_available: form.is_available,
        is_active: form.is_active,
        is_featured: form.is_featured,
        promo,
        options: form.options.map((g) => ({
          id: g.id,
          name: g.name.trim(),
          kind: g.kind,
          min_select: Number(g.min_select) || 0,
          max_select: g.kind === 'ingredients' ? Math.max(1, g.values.filter((v) => v.name.trim()).length) : Math.max(1, Number(g.max_select) || 1),
          values: g.values
            .filter((v) => v.name.trim())
            .map((v) => ({ id: v.id, name: v.name.trim(), price_delta: parseMoney(v.priceText) ?? 0, is_default: !!v.is_default, is_available: v.is_available !== false })),
        })),
      });
      toast(form.id ? 'Platillo actualizado' : 'Platillo creado', 'success');
      onSaved();
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await api.deleteProduct(form.id);
      toast('Platillo eliminado');
      onSaved();
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      open
      wide
      onClose={onClose}
      title={form.id ? 'Editar platillo' : 'Nuevo platillo'}
      footer={
        confirmDelete ? (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-sm">¿Eliminar “{form.name}”? No se puede deshacer.</p>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              No
            </Button>
            <Button variant="danger" loading={saving} onClick={remove}>
              Eliminar
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            {form.id && (
              <Button variant="secondary" onClick={() => setConfirmDelete(true)} aria-label="Eliminar platillo">
                <Trash2 className="size-4 text-danger" />
              </Button>
            )}
            <Button variant="dark" size="lg" block loading={saving} onClick={save}>
              Guardar
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-5 px-5 py-4">
        <div className="flex gap-4">
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative grid size-24 place-items-center overflow-hidden rounded-xl bg-sunken text-ink-3 ring-1 ring-line hover:ring-ink-3"
              aria-label={form.image_url ? 'Cambiar foto' : 'Agregar foto'}
            >
              {form.image_url ? (
                <img src={form.image_url} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex flex-col items-center gap-1">
                  <ImagePlus className="size-6" />
                  <span className="text-xs font-semibold">Agregar foto</span>
                </span>
              )}
              {uploading && (
                <span className="absolute inset-0 grid place-items-center bg-white/70">
                  <Spinner />
                </span>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            {form.image_url && (
              <div className="mt-1 flex w-24 flex-col items-center gap-0.5">
                <button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-semibold text-ink-2 hover:text-ink">
                  Cambiar foto
                </button>
                <button type="button" onClick={() => set({ image_url: '' })} className="text-xs text-ink-3 hover:text-danger">
                  Quitar foto
                </button>
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <Field label="Nombre" error={errors.name}>
              {(p) => <Input {...p} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Cowboy Burger" maxLength={80} />}
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Precio" error={errors.price}>
                {(p) => <Input {...p} inputMode="decimal" prefix="$" value={form.price} onChange={(e) => set({ price: e.target.value })} placeholder="140" />}
              </Field>
              <Field label="Categoría">
                {(p) => (
                  <Select {...p} value={form.category_id} onChange={(e) => set({ category_id: e.target.value })}>
                    <option value="">Sin categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
          </div>
        </div>

        <Field label="Descripción" optional>
          {(p) => <Textarea {...p} rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} maxLength={400} placeholder="Tamaño, qué lo hace especial…" />}
        </Field>

        <Field label="¿Qué incluye?" optional hint="Separa con comas. Ej. Carne de res, queso amarillo, lechuga, tomate, cebolla. El cliente lo ve en el menú y puede quitar lo que no quiera.">
          {(p) => <Textarea {...p} rows={2} value={includesText} onChange={(e) => setIncludes(e.target.value)} maxLength={500} placeholder="Carne, queso, lechuga, tomate, cebolla…" />}
        </Field>

        <div className="divide-y divide-line rounded-xl ring-1 ring-line">
          <ToggleRow label="Disponible" hint="Apágalo cuando se agote: se marca como “Agotado” en la tienda al instante." checked={form.is_available} onChange={(v) => set({ is_available: v })} />
          <ToggleRow label="Visible en el menú" hint="Ocúltalo sin borrarlo (platillos de temporada)." checked={form.is_active} onChange={(v) => set({ is_active: v })} />
          <ToggleRow label="Destacado" hint="Aparece en “Los favoritos” al inicio de la tienda." checked={form.is_featured} onChange={(v) => set({ is_featured: v })} />
        </div>

        <Field label="Promoción “N por $X”" optional error={errors.promo} hint="Ej. 2 por $250. Déjalo vacío si no aplica.">
          {(p) => (
            <div className="flex items-center gap-2">
              <Input {...p} inputMode="numeric" className="w-20" value={form.promoQty} onChange={(e) => set({ promoQty: e.target.value.replace(/\D/g, '') })} placeholder="2" aria-label="Cantidad de la promo" />
              <span className="text-sm text-ink-2">por</span>
              <Input inputMode="decimal" prefix="$" value={form.promoPrice} onChange={(e) => set({ promoPrice: e.target.value })} placeholder="250" aria-label="Precio de la promo" />
            </div>
          )}
        </Field>

        {/* Opciones de personalización */}
        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">Personalización</h3>
            <p className="text-xs text-ink-3">Término de la carne, ingredientes que se pueden quitar, extras con costo…</p>
          </div>
          {form.options.map((g, gi) => (
            <div key={gi} className={cx('space-y-3 rounded-xl p-3 ring-1', errors[`g${gi}`] ? 'ring-danger' : 'ring-line')}>
              <div className="flex gap-2">
                <Input value={g.name} onChange={(e) => setGroup(gi, { name: e.target.value })} placeholder="Nombre del grupo" aria-label="Nombre del grupo" />
                <button type="button" disabled={gi === 0} onClick={() => moveGroup(gi, -1)} className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-sunken disabled:opacity-30" aria-label="Subir grupo">
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" disabled={gi === form.options.length - 1} onClick={() => moveGroup(gi, 1)} className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-sunken disabled:opacity-30" aria-label="Bajar grupo">
                  <ArrowDown className="size-4" />
                </button>
                <button type="button" onClick={() => set({ options: form.options.filter((_, i) => i !== gi) })} className="grid size-11 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-danger-soft hover:text-danger" aria-label="Eliminar grupo">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
                <Select value={g.kind} onChange={(e) => setGroup(gi, { kind: e.target.value })} aria-label="Tipo de grupo">
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </Select>
                <label className="text-xs text-ink-3">
                  Mín.
                  <Input type="number" min={0} max={20} className="w-16" value={g.min_select} onChange={(e) => setGroup(gi, { min_select: Number(e.target.value) })} />
                </label>
                <label className="text-xs text-ink-3">
                  Máx.
                  <Input type="number" min={1} max={20} className="w-16" value={g.max_select} onChange={(e) => setGroup(gi, { max_select: Number(e.target.value) })} />
                </label>
              </div>
              <ul className="space-y-2">
                {g.values.map((v, vi) => (
                  <li key={vi} className="flex items-center gap-2">
                    <Input value={v.name} onChange={(e) => setValue(gi, vi, { name: e.target.value })} placeholder="Opción" aria-label="Nombre de la opción" />
                    <Input className="w-28 shrink-0" inputMode="decimal" prefix="+$" value={v.priceText ?? ''} onChange={(e) => setValue(gi, vi, { priceText: e.target.value })} placeholder="0" aria-label="Precio extra" />
                    <label className="flex shrink-0 items-center gap-1 text-xs text-ink-2" title="Preseleccionada">
                      <input type="checkbox" checked={!!v.is_default} onChange={(e) => setValue(gi, vi, { is_default: e.target.checked })} className="size-4 accent-[var(--ink)]" />
                      Def.
                    </label>
                    <button
                      type="button"
                      onClick={() => setGroup(gi, { values: g.values.filter((_, i) => i !== vi) })}
                      className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-sunken"
                      aria-label="Quitar opción"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between">
                <Button size="sm" variant="ghost" onClick={() => setGroup(gi, { values: [...g.values, { name: '', priceText: '', is_default: g.kind === 'ingredients', is_available: true }] })}>
                  <Plus className="size-3.5" /> Opción
                </Button>
                {errors[`g${gi}`] && <p className="text-xs font-semibold text-danger">{errors[`g${gi}`]}</p>}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => addGroup('termino')}>
              + Término
            </Button>
            <Button size="sm" variant="secondary" onClick={() => addGroup('ingredientes')}>
              + Quitar ingredientes
            </Button>
            <Button size="sm" variant="secondary" onClick={() => addGroup('extras')}>
              + Extras
            </Button>
            <Button size="sm" variant="ghost" onClick={() => addGroup(null)}>
              + Grupo vacío
            </Button>
          </div>
        </section>
      </div>
    </Sheet>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div className="flex items-center gap-3 px-3.5 py-3">
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-ink-3">{hint}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/* --------------------------------------------------------- categorías */

function CategoriesSheet({ open, categories, products, onClose, onChanged }) {
  const { rid } = useRestaurant();
  const toast = useToast();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(null);
  const [edits, setEdits] = useState({});

  useEffect(() => {
    if (open) setEdits(Object.fromEntries(categories.map((c) => [c.id, c.name])));
  }, [open, categories]);

  const act = async (key, fn, msg) => {
    setBusy(key);
    try {
      await fn();
      if (msg) toast(msg, 'success');
      await onChanged();
    } catch (e) {
      toast(errorMessage(e), 'danger');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Categorías">
      <div className="space-y-4 px-5 py-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim().length < 2) return;
            act('new', () => api.saveCategory(rid, { name }), 'Categoría creada').then(() => setName(''));
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nueva categoría" aria-label="Nueva categoría" maxLength={60} />
          <Button type="submit" variant="dark" loading={busy === 'new'} disabled={name.trim().length < 2}>
            Agregar
          </Button>
        </form>
        <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
          {categories.length === 0 && <li className="py-8 text-center text-sm text-ink-3">Aún no hay categorías.</li>}
          {categories.map((c) => {
            const count = products.filter((p) => p.category_id === c.id).length;
            const changed = (edits[c.id] ?? c.name).trim() !== c.name;
            return (
              <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                <Input value={edits[c.id] ?? c.name} onChange={(e) => setEdits((x) => ({ ...x, [c.id]: e.target.value }))} aria-label={`Nombre de ${c.name}`} />
                {changed ? (
                  <Button size="sm" variant="dark" loading={busy === c.id} onClick={() => act(c.id, () => api.saveCategory(rid, { ...c, name: edits[c.id] }), 'Categoría actualizada')}>
                    Guardar
                  </Button>
                ) : (
                  <span className="w-16 shrink-0 text-right text-xs text-ink-3">{count} plat.</span>
                )}
                <Switch size="sm" checked={c.is_active !== false} onChange={(v) => act(c.id, () => api.saveCategory(rid, { ...c, is_active: v }))} label={`Mostrar ${c.name}`} />
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`¿Eliminar “${c.name}”? ${count ? `Sus ${count} platillos quedarán sin categoría.` : ''}`)) act(c.id, () => api.deleteCategory(c.id), 'Categoría eliminada');
                  }}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
                  aria-label={`Eliminar ${c.name}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
