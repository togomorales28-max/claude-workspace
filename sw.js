/*
 * Service worker de Burger Steak (tienda + panel).
 *  - Archivos con hash (/assets/*), íconos, fuentes y fotos de demo: caché primero.
 *  - Navegación: red primero; sin conexión, la app desde caché.
 *  - Nunca guarda llamadas a Supabase (pedidos, pagos y menú siempre frescos).
 *  - Notificaciones: al tocarlas abre (o enfoca) el panel.
 */
const VERSION = 'bs-v4';
// Ruta base: "/" o "/claude-workspace/" (GitHub Pages). Todo se resuelve contra el scope del SW.
const BASE = new URL(self.registration.scope).pathname;
const at = (p) => BASE + p.replace(/^\//, '');
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/manifest-panel.webmanifest',
  '/favicon.svg',
  '/icons/icon-192.png',
  '/icons/panel-192.png',
  '/icons/apple-touch-icon.png',
  '/icons/panel-apple-touch-icon.png',
].map(at);

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))),
  );
  // Primera instalación: se activa sola. En actualizaciones espera a que el usuario toque "Actualizar".
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(at('/index.html'), copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(at('/index.html'))) || (await caches.match(BASE)) || Response.error()),
    );
    return;
  }

  if (/^(assets|icons|demo)\//.test(url.pathname.slice(BASE.length)) || /\.(woff2?|svg|png|webp|jpg)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (/\.webmanifest$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match(req)));
  }
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data?.url || at('/admin'), self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const same = list.find((c) => c.url.startsWith(self.location.origin + at('/admin'))) || list[0];
      if (same) return same.focus().then((c) => c?.navigate?.(target).catch(() => c));
      return self.clients.openWindow(target);
    }),
  );
});
