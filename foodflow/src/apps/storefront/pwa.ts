import { useEffect } from 'react';
import { env } from '@/lib/env';
import type { StoreRestaurant } from './data';

/**
 * Cada restaurante se instala como "su" app: nombre, color e ícono propios y
 * apertura directa en su menú. Android/Chrome lee el manifiesto generado aquí;
 * iOS usa apple-touch-icon y apple-mobile-web-app-title.
 */
export function useStorePwa(restaurant: StoreRestaurant | null) {
  useEffect(() => {
    if (!restaurant) return;
    const origin = window.location.origin;
    const single = env.singleRestaurant === restaurant.slug;
    const icon = restaurant.logo_url ? new URL(restaurant.logo_url, origin).href : `${origin}/icons/icon-512.png`;
    const manifest = {
      name: restaurant.name,
      short_name: restaurant.name.slice(0, 12),
      description: restaurant.description ?? `Pide en línea en ${restaurant.name}`,
      start_url: single ? `${origin}/` : `${origin}/r/${restaurant.slug}`,
      scope: single ? `${origin}/` : `${origin}/r/${restaurant.slug}`,
      id: single ? '/' : `/r/${restaurant.slug}`,
      display: 'standalone',
      background_color: '#faf8f5',
      theme_color: restaurant.brand_color,
      lang: 'es-MX',
      icons: [
        { src: `${origin}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${origin}/icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
        ...(restaurant.logo_url ? [{ src: icon, sizes: 'any', type: 'image/webp', purpose: 'any' }] : []),
      ],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));

    const link = upsert('link[rel="manifest"]', () => Object.assign(document.createElement('link'), { rel: 'manifest' }));
    const previousManifest = link.getAttribute('href');
    link.setAttribute('href', url);
    const touch = upsert('link[rel="apple-touch-icon"]', () => Object.assign(document.createElement('link'), { rel: 'apple-touch-icon' }));
    const previousTouch = touch.getAttribute('href');
    touch.setAttribute('href', restaurant.logo_url ?? '/icons/apple-touch-icon.png');
    const title = upsert('meta[name="apple-mobile-web-app-title"]', () => {
      const m = document.createElement('meta');
      m.name = 'apple-mobile-web-app-title';
      return m;
    });
    title.setAttribute('content', restaurant.name);

    return () => {
      URL.revokeObjectURL(url);
      if (previousManifest) link.setAttribute('href', previousManifest);
      if (previousTouch) touch.setAttribute('href', previousTouch);
    };
  }, [restaurant]);
}

function upsert(selector: string, create: () => HTMLElement): HTMLElement {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}
