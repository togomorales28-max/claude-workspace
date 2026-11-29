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

export function CartSheet({ open, onClose }: { open: boolean; onClose: () => void; onEdit?: (p: StoreProduct) => void }) {
  const navigate = useNavigate();
  const { restaurant, canOrder } = useStore();
  const cart = useCart();
  const view = useCartView();
  const [editing, setEditing] = useState<{ product: StoreProduct; line: CartLine } | null>(null);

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
      </Sheet>
      <ProductSheet product={editing?.product ?? null} editing={editing?.line} onClose={() => setEditing(null)} />
    </>
  );
}
