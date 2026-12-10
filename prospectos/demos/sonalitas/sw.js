/* Service worker de SonAlitas (tienda + panel).
   - Navegación y archivos: red primero; sin conexión, desde caché.
   - Notificaciones: al tocarlas abre (o enfoca) el panel. */
const VERSION = 'sa-v1';
const SHELL = ['index.html', 'panel.html', 'instalar.html', 'datos.js', 'estilos.css', 'manifest-panel.webmanifest',
  'icons/panel-192.png', 'icons/panel-512.png', 'icons/favicon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('panel.html'))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const p = list.find(c => c.url.includes('panel.html')); return p ? p.focus() : clients.openWindow('panel.html');
  }));
});
