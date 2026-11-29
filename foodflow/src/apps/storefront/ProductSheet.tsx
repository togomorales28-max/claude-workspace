import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { formatMoney } from '@shared/money.ts';
import { defaultSelection, priceLine } from '@shared/pricing.ts';
import type { OptionGroup } from '@shared/types.ts';
import { cn } from '@/lib/cn';
import { Button, Sheet, Stepper, Textarea } from '@/components/ui';
import type { StoreProduct } from './data';
import { useCart, type CartLine } from './cart';
import { useStore } from './store';

interface Props {
  product: StoreProduct | null;
  onClose: () => void;
  /** Línea del carrito que se está editando. */
  editing?: CartLine | null;
}

export function ProductSheet({ product, onClose, editing }: Props) {
  const { canOrder } = useStore();
  const cart = useCart();
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelected(editing?.option_value_ids ?? defaultSelection(product));
    setQuantity(editing?.quantity ?? 1);
    setNotes(editing?.notes ?? '');
    setShowErrors(false);
  }, [product, editing]);

  const priced = useMemo(
    () => (product ? priceLine(product, { product_id: product.id, quantity, option_value_ids: selected, notes }) : null),
    [product, quantity, selected, notes],
  );

  if (!product) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;

  const soldOut = !product.is_available;
  const unit = product.base_price + product.options.flatMap((g) => g.values).filter((v) => selected.includes(v.id)).reduce((s, v) => s + v.price_delta, 0);

  const toggle = (group: OptionGroup, id: string) => {
    const inGroup = new Set(group.values.map((v) => v.id));
    setSelected((cur) => {
      if (group.max_select === 1) return [...cur.filter((x) => !inGroup.has(x)), id];
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      const count = cur.filter((x) => inGroup.has(x)).length;
      if (count >= group.max_select) {
        toast.message(`Puedes elegir hasta ${group.max_select} en ${group.name}.`);
        return cur;
      }
      return [...cur, id];
    });
  };

  const submit = () => {
    if (!priced?.ok) {
      setShowErrors(true);
      if (priced && !priced.ok) toast.error(priced.error.message);
      return;
    }
    const line = { product_id: product.id, quantity, option_value_ids: selected, notes: notes.trim() };
    if (editing) cart.replace(editing.key, line);
    else cart.add(line);
    toast.success(editing ? 'Pedido actualizado' : `${quantity} × ${product.name} agregado`, { duration: 1800 });
    onClose();
  };

  const missing = (g: OptionGroup) => g.values.filter((v) => selected.includes(v.id)).length < g.min_select;

  return (
    <Sheet
      open={!!product}
      onClose={onClose}
      title={product.name}
      footer={
        soldOut ? (
          <p className="py-2 text-center text-sm text-ink-2">Este producto está agotado por hoy.</p>
        ) : (
          <div className="flex items-center gap-3">
            <Stepper value={quantity} onChange={setQuantity} />
            <Button size="lg" block onClick={submit} className="rounded-full">
              {editing ? 'Actualizar' : 'Agregar'} · <span className="tabular">{formatMoney(unit * quantity)}</span>
            </Button>
          </div>
        )
      }
    >
      <div className="px-5 pt-4 pb-6">
        <div className="flex gap-4">
          {product.image_url && <img src={product.image_url} alt="" className="size-28 shrink-0 rounded-control bg-sunken object-cover" />}
          <div className="min-w-0">
            <p className="text-lg font-semibold text-ink tabular">{formatMoney(product.base_price)}</p>
            {product.description && <p className="mt-1 text-[15px] text-ink-2">{product.description}</p>}
            {product.promo && (
              <p className="mt-2 inline-block rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
                Promo: {product.promo.quantity} por {formatMoney(product.promo.price)}
              </p>
            )}
          </div>
        </div>

        {product.options.map((group) => {
          const err = showErrors && missing(group);
          const single = group.max_select === 1;
          return (
            <fieldset key={group.id} className="mt-6">
              <legend className="flex w-full items-baseline justify-between gap-3">
                <span className="font-semibold text-ink">{group.name}</span>
                <span className={cn('text-xs font-medium', err ? 'text-danger' : 'text-ink-3')}>
                  {group.min_select > 0 ? 'Obligatorio' : 'Opcional'}
                  {!single && ` · hasta ${group.max_select}`}
                </span>
              </legend>
              <div className={cn('mt-2 divide-y divide-line overflow-hidden rounded-control border', err ? 'border-danger' : 'border-line')}>
                {group.values.map((v) => {
                  const on = selected.includes(v.id);
                  return (
                    <label key={v.id} className={cn('flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2.5', !v.is_available && 'cursor-not-allowed opacity-45')}>
                      <input
                        type={single ? 'radio' : 'checkbox'}
                        name={group.id}
                        className="peer sr-only"
                        checked={on}
                        disabled={!v.is_available}
                        onChange={() => v.is_available && toggle(group, v.id)}
                      />
                      <span
                        aria-hidden
                        className={cn(
                          'grid size-5 shrink-0 place-items-center border-2 transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink',
                          single ? 'rounded-full' : 'rounded-md',
                          on ? 'border-brand bg-brand text-brand-ink' : 'border-line-strong',
                        )}
                      >
                        {on && (single ? <span className="size-2 rounded-full bg-brand-ink" /> : <Check className="size-3.5" strokeWidth={3} />)}
                      </span>
                      <span className="flex-1 text-[15px] text-ink">{v.name}</span>
                      {!v.is_available ? (
                        <span className="text-xs text-ink-3">Agotado</span>
                      ) : v.price_delta !== 0 ? (
                        <span className="text-sm text-ink-2 tabular">{v.price_delta > 0 ? '+' : '−'}{formatMoney(Math.abs(v.price_delta))}</span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}

        {!soldOut && (
          <div className="mt-6">
            <label htmlFor="item-notes" className="font-semibold text-ink">Indicaciones</label>
            <Textarea
              id="item-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Ej. sin cebolla, bien cocida"
              className="mt-2 min-h-0"
            />
          </div>
        )}

        {!canOrder && !soldOut && (
          <p className="mt-4 text-sm text-ink-3">El restaurante está cerrado ahora; puedes armar tu pedido y enviarlo cuando abra.</p>
        )}
      </div>
    </Sheet>
  );
}
