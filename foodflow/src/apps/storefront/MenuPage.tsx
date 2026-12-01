import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Phone, Receipt, Search, ShoppingBag, X } from 'lucide-react';
import { describeOpenStatus, WEEKDAY_NAMES } from '@shared/hours.ts';
import { formatMoney } from '@shared/money.ts';
import { cn } from '@/lib/cn';
import { readJSON } from '@/lib/storage';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { env } from '@/lib/env';
import { Sheet } from '@/components/ui';
import type { StoreProduct } from './data';
import { useCart } from './cart';
import { useCartView, useStore } from './store';
import { ProductSheet } from './ProductSheet';
import { CartSheet } from './CartSheet';
import { whatsappLink } from './contact';

export function MenuPage() {
  const { restaurant, categories, products, status, canOrder, hours } = useStore();
  const { count } = useCart();
  const view = useCartView();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<StoreProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [active, setActive] = useState<string | null>(categories[0]?.id ?? null);
  const chips = useRef<HTMLDivElement>(null);

  useDocumentMeta(`${restaurant.name} · Menú y pedidos en línea`, {
    description: restaurant.description ?? `Pide en línea en ${restaurant.name}.`,
    themeColor: restaurant.brand_color,
  });

  const sections = useMemo(() => {
    const byCat = categories.map((c) => ({ category: c, items: products.filter((p) => p.category_id === c.id) }));
    const loose = products.filter((p) => !p.category_id || !categories.some((c) => c.id === p.category_id));
    if (loose.length) byCat.push({ category: { id: 'otros', name: 'Más', description: null, sort_order: 999 }, items: loose });
    return byCat.filter((s) => s.items.length);
  }, [categories, products]);

  const featured = useMemo(() => products.filter((p) => p.is_featured && p.image_url).slice(0, 8), [products]);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return null;
    return products.filter((p) => normalize(`${p.name} ${p.description ?? ''}`).includes(q));
  }, [query, products]);

  // Categoría visible → chip activo (y centrado en la barra).
  useEffect(() => {
    if (results) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id.replace('cat-', ''));
      },
      { rootMargin: '-120px 0px -65% 0px' },
    );
    document.querySelectorAll('[id^="cat-"]').forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [sections, results]);

  useEffect(() => {
    const chip = chips.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    chip?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [active]);

  const last = readJSON<Array<{ product_id: string; quantity: number; option_value_ids: string[]; notes: string }>>(`ff:last:${restaurant.slug}`, []);
  const lastNames = last.map((l) => products.find((p) => p.id === l.product_id)?.name).filter(Boolean) as string[];
  const cart = useCart();
  const recent = readJSON<Array<{ token: string; number: number }>>(`ff:orders:${restaurant.slug}`, []);
  const statusText = !restaurant.accepting_orders && status.open ? 'Pedidos en línea en pausa' : describeOpenStatus(status);
  const wa = restaurant.whatsapp ? whatsappLink(restaurant.whatsapp, `Hola ${restaurant.name}, tengo una pregunta.`) : null;

  return (
    <div className="mx-auto max-w-2xl pb-32">
      {/* Portada */}
      <header>
        <div
          className={cn('relative h-32 bg-brand sm:h-40', !restaurant.cover_url && 'ff-checks')}
          style={restaurant.cover_url ? { backgroundImage: `url(${restaurant.cover_url})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
        >
          {recent.length > 0 && (
            <Link
              to={`pedido/${recent[0]!.token}`}
              className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/35 px-3 text-sm font-medium text-white backdrop-blur"
            >
              <Receipt className="size-4" /> Pedido #{recent[0]!.number}
            </Link>
          )}
        </div>
        <div className="px-4">
          <div className="-mt-10 flex items-end justify-between">
            <div className="relative z-10 grid size-20 place-items-center overflow-hidden rounded-2xl bg-brand shadow-md ring-4 ring-canvas">
              {restaurant.logo_url ? (
                <img src={restaurant.logo_url} alt={`Logo de ${restaurant.name}`} className="size-full object-contain p-1" />
              ) : (
                <span className="font-display text-3xl text-brand-ink">{restaurant.name[0]}</span>
              )}
            </div>
            <div className="flex gap-2 pb-1">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"
                  className="grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink active:scale-95">
                  <WhatsAppIcon className="size-5" />
                </a>
              )}
              {restaurant.phone && (
                <a href={`tel:${restaurant.phone}`} aria-label="Llamar al restaurante"
                  className="grid size-10 place-items-center rounded-full border border-line-strong bg-surface text-ink active:scale-95">
                  <Phone className="size-[18px]" />
                </a>
              )}
            </div>
          </div>

          <h1 className="mt-3 font-display text-[28px] leading-tight font-semibold tracking-tight text-ink">{restaurant.name}</h1>
          {restaurant.description && <p className="mt-1 text-[15px] text-ink-2">{restaurant.description}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
            <button onClick={() => setHoursOpen(true)} className="inline-flex items-center gap-1.5 font-medium text-ink">
              <span className={cn('size-2 rounded-full', canOrder ? 'bg-success' : 'bg-ink-3')} aria-hidden />
              {statusText}
            </button>
            <span className="inline-flex items-center gap-1.5 text-ink-2">
              <Clock className="size-4" /> {restaurant.prep_time_minutes} min
            </span>
            {restaurant.address_line && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${restaurant.name} ${restaurant.address_line} ${restaurant.city ?? ''}`)}`}
                target="_blank" rel="noreferrer"
                className="inline-flex min-w-0 items-center gap-1.5 text-ink-2 underline-offset-4 hover:underline"
              >
                <MapPin className="size-4 shrink-0" /> <span className="truncate">{restaurant.address_line}</span>
              </a>
            )}
          </div>
          <p className="mt-1.5 text-sm text-ink-3">
            {restaurant.pickup_enabled && 'Para recoger'}
            {restaurant.pickup_enabled && restaurant.delivery_enabled && ' · '}
            {restaurant.delivery_enabled && (restaurant.delivery_fee ? `Envío ${formatMoney(restaurant.delivery_fee)}` : 'Envío a domicilio')}
            {' · Pago por transferencia'}
          </p>
        </div>
      </header>

      {!canOrder && (
        <div className="mx-4 mt-4 rounded-control bg-sunken px-4 py-3 text-sm text-ink-2">
          {restaurant.accepting_orders
            ? <>Ahora estamos cerrados. Puedes ver el menú y pedir cuando abramos.</>
            : <>El restaurante pausó los pedidos en línea por un momento. Puedes ver el menú.</>}
        </div>
      )}

      {count === 0 && lastNames.length > 0 && (
        <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-control border border-line bg-surface px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink">¿Lo mismo de la última vez?</p>
            <p className="truncate text-sm text-ink-3">{lastNames.join(', ')}</p>
          </div>
          <button
            onClick={() => { last.forEach((l) => cart.add(l)); setCartOpen(true); }}
            className="h-9 shrink-0 rounded-full bg-brand px-4 text-sm font-medium text-brand-ink active:scale-[0.97] transition-transform duration-150"
          >
            Pedir igual
          </button>
        </div>
      )}

      {/* Buscador + categorías */}
      <div className="sticky top-0 z-20 mt-4 border-b border-line bg-canvas/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="px-4 pt-2">
          <label className="relative block">
            <span className="sr-only">Buscar en el menú</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-3" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en el menú"
              className="h-11 w-full rounded-full border border-line bg-surface pr-10 pl-10 text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
            />
            {query && (
              <button onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-ink-3">
                <X className="size-4" />
              </button>
            )}
          </label>
        </div>
        {!results && (
          <nav ref={chips} aria-label="Categorías" className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-2.5">
            {sections.map(({ category }) => (
              <a
                key={category.id}
                data-cat={category.id}
                href={`#cat-${category.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(`cat-${category.id}`)?.scrollIntoView({ behavior: 'smooth' });
                  setActive(category.id);
                }}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150',
                  active === category.id ? 'bg-ink text-canvas' : 'text-ink-2 hover:bg-sunken',
                )}
              >
                {category.name}
              </a>
            ))}
          </nav>
        )}
      </div>

      {results ? (
        <section className="px-4 pt-4" aria-live="polite">
          <p className="text-sm text-ink-3">{results.length ? `${results.length} resultado${results.length === 1 ? '' : 's'}` : 'Sin resultados'}</p>
          <ul className="divide-y divide-line">
            {results.map((p) => <ProductRow key={p.id} product={p} onOpen={setSelected} />)}
          </ul>
          {!results.length && <p className="py-10 text-center text-ink-2">No encontramos “{query}”. Prueba con otra palabra.</p>}
        </section>
      ) : (
        <>
          {featured.length > 0 && (
            <section className="pt-5" aria-labelledby="featured">
              <h2 id="featured" className="px-4 font-display text-xl font-semibold">Lo más pedido</h2>
              <div className="no-scrollbar mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
                {featured.map((p) => (
                  <button key={p.id} onClick={() => setSelected(p)} className="w-36 shrink-0 snap-start text-left active:scale-[0.98] transition-transform duration-150">
                    <img src={p.image_url!} alt="" loading="lazy" className="aspect-square w-full rounded-control bg-sunken object-cover" />
                    <span className="mt-2 block truncate text-sm font-medium text-ink">{p.name}</span>
                    <span className="block text-sm text-ink-2 tabular">{formatMoney(p.base_price)}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {sections.map(({ category, items }) => (
            <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-28 px-4 pt-7" aria-labelledby={`h-${category.id}`}>
              <h2 id={`h-${category.id}`} className="font-display text-xl font-semibold">{category.name}</h2>
              {category.description && <p className="mt-0.5 text-sm text-ink-3">{category.description}</p>}
              <ul className="mt-1 divide-y divide-line">
                {items.map((p) => <ProductRow key={p.id} product={p} onOpen={setSelected} />)}
              </ul>
            </section>
          ))}
        </>
      )}

      {!env.singleRestaurant && (
        <footer className="px-4 pt-12 text-center text-xs text-ink-3">
          Pedidos en línea con <Link to="/" className="font-medium underline-offset-4 hover:underline">FoodFlow</Link>
        </footer>
      )}

      {/* Carrito flotante */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={() => setCartOpen(true)}
            className="ff-fade mx-auto flex h-14 w-full max-w-2xl items-center justify-between rounded-full bg-brand px-5 text-brand-ink shadow-lg shadow-black/15 active:scale-[0.98] transition-transform duration-150"
          >
            <span className="flex items-center gap-2.5 font-medium">
              <span className="relative">
                <ShoppingBag className="size-5" />
                <span className="absolute -top-2 -right-2.5 grid min-w-5 place-items-center rounded-full bg-brand-ink px-1 text-[11px] font-bold text-brand tabular">{count}</span>
              </span>
              <span className="ml-2">Ver pedido</span>
            </span>
            <span className="font-semibold tabular">{formatMoney(view.subtotal)}</span>
          </button>
        </div>
      )}

      <ProductSheet product={selected} onClose={() => setSelected(null)} />
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} onEdit={(p) => { setCartOpen(false); setSelected(p); }} />

      <Sheet open={hoursOpen} onClose={() => setHoursOpen(false)} title="Horario">
        <ul className="divide-y divide-line px-5 py-2">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => {
            const day = hours.filter((h) => h.weekday === d);
            return (
              <li key={d} className="flex justify-between py-3 text-sm">
                <span className="text-ink">{WEEKDAY_NAMES[d]}</span>
                <span className={cn('tabular', day.length ? 'text-ink' : 'text-ink-3')}>
                  {day.length ? day.map((h) => `${h.opens_at.slice(0, 5)} – ${h.closes_at.slice(0, 5)}`).join(', ') : 'Cerrado'}
                </span>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </div>
  );
}

function ProductRow({ product: p, onOpen }: { product: StoreProduct; onOpen: (p: StoreProduct) => void }) {
  const soldOut = !p.is_available;
  return (
    <li>
      <button
        onClick={() => onOpen(p)}
        className="flex w-full gap-4 py-4 text-left transition-colors duration-150 active:bg-sunken/60"
        aria-label={`${p.name}, ${formatMoney(p.base_price)}${soldOut ? ', agotado' : ''}`}
      >
        <div className={cn('min-w-0 flex-1', soldOut && 'opacity-55')}>
          <h3 className="font-medium text-ink">{p.name}</h3>
          {p.description && <p className="mt-0.5 line-clamp-2 text-sm text-ink-2">{p.description}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink tabular">{formatMoney(p.base_price)}</span>
            {p.promo && (
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
                {p.promo.quantity} × {formatMoney(p.promo.price)}
              </span>
            )}
            {soldOut && <span className="rounded-full bg-sunken px-2 py-0.5 text-xs font-medium text-ink-2">Agotado</span>}
          </div>
        </div>
        {p.image_url && (
          <img src={p.image_url} alt="" loading="lazy" decoding="async"
            className={cn('size-[88px] shrink-0 rounded-control bg-sunken object-cover', soldOut && 'grayscale')} />
        )}
      </button>
    </li>
  );
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5.1 5.2-1.4A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.1.82.83-3-.2-.31a8.2 8.2 0 1 1 6.97 3.82Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3 2.73 2.73 0 0 0-.85 2.03c0 1.2.87 2.36 1 2.52.12.16 1.71 2.62 4.15 3.67 1.54.67 2.15.72 2.92.61.47-.07 1.46-.6 1.66-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}
