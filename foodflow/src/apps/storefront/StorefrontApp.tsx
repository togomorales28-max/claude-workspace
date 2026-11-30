import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { Skeleton } from '@/components/ui';
import { ErrorState } from '@/components/ui/Controls';
import { errorMessage } from '@/lib/api';
import { env, isSupabaseConfigured } from '@/lib/env';
import { BuildStatus } from '@/components/BuildStatus';
import { loadStore, StoreNotFound, type StoreData } from './data';
import { CartProvider } from './cart';
import { readableOn, StoreProvider } from './store';
import { MenuPage } from './MenuPage';
import { CheckoutPage } from './CheckoutPage';
import { OrderPage } from './OrderPage';
import { useStorePwa } from './pwa';

type State = { kind: 'loading' } | { kind: 'ready'; data: StoreData } | { kind: 'missing' } | { kind: 'error'; message: string };

export function StorefrontApp() {
  const params = useParams();
  const slug = env.singleRestaurant || params.slug || '';
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(() => {
    setState({ kind: 'loading' });
    loadStore(slug)
      .then((data) => setState({ kind: 'ready', data }))
      .catch((e) => setState(e instanceof StoreNotFound ? { kind: 'missing' } : { kind: 'error', message: errorMessage(e) }));
  }, [slug]);

  useEffect(() => {
    if (isSupabaseConfigured) load();
  }, [load]);

  // Precios, fotos, agotados y horario cambian desde el panel: la tienda se
  // actualiza sola cada 30 s y al volver a la pestaña (sin perder el carrito).
  useEffect(() => {
    if (state.kind !== 'ready') return;
    const refresh = () => {
      if (document.visibilityState === 'visible') loadStore(slug).then((data) => setState({ kind: 'ready', data })).catch(() => {});
    };
    const id = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [slug, state.kind]);

  useStorePwa(state.kind === 'ready' ? state.data.restaurant : null);

  if (!isSupabaseConfigured) return <BuildStatus area="Tienda del restaurante" phase="Configuración" />;

  const brand = state.kind === 'ready' ? state.data.restaurant.brand_color : '#b4381f';
  const style = { '--brand': brand, '--brand-ink': readableOn(brand) } as CSSProperties;

  return (
    <div data-theme-root className="theme-store min-h-dvh bg-canvas" style={style}>
      {state.kind === 'loading' && <MenuSkeleton />}
      {state.kind === 'error' && <ErrorState message={state.message} onRetry={load} />}
      {state.kind === 'missing' && (
        <main className="grid min-h-dvh place-items-center p-6 text-center">
          <div>
            <h1 className="font-display text-2xl">Este restaurante no está disponible</h1>
            <p className="mt-2 text-ink-2">Revisa el enlace o pregúntale al restaurante por su menú en línea.</p>
            <Link to="/" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">Ir al inicio</Link>
          </div>
        </main>
      )}
      {state.kind === 'ready' && (
        <StoreProvider data={state.data}>
          <CartProvider slug={slug}>
            <Routes>
              <Route index element={<MenuPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="pedido/:token" element={<OrderPage />} />
              <Route path="*" element={<MenuPage />} />
            </Routes>
          </CartProvider>
        </StoreProvider>
      )}
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-2xl" aria-busy="true" aria-label="Cargando menú">
      <Skeleton className="h-36 rounded-none" />
      <div className="space-y-3 px-4 pt-14">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="flex gap-2 pt-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-24 rounded-full" />)}</div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-4 py-3">
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-full" /><Skeleton className="h-4 w-16" /></div>
            <Skeleton className="size-22 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
