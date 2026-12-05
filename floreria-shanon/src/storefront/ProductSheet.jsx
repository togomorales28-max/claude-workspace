import { useEffect, useMemo, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { Button, QtyStepper, Sheet, Textarea, cx } from '../components/ui';
import { money } from '../lib/money';
import { defaultSelection, priceLine } from '../lib/pricing';

const KIND_HINT = {
  ingredients: 'Desmarca lo que no quieras',
  extras: 'Opcional · cada extra tiene costo',
  preparation: '',
  size: '',
  custom: '',
};

/**
 * Personalización de un producto: término, ingredientes (quitar), extras y notas.
 * `editing` = línea del carrito que se está editando (para "Actualizar").
 */
export default function ProductSheet({ product, editing, onClose, onConfirm }) {
  const [selected, setSelected] = useState([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelected(editing ? editing.option_value_ids : defaultSelection(product));
    setQty(editing ? editing.quantity : 1);
    setNotes(editing ? editing.notes ?? '' : '');
    setTouched(false);
  }, [product, editing]);

  const result = useMemo(
    () => (product ? priceLine(product, { product_id: product.id, quantity: qty, option_value_ids: selected, notes }) : null),
    [product, qty, selected, notes],
  );

  if (!product) return null;

  const toggle = (group, value) => {
    setTouched(true);
    setSelected((prev) => {
      const has = prev.includes(value.id);
      if (group.max_select === 1 && group.kind !== 'ingredients') {
        const others = prev.filter((id) => !group.values.some((v) => v.id === id));
        return has && group.min_select === 0 ? others : [...others, value.id];
      }
      if (has) return prev.filter((id) => id !== value.id);
      const inGroup = prev.filter((id) => group.values.some((v) => v.id === id));
      if (inGroup.length >= group.max_select) return prev;
      return [...prev, value.id];
    });
  };

  const error = result && !result.ok ? result.error : null;
  const total = result?.ok ? result.value.line_total : (product.base_price + 0) * qty;

  const confirm = () => {
    setTouched(true);
    if (error) return;
    onConfirm({ quantity: qty, option_value_ids: selected, notes });
  };

  return (
    <Sheet
      open={!!product}
      onClose={onClose}
      labelledBy="product-sheet-title"
      footer={
        <div className="flex items-center gap-3">
          <QtyStepper value={qty} onChange={setQty} />
          <Button size="lg" block onClick={confirm} disabled={!product.is_available}>
            {editing ? 'Actualizar' : 'Agregar'} · <span className="tabular">{money(total)}</span>
          </Button>
        </div>
      }
    >
      {product.image_url ? (
        <img src={product.image_url} alt="" className="aspect-[16/10] w-full bg-sunken object-cover" />
      ) : (
        <div className="grid aspect-[16/6] w-full place-items-center bg-brand-soft text-5xl" aria-hidden>
          💐
        </div>
      )}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-ink shadow backdrop-blur"
        aria-label="Cerrar"
      >
        ✕
      </button>

      <div className="space-y-6 px-5 pt-4 pb-6">
        <div>
          <h2 id="product-sheet-title" className="text-xl font-bold tracking-tight">
            {product.name}
          </h2>
          {product.description && <p className="mt-1 text-sm leading-relaxed text-ink-2">{product.description}</p>}
          <p className="tabular mt-2 font-bold">{money(product.base_price)}</p>
          {product.promo && (
            <p className="mt-1 text-sm font-semibold text-brand">
              Promo: {product.promo.quantity} × {money(product.promo.price)}
            </p>
          )}
        </div>

        {product.options.map((group) => {
          const count = group.values.filter((v) => selected.includes(v.id)).length;
          const required = group.min_select > 0 && group.kind !== 'ingredients';
          const groupError = touched && error?.group_id === group.id;
          const multi = group.max_select > 1 || group.kind === 'ingredients';
          return (
            <fieldset key={group.id} className="space-y-2">
              <legend className="flex w-full items-center justify-between gap-2">
                <span>
                  <span className="font-bold">{group.name}</span>
                  <span className="block text-xs text-ink-3">
                    {KIND_HINT[group.kind] || (multi ? `Elige hasta ${group.max_select}` : 'Elige una opción')}
                  </span>
                </span>
                {required && (
                  <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', count >= group.min_select ? 'bg-success-soft text-success' : 'bg-sunken text-ink-2')}>
                    {count >= group.min_select ? 'Listo' : 'Obligatorio'}
                  </span>
                )}
              </legend>
              <div className={cx('divide-y divide-line overflow-hidden rounded-card ring-1', groupError ? 'ring-danger' : 'ring-line')}>
                {group.values.map((v) => {
                  const on = selected.includes(v.id);
                  const removedIngredient = group.kind === 'ingredients' && v.is_default && !on;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role={multi ? 'checkbox' : 'radio'}
                      aria-checked={on}
                      disabled={!v.is_available}
                      onClick={() => toggle(group, v)}
                      className="flex min-h-12 w-full items-center gap-3 bg-surface px-4 py-2.5 text-left transition-colors hover:bg-sunken/60 disabled:opacity-50"
                    >
                      <span
                        className={cx(
                          'grid size-5 shrink-0 place-items-center border-2 transition-colors',
                          multi ? 'rounded-md' : 'rounded-full',
                          on ? 'border-brand bg-brand text-white' : removedIngredient ? 'border-danger text-danger' : 'border-line-strong',
                        )}
                      >
                        {on ? <Check className="size-3.5" strokeWidth={3} /> : removedIngredient ? <Minus className="size-3.5" strokeWidth={3} /> : null}
                      </span>
                      <span className={cx('flex-1 text-sm', removedIngredient && 'text-ink-3 line-through')}>
                        {removedIngredient ? `Sin ${v.name.toLowerCase()}` : v.name}
                        {!v.is_available && ' · agotado'}
                      </span>
                      {v.price_delta !== 0 && <span className="tabular text-sm text-ink-2">+{money(v.price_delta)}</span>}
                    </button>
                  );
                })}
              </div>
              {groupError && (
                <p className="text-xs font-semibold text-danger" role="alert">
                  {error.message}
                </p>
              )}
            </fieldset>
          );
        })}

        <div className="space-y-2">
          <label htmlFor="item-notes" className="font-bold">
            Notas especiales
          </label>
          <Textarea
            id="item-notes"
            rows={2}
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ej. sin follaje, listón dorado, envolver en papel kraft…"
          />
        </div>

        {touched && error && !error.group_id && (
          <p className="text-sm font-semibold text-danger" role="alert">
            {error.message}
          </p>
        )}
      </div>
    </Sheet>
  );
}
