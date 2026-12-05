import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clock, History, MapPin, Phone, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { api, errorMessage, uuid } from '../lib/api';
import { money } from '../lib/money';
import { acceptsOrders, storeStatus, statusLabel } from '../lib/dates';
import { deliveryText, firstAvailable } from '../lib/delivery';
import { Badge, Button, FullScreenLoader, cx, useDocumentTitle, useToast } from '../components/ui';
import { useCart } from './useCart';
import ProductSheet from './ProductSheet';
import CheckoutSheet from './CheckoutSheet';
import OrderSuccess from './OrderSuccess';

const LAST_KEY = (slug) => `fs.lastOrder.${slug}`;
/** Último pedido (seguimiento y pago): si el cliente cierra la página, al volver sigue ahí. */
const PAY_KEY = (slug) => `fs.pendingPay.${slug}`;
function loadPendingPay(slug) {
  try {
    const v = JSON.parse(localStorage.getItem(PAY_KEY(slug)) ?? 'null');
    return v && Date.now() - v.at < 24 * 3600 * 1000 ? v.placed : null;
  } catch {
    return null;
  }
}
function savePendingPay(slug, placed) {
  try {
    if (placed) localStorage.setItem(PAY_KEY(slug), JSON.stringify({ at: Date.now(), placed }));
    else localStorage.removeItem(PAY_KEY(slug));
  } catch {
    /* sin almacenamiento */
  }
}
function loadLastOrder(slug) {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY(slug)) ?? 'null');
    // Se ofrece repetir durante 60 días.
    return v && Array.isArray(v.lines) && Date.now() - v.at < 60 * 86400_000 ? v : null;
  } catch {
    return null;
  }
}

const needsSheet = (p) => p.options.some((g) => g.min_select > 0 && g.kind !== 'ingredients');

export default function StorefrontApp({ slug }) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState(null);
  const [sheet, setSheet] = useState(null); // { product, editing }
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [placed, setPlaced] = useState(() => loadPendingPay(slug)); // { order, access, verified?, tracking_key? }
  const [lastOrder, setLastOrder] = useState(() => loadLastOrder(slug));
  const idemKey = useRef(uuid());
  const cart = useCart(slug);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setData(await api.getStorefront(slug));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  // Disponibilidad y "Tienda abierta/cerrada" en tiempo real.
  const restaurantId = data?.restaurant?.id;
  useEffect(() => {
    if (!restaurantId) return undefined;
    return api.subscribeMenu(restaurantId, load);
  }, [restaurantId, load]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  const restaurant = data?.restaurant;
  useDocumentTitle(restaurant ? `${restaurant.name} · Flores a domicilio` : 'Catálogo', restaurant?.brand_color);

  const status = useMemo(() => (data ? storeStatus(data.restaurant, data.hours, now) : { open: false }), [data, now]);
  const canOrder = !!data?.restaurant && acceptsOrders(data.restaurant);
  const nextSlot = useMemo(() => {
    if (!data?.restaurant) return null;
    const f = firstAvailable({ hours: data.hours, timezone: data.restaurant.timezone, min_lead_hours: data.restaurant.min_lead_hours }, now);
    return f ? { delivery_date: f.date, delivery_slot: f.slot } : null;
  }, [data, now]);

  const sections = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const match = (p) => !q || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
    const list = data.categories
      .map((c) => ({ id: c.id, name: c.name, products: data.products.filter((p) => p.category_id === c.id && match(p)) }))
      .filter((s) => s.products.length);
    const orphan = data.products.filter((p) => !data.categories.some((c) => c.id === p.category_id) && match(p));
    if (orphan.length) list.push({ id: 'otros', name: 'Más', products: orphan });
    return list;
  }, [data, query]);

  const featured = useMemo(() => (data && !query ? data.products.filter((p) => p.is_featured && p.is_available).slice(0, 8) : []), [data, query]);

  const subtotalPreview = useMemo(() => {
    if (!data) return 0;
    const byId = new Map(data.products.map((p) => [p.id, p]));
    return cart.lines.reduce((sum, l) => {
      const p = byId.get(l.product_id);
      if (!p) return sum;
      const deltas = p.options.flatMap((g) => g.values).filter((v) => l.option_value_ids.includes(v.id)).reduce((s, v) => s + v.price_delta, 0);
      return sum + (p.base_price + deltas) * l.quantity;
    }, 0);
  }, [data, cart.lines]);

  // Resalta la categoría visible al hacer scroll.
  useEffect(() => {
    if (!sections.length) return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveCat(visible.target.dataset.cat);
      },
      { rootMargin: '-120px 0px -65% 0px' },
    );
    for (const s of sections) {
      const el = document.getElementById(`cat-${s.id}`);
      if (el) obs.observe(el);
    }
    return () => obs.disconnect();
  }, [sections]);

  useEffect(() => {
    document.getElementById(`chip-${activeCat}`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [activeCat]);

  // Repetir el último pedido: solo lo que sigue disponible, con opciones vigentes.
  const repeatable = useMemo(() => {
    if (!data || !lastOrder) return null;
    const byId = new Map(data.products.map((p) => [p.id, p]));
    const lines = lastOrder.lines
      .map((l) => {
        const p = byId.get(l.product_id);
        if (!p?.is_available) return null;
        const valid = new Set(p.options.flatMap((g) => g.values.filter((v) => v.is_available).map((v) => v.id)));
        return { ...l, option_value_ids: l.option_value_ids.filter((id) => valid.has(id)), name: p.name };
      })
      .filter(Boolean);
    return lines.length ? lines : null;
  }, [data, lastOrder]);

  const repeatLast = () => {
    for (const l of repeatable) cart.add(l.product_id, l.quantity, l.option_value_ids, l.notes ?? '');
    toast('Agregamos tu último pedido al carrito', 'success');
    setCheckoutOpen(true);
  };

  const quickAdd = (product) => {
    if (!product.is_available) return;
    if (needsSheet(product)) {
      setSheet({ product, editing: null });
      return;
    }
    const defaults = product.options.flatMap((g) => g.values.filter((v) => v.is_default && v.is_available).map((v) => v.id));
    cart.add(product.id, 1, defaults, '');
    toast(`${product.name} agregado`, 'success');
  };

  const confirmSheet = ({ quantity, option_value_ids, notes }) => {
    const { product, editing } = sheet;
    if (editing) cart.replace(editing.key, product.id, quantity, option_value_ids, notes);
    else {
      cart.add(product.id, quantity, option_value_ids, notes);
      toast(`${quantity > 1 ? `${quantity}× ` : ''}${product.name} agregado`, 'success');
    }
    setSheet(null);
  };

  const placeOrder = async (form) => {
    setSubmitError(null);
    // Todo es dentro de la app: el pedido llega directo al panel (sin WhatsApp).
    setSubmitting(true);
    try {
      const res = await api.placeOrder({
        restaurant_slug: slug,
        idempotency_key: idemKey.current,
        items: cart.lines.map((l) => ({ product_id: l.product_id, quantity: l.quantity, option_value_ids: l.option_value_ids, notes: l.notes || null })),
        fulfillment: form.fulfillment,
        payment_method: form.payment_method,
        cash_tendered: form.cash_tendered,
        customer: form.customer,
        address: form.address,
        notes: form.notes,
        recipient: form.recipient,
        card_message: form.card_message,
        delivery_date: form.delivery_date,
        delivery_slot: form.delivery_slot,
        is_surprise: form.is_surprise,
      });
      const order = res.order ?? {
        order_number: res.order_number,
        created_at: res.created_at ?? new Date().toISOString(),
        customer_name: form.customer.name,
        customer_phone: form.customer.phone,
        fulfillment: form.fulfillment,
        address: form.address,
        payment_method: form.payment_method,
        cash_tendered: form.cash_tendered,
        notes: form.notes,
        recipient_name: form.recipient.name,
        recipient_phone: form.recipient.phone,
        card_message: form.card_message,
        delivery_date: form.delivery_date,
        delivery_slot: form.delivery_slot,
        is_surprise: form.is_surprise,
        items: form.summary.lines,
        subtotal: form.summary.subtotal,
        discount: 0,
        delivery_fee: form.summary.delivery_fee,
        total: res.total ?? form.summary.total,
      };
      const last = { at: Date.now(), number: order.order_number, lines: cart.lines };
      try {
        localStorage.setItem(LAST_KEY(slug), JSON.stringify(last));
      } catch {
        /* sin almacenamiento */
      }
      setLastOrder(last);
      cart.clear();
      idemKey.current = uuid();
      setCheckoutOpen(false);
      const next = { order, access: { order_id: res.order_id, public_token: res.public_token }, verified: false };
      savePendingPay(slug, next);
      setPlaced(next);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setSubmitError(errorMessage(e));
      if (['PRODUCT_UNAVAILABLE', 'OPTION_UNAVAILABLE', 'PRODUCT_NOT_FOUND', 'CLOSED', 'NOT_ACCEPTING', 'DELIVERY_SLOT', 'PAYMENT_NOT_CONFIGURED'].includes(e.code)) load();
    } finally {
      setSubmitting(false);
    }
  };

  if (data === undefined && !error) return <FullScreenLoader label="Cargando catálogo…" />;
  if (error)
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <p className="font-semibold">No pudimos cargar el catálogo</p>
          <p className="mt-1 text-sm text-ink-2">{error}</p>
          <Button className="mt-4" onClick={load}>
            Reintentar
          </Button>
        </div>
      </main>
    );
  if (!data)
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <p className="text-5xl">💐</p>
          <p className="mt-3 font-semibold">Esta florería no está disponible</p>
        </div>
      </main>
    );

  if (placed)
    return (
      <OrderSuccess
        placed={placed}
        restaurant={restaurant}
        hours={data.hours}
        bank={data.bank}
        onVerified={(info) => {
          const next = { ...placed, verified: true, tracking_key: info.tracking_key };
          savePendingPay(slug, next);
          setPlaced(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onBack={() => {
          if (placed.order.payment_method === 'transfer' && !placed.verified && !window.confirm('¿Salir sin verificar tu pago? Tu pedido no entra a la florería hasta que se confirme la transferencia.')) return;
          savePendingPay(slug, null);
          setPlaced(null);
        }}
      />
    );

  const brandStyle = restaurant.brand_color ? { '--brand': restaurant.brand_color } : undefined;

  return (
    <div style={brandStyle} className="min-h-dvh pb-28">
      {/* Encabezado */}
      <header className="relative bg-[#1f2d23] text-white">
        <div className="absolute inset-0 overflow-hidden">
          {restaurant.cover_url ? (
            <img src={restaurant.cover_url} alt="" className="size-full object-cover opacity-40" />
          ) : (
            <div className="size-full bg-[radial-gradient(120%_90%_at_10%_0%,var(--brand)_0%,transparent_60%)] opacity-70" />
          )}
        </div>
        <div className="relative mx-auto max-w-3xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5">
          <div className="flex items-center gap-3.5">
            {restaurant.logo_url ? (
              <img src={restaurant.logo_url} alt="" className="size-16 shrink-0 rounded-2xl bg-white object-contain p-1 shadow-lg" />
            ) : (
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white text-3xl shadow-lg">💐</div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold tracking-tight">{restaurant.name}</h1>
              {restaurant.description && <p className="line-clamp-2 text-sm text-white/75">{restaurant.description}</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className={cx('inline-flex h-7 items-center gap-1.5 rounded-full px-3 font-semibold', status.open ? 'bg-success text-white' : 'bg-white/15 text-white')}>
              <span className={cx('size-1.5 rounded-full', status.open ? 'bg-white' : 'bg-white/60')} />
              {statusLabel(status)}
            </span>
            {restaurant.delivery_enabled && (
              <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-white/15 px-3 font-medium">
                🚚 {restaurant.delivery_fee ? `Envío ${money(restaurant.delivery_fee)}` : 'Envío gratis'}
                {restaurant.delivery_fee && restaurant.free_delivery_from ? ` · gratis desde ${money(restaurant.free_delivery_from)}` : ''}
              </span>
            )}
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-white/15 px-3 font-medium">
              <Clock className="size-3.5" /> {nextSlot ? `Entrega desde ${deliveryText(nextSlot, { hours: data.hours, timezone: restaurant.timezone }, { withRange: false }).toLowerCase()}` : 'Sin horarios disponibles'}
            </span>
          </div>
          {(restaurant.address_line || restaurant.phone) && (
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
              {restaurant.address_line && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" /> {restaurant.address_line}
                </span>
              )}
              {restaurant.phone && (
                <a href={`tel:${restaurant.phone}`} className="inline-flex items-center gap-1 hover:text-white">
                  <Phone className="size-3.5" /> {restaurant.phone}
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      {!canOrder ? (
        <div className="bg-warning-soft px-4 py-2.5 text-center text-sm font-medium text-warning">
          La florería no está recibiendo pedidos por el momento. Puedes ver el catálogo.
        </div>
      ) : (
        !status.open && (
          <div className="bg-brand-soft px-4 py-2.5 text-center text-sm font-medium text-ink">
            {statusLabel(status)}. Puedes pedir ahora y programar la entrega 💐
          </div>
        )
      )}

      {/* Buscador + categorías */}
      <nav className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur pt-safe">
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" />
            <span className="sr-only">Buscar en el catálogo</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar rosas, girasoles…"
              className="h-11 w-full rounded-full bg-sunken pr-10 pl-10 text-ink placeholder:text-ink-3 focus:ring-2 focus:ring-brand focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:bg-line" aria-label="Borrar búsqueda">
                <X className="size-4" />
              </button>
            )}
          </label>
        </div>
        <div className="no-scrollbar mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 py-3">
          {sections.map((s) => (
            <a
              key={s.id}
              id={`chip-${s.id}`}
              href={`#cat-${s.id}`}
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById(`cat-${s.id}`);
                window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 118, behavior: 'smooth' });
              }}
              className={cx(
                'h-9 shrink-0 rounded-full px-4 text-sm leading-9 font-semibold whitespace-nowrap transition-colors',
                activeCat === s.id ? 'bg-ink text-white' : 'bg-surface text-ink-2 ring-1 ring-line hover:text-ink',
              )}
            >
              {s.name}
            </a>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-3xl px-4">
        {repeatable && cart.count === 0 && !query && (
          <section className="pt-5">
            <button
              type="button"
              onClick={repeatLast}
              className="flex w-full items-center gap-3 rounded-card bg-brand-soft p-3.5 text-left ring-1 ring-brand/20 transition-transform active:scale-[0.99]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-brand-ink">
                <History className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">Pedir lo mismo que la última vez</span>
                <span className="block truncate text-xs text-ink-2">{repeatable.map((l) => `${l.quantity}× ${l.name}`).join(', ')}</span>
              </span>
              <span className="text-sm font-bold text-brand">Repetir</span>
            </button>
          </section>
        )}

        {featured.length > 0 && (
          <section className="pt-6" aria-labelledby="featured-title">
            <h2 id="featured-title" className="text-lg font-extrabold tracking-tight">
              Los favoritos 💐
            </h2>
            <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
              {featured.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSheet({ product: p, editing: null })}
                  className="w-40 shrink-0 snap-start overflow-hidden rounded-card bg-surface text-left ring-1 ring-line transition-transform active:scale-[0.98]"
                >
                  {p.image_url ? (
                    <img src={p.image_url} alt="" loading="lazy" className="aspect-square w-full bg-sunken object-cover" />
                  ) : (
                    <div className="grid aspect-square w-full place-items-center bg-brand-soft text-4xl">💐</div>
                  )}
                  <div className="p-2.5">
                    <p className="truncate text-sm font-bold">{p.name}</p>
                    <p className="tabular text-sm text-ink-2">{money(p.base_price)}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}


        {sections.length === 0 && (
          <p className="py-16 text-center text-sm text-ink-2">{query ? `No encontramos “${query}”.` : 'El catálogo está vacío por ahora.'}</p>
        )}

        {sections.map((s) => (
          <section key={s.id} id={`cat-${s.id}`} data-cat={s.id} className="scroll-mt-32 pt-7">
            <h2 className="text-lg font-extrabold tracking-tight">{s.name}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {s.products.map((p) => (
                <ProductCard key={p.id} product={p} inCart={cart.qtyByProduct.get(p.id) ?? 0} onOpen={() => p.is_available && setSheet({ product: p, editing: null })} onAdd={() => quickAdd(p)} />
              ))}
            </div>
          </section>
        ))}

        <footer className="py-10 text-center text-xs text-ink-3">
          {restaurant.name} · {restaurant.city || 'Pedidos en línea'}
          {api.mode === 'local' && <span className="mt-1 block">Modo demo (datos locales)</span>}
        </footer>
      </main>

      {/* Barra flotante del carrito */}
      {cart.count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-safe">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="mx-auto flex h-14 w-full max-w-3xl animate-pop items-center gap-3 rounded-2xl bg-brand px-4 text-brand-ink shadow-[0_10px_30px_-8px_rgb(0_0_0/0.45)] transition-transform active:scale-[0.99]"
          >
            <span className="relative">
              <ShoppingBag className="size-5" />
              <span className="tabular absolute -top-2 -right-2.5 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-brand">{cart.count}</span>
            </span>
            <span className="flex-1 text-left font-bold">Ver pedido</span>
            <span className="text-sm opacity-90">
              {cart.count} {cart.count === 1 ? 'producto' : 'productos'}
            </span>
            <span className="tabular rounded-xl bg-black/15 px-2.5 py-1 font-bold">{money(subtotalPreview)}</span>
          </button>
        </div>
      )}

      <ProductSheet product={sheet?.product ?? null} editing={sheet?.editing ?? null} onClose={() => setSheet(null)} onConfirm={confirmSheet} />

      <CheckoutSheet
        open={checkoutOpen && !sheet}
        onClose={() => setCheckoutOpen(false)}
        data={data}
        cart={cart}
        isOpen={canOrder && !!nextSlot}
        submitting={submitting}
        submitError={submitError}
        onSubmit={placeOrder}
        onEditLine={(line) => {
          const product = data.products.find((p) => p.id === line.product_id);
          if (product) setSheet({ product, editing: line });
        }}
      />
    </div>
  );
}

function ProductCard({ product, inCart, onOpen, onAdd }) {
  const soldOut = !product.is_available;
  return (
    <article
      className={cx(
        'group relative flex gap-3 overflow-hidden rounded-card bg-surface p-3 ring-1 ring-line transition-shadow',
        soldOut ? 'opacity-60' : 'cursor-pointer hover:shadow-md',
        inCart > 0 && 'ring-2 ring-brand',
      )}
      onClick={onOpen}
    >
      <div className="min-w-0 flex-1">
        <h3 className="font-bold leading-snug">{product.name}</h3>
        {product.description && <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-2">{product.description}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="tabular font-bold">{money(product.base_price)}</span>
          {product.promo && <Badge tone="brand">{product.promo.quantity} × {money(product.promo.price)}</Badge>}
          {soldOut && <Badge tone="danger">Agotado</Badge>}
        </div>
      </div>
      <div className="relative shrink-0">
        {product.image_url ? (
          <img src={product.image_url} alt="" loading="lazy" className={cx('size-28 rounded-xl bg-sunken object-cover', soldOut && 'grayscale')} />
        ) : (
          <div className="grid size-28 place-items-center rounded-xl bg-brand-soft text-4xl" aria-hidden>
            💐
          </div>
        )}
        {!soldOut && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAdd();
            }}
            className="absolute -right-1 -bottom-1 inline-flex h-9 items-center gap-1 rounded-full bg-surface pr-3 pl-2 text-sm font-bold text-brand shadow-md ring-1 ring-line transition-transform active:scale-95"
            aria-label={`Agregar ${product.name}`}
          >
            {inCart > 0 ? <span className="tabular grid size-5 place-items-center rounded-full bg-brand text-[11px] text-white">{inCart}</span> : <Plus className="size-4" strokeWidth={3} />}
            Agregar
          </button>
        )}
      </div>
    </article>
  );
}
