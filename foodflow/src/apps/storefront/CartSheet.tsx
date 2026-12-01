import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { formatMoney } from '@shared/money.ts';
import { Button, Sheet, Stepper } from '@/components/ui';
import { EmptyState } from '@/components/ui/Controls';
import type { StoreProduct } from './data';
import { useCart, type CartLine } from './cart';
import { useCartView, useStore } from './store';
import { ProductSheet } from './ProductSheet';
import { Plus } from 'lucide-react';
import { formatMoney as fm } from '@shared/money.ts';

const SIDE_RE = /bebida|refresco|soda|agua|papa|extra|acompa|postre|malteada|complement/i;

/** "¿Algo más?": acompañamientos y bebidas que no están en el pedido. */
function Suggestions({ onPick }: { onPick: (p: StoreProduct) => void }) {
  const { categories, products } = useStore();
  const cart = useCart();
  const inCart = new Set(cart.lines.map((l) => l.product_id));
  const sideCats = new Set(categories.filter((c) => SIDE_RE.test(c.name)).map((c) => c.id));
  const picks = products
    .filter((p) => p.is_available && !inCart.has(p.id) && p.category_id && sideCats.has(p.category_id))
    .sort((a, b) => Number(!!b.image_url) - Number(!!a.image_url) || a.base_price - b.base_price)
    .slice(0, 8);
  if (!picks.length) return null;

  const quickAdd = (p: StoreProduct) => {
    if (p.options.some((g) => g.min_select > 0 || g.values.length > 0)) return onPick(p);
    cart.add({ product_id: p.id, quantity: 1, option_value_ids: [], notes: '' });
  };

  return (
    <section className="border-t border-line px-5 pt-4 pb-5" aria-labelledby="sugerencias">
      <h3 id="sugerencias" className="font-semibold">¿Algo más?</h3>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5">
        {picks.map((p) => (
          <button key={p.id} onClick={() => quickAdd(p)} className="flex w-32 shrink-0 flex-col rounded-control border border-line bg-surface p-2 text-left active:scale-[0.98] transition-transform duration-150" aria-label={`Agregar ${p.name}, ${fm(p.base_price)}`}>
            {p.image_url ? <img src={p.image_url} alt="" className="aspect-square w-full rounded-[8px] bg-sunken object-cover" loading="lazy" /> : null}
            <span className="mt-1.5 line-clamp-2 text-sm font-medium text-ink">{p.name}</span>
            <span className="mt-auto flex items-center justify-between pt-1 text-sm text-ink-2 tabular">
              {fm(p.base_price)}
              <span className="grid size-6 place-items-center rounded-full bg-brand text-brand-ink"><Plus className="size-3.5" /></span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function CartSheet({ open, onClose }: { open: boolean; onClose: () => void; onEdit?: (p: StoreProduct) => void }) {
  const navigate = useNavigate();
  const { restaurant, canOrder } = useStore();
  const cart = useCart();
  const view = useCartView();
  const [editing, setEditing] = useState<{ product: StoreProduct; line: CartLine | null } | null>(null);

  const belowMin = restaurant.min_order_amount > 0 && view.subtotal < restaurant.min_order_amount;

  return (
    <>
      <Sheet
        open={open && !editing}
        onClose={onClose}
        title="Tu pedido"
        footer={cart.lines.length > 0 && (
          <div className="space-y-3">
            {view.promoSavings > 0 && (
              <div className="flex justify-between text-sm text-success">
                <span>Ahorro por promociones</span><span className="tabular">−{formatMoney(view.promoSavings)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold">
              <span>Subtotal</span><span className="tabular">{formatMoney(view.subtotal)}</span>
            </div>
            {belowMin && <p className="text-sm text-ink-2">El pedido mínimo es de {formatMoney(restaurant.min_order_amount)}.</p>}
            <Button
              size="lg" block className="rounded-full"
              disabled={view.hasErrors || belowMin}
              onClick={() => { onClose(); navigate('checkout'); }}
            >
              {canOrder ? 'Continuar' : 'Revisar pedido'}
            </Button>
          </div>
        )}
      >
        {cart.lines.length === 0 ? (
          <EmptyState icon={<ShoppingBag className="size-5" />} title="Tu pedido está vacío">Agrega algo del menú.</EmptyState>
        ) : (
          <ul className="divide-y divide-line px-5">
            {view.lines.map(({ key, priced, error, product }) => {
              const line = cart.lines.find((l) => l.key === key)!;
              return (
                <li key={key} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      className="min-w-0 text-left"
                      disabled={!product}
                      onClick={() => product && setEditing({ product, line })}
                    >
                      <p className="font-medium text-ink">{product?.name ?? 'Producto no disponible'}</p>
                      {priced && priced.options.length > 0 && (
                        <p className="text-sm text-ink-2">{priced.options.map((o) => o.value_name).join(' · ')}</p>
                      )}
                      {line.notes && <p className="text-sm text-ink-3 italic">“{line.notes}”</p>}
                      {product && <span className="text-sm font-medium text-brand">Editar</span>}
                    </button>
                    <div className="text-right">
                      {priced && (
                        <>
                          <p className="font-medium text-ink tabular">{formatMoney(priced.line_total)}</p>
                          {priced.promo_discount > 0 && (
                            <p className="text-xs text-ink-3 line-through tabular">{formatMoney(priced.unit_price * priced.quantity)}</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  {priced?.promo_label && <p className="mt-1 text-xs font-semibold text-success">Promo {priced.promo_label} aplicada</p>}
                  {error && <p className="mt-1 text-sm text-danger" role="alert">{error.message}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <Stepper size="sm" value={line.quantity} min={1} onChange={(q) => cart.setQuantity(key, q)} />
                    <button onClick={() => cart.remove(key)} className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-danger" aria-label={`Quitar ${product?.name ?? 'producto'}`}>
                      <Trash2 className="size-4" /> Quitar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {cart.lines.length > 0 && <Suggestions onPick={(p) => setEditing({ product: p, line: null })} />}
      </Sheet>
      <ProductSheet product={editing?.product ?? null} editing={editing?.line ?? null} onClose={() => setEditing(null)} />
    </>
  );
}
