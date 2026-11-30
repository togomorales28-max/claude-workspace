import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, FolderCog, ImageOff, Plus, Search, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { formatMoney } from '@shared/money.ts';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/api';
import { getSupabase } from '@/lib/supabase';
import { Badge, Button, Input, Skeleton } from '@/components/ui';
import { EmptyState, ErrorState } from '@/components/ui/Controls';
import { useRestaurant } from './context';
import { loadMenu, type AdminCategory, type AdminProduct } from './menuApi';
import { ProductEditor } from './ProductEditor';
import { CategoryManager } from './CategoryManager';

export function MenuAdminPage() {
  const { restaurant, isManager } = useRestaurant();
  const [menu, setMenu] = useState<{ categories: AdminCategory[]; products: AdminProduct[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ product: AdminProduct | null; categoryId: string | null } | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setMenu(await loadMenu(restaurant.id));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [restaurant.id]);

  useEffect(() => { void load(); }, [load]);

  const groups = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    const match = (p: AdminProduct) => !q || p.name.toLowerCase().includes(q);
    const list = menu.categories.map((c) => ({ category: c as AdminCategory | null, products: menu.products.filter((p) => p.category_id === c.id && match(p)) }));
    const loose = menu.products.filter((p) => (!p.category_id || !menu.categories.some((c) => c.id === p.category_id)) && match(p));
    if (loose.length) list.push({ category: null, products: loose });
    return q ? list.filter((g) => g.products.length) : list;
  }, [menu, query]);

  const setAvailable = async (p: AdminProduct, available: boolean) => {
    setMenu((m) => m && { ...m, products: m.products.map((x) => (x.id === p.id ? { ...x, is_available: available } : x)) });
    const { error: err } = await getSupabase().rpc('set_product_availability', { p_product_id: p.id, p_available: available });
    if (err) {
      toast.error(errorMessage(err));
      void load();
    } else toast.success(available ? `${p.name} disponible` : `${p.name} marcado como agotado`);
  };

  const move = async (list: AdminProduct[], index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const ids = list.map((p) => p.id);
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    const { error: err } = await getSupabase().rpc('reorder_items', { p_table: 'products', p_ids: ids });
    if (err) toast.error(errorMessage(err));
    void load();
  };

  return (
    <div className="px-4 py-5 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Menú</h1>
          <p className="text-sm text-ink-3">Los cambios se ven al instante en tu tienda.</p>
        </div>
        <div className="flex gap-2">
          {isManager && <Button variant="secondary" onClick={() => setCatsOpen(true)}><FolderCog className="size-4" /> Categorías</Button>}
          {isManager && <Button onClick={() => setEditing({ product: null, categoryId: menu?.categories[0]?.id ?? null })}><Plus className="size-4" /> Producto</Button>}
        </div>
      </div>

      <label className="relative mt-4 block max-w-sm">
        <span className="sr-only">Buscar producto</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar producto" className="h-10 pl-9" />
      </label>

      {error && <ErrorState message={error} onRetry={load} />}
      {!error && !menu && <div className="mt-5 space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
      {menu && menu.products.length === 0 && (
        <EmptyState icon={<UtensilsCrossed className="size-5" />} title="Tu menú está vacío"
          action={isManager && <Button onClick={() => setEditing({ product: null, categoryId: menu.categories[0]?.id ?? null })}><Plus className="size-4" /> Agregar producto</Button>}>
          Crea categorías y agrega tus productos con foto y precio.
        </EmptyState>
      )}

      <div className="mt-5 space-y-6">
        {groups.map(({ category, products }) => (
          <section key={category?.id ?? 'none'}>
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-sm font-semibold">{category?.name ?? 'Sin categoría'}</h2>
              {category && !category.is_active && <Badge>Oculta</Badge>}
              <span className="text-xs text-ink-3">{products.length}</span>
              {isManager && category && (
                <button onClick={() => setEditing({ product: null, categoryId: category.id })} className="ml-auto text-sm font-medium text-ink-2 hover:text-ink">+ Agregar</button>
              )}
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-surface">
              {products.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                  {isManager && !query && (
                    <div className="flex flex-col">
                      <button onClick={() => move(products, i, -1)} disabled={i === 0} aria-label={`Subir ${p.name}`} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-sunken disabled:opacity-25"><ArrowUp className="size-3.5" /></button>
                      <button onClick={() => move(products, i, 1)} disabled={i === products.length - 1} aria-label={`Bajar ${p.name}`} className="grid size-6 place-items-center rounded text-ink-3 hover:bg-sunken disabled:opacity-25"><ArrowDown className="size-3.5" /></button>
                    </div>
                  )}
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => isManager && setEditing({ product: p, categoryId: p.category_id })} disabled={!isManager}>
                    {p.image_url ? <img src={p.image_url} alt="" className="size-12 shrink-0 rounded-control bg-sunken object-cover" /> : <span className="grid size-12 shrink-0 place-items-center rounded-control bg-sunken text-ink-3"><ImageOff className="size-4" /></span>}
                    <span className="min-w-0">
                      <span className={cn('block truncate font-medium', !p.is_active && 'text-ink-3 line-through')}>{p.name}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-sm text-ink-2">
                        <span className="tabular">{formatMoney(p.base_price)}</span>
                        {p.promo && <Badge tone="success">{p.promo.quantity} × {formatMoney(p.promo.price)}</Badge>}
                        {p.is_featured && <Badge>Destacado</Badge>}
                        {!p.is_active && <Badge>Oculto</Badge>}
                        {p.options.length > 0 && <span className="text-xs text-ink-3">{p.options.length} {p.options.length === 1 ? 'opción' : 'opciones'}</span>}
                      </span>
                    </span>
                  </button>
                  <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
                    <span className={cn('hidden sm:inline', p.is_available ? 'text-ink-2' : 'font-medium text-danger')}>{p.is_available ? 'Disponible' : 'Agotado'}</span>
                    <input type="checkbox" className="peer sr-only" checked={p.is_available} onChange={(e) => setAvailable(p, e.target.checked)} aria-label={`${p.name} disponible`} />
                    <span aria-hidden className="relative h-6 w-10 rounded-full bg-line-strong transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
                  </label>
                </li>
              ))}
              {products.length === 0 && <li className="px-4 py-4 text-sm text-ink-3">Sin productos en esta categoría.</li>}
            </ul>
          </section>
        ))}
      </div>

      {menu && editing && (
        <ProductEditor
          key={editing.product?.id ?? 'new'}
          product={editing.product}
          categoryId={editing.categoryId}
          categories={menu.categories}
          nextSort={menu.products.length + 1}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); void load(); }}
        />
      )}
      {menu && <CategoryManager open={catsOpen} onClose={() => setCatsOpen(false)} categories={menu.categories} onChange={load} />}
    </div>
  );
}
