/* Menú de SonAlitas (tomado de las fotos de su menú) y almacenamiento compartido
   entre la tienda del cliente (index.html) y el panel del vendedor (panel.html). */
const SALSAS = ['Buffalo', 'Buffalo Chiltepín', 'BBQ', 'Mango Habanero', 'Parmesano Chiltepín'];
const una = (titulo, opciones) => ({ titulo, min: 1, max: 1, opciones });
const salsa = una('Elige tu salsa', SALSAS);

const MENU = [
  { cat: 'Combos', icon: 'combo', items: [
    { id: 'sonalitas', n: 'SonAlitas', top: true, d: 'Hamburguesa de carne 100% res a la plancha con queso amarillo, queso blanco y un toque de BBQ. Con papas a la francesa y boneless o alitas bañados en salsa a elegir.', p: 165,
      grupos: [{ titulo: '¿Con boneless o con alitas?', min: 1, max: 1, opciones: [['Con boneless', 0], ['Con alitas', 14]] }, salsa] },
    { id: 'h631', n: 'Hamburguesa 631', d: 'Carne 100% res a la plancha con queso amarillo, queso blanco y un toque de BBQ. Con papas a la francesa con trocitos de boneless bañados en salsa a elegir.', p: 175, grupos: [salsa] } ] },
  { cat: 'Boneless y alitas', icon: 'wing', items: [
    { id: 'boneless', n: 'Boneless', d: 'Pechuga empanizada bañada en salsa a escoger, con papas a la francesa, zanahoria y aderezo ranch.', p: 140, grupos: [salsa] },
    { id: 'alitas', n: 'Alitas (10 pz)', d: '10 alitas bañadas en salsa a escoger, con papas a la francesa, zanahoria y aderezo ranch.', p: 155, grupos: [salsa] } ] },
  { cat: 'Sampler', icon: 'combo', items: [
    { id: 'samchico', n: 'Sampler Chico', d: '30 boneless en 4 salsas a elegir, orden grande de papas a la francesa, ranch, chipotle y zanahoria.', p: 350,
      grupos: [{ titulo: 'Elige tus salsas', min: 1, max: 4, opciones: SALSAS }] },
    { id: 'samjumbo', n: 'Sampler Jumbo', d: '1 hamburguesa, 30 boneless en 2 salsas a elegir, dedos de queso, aros de cebolla, papas fritas, ranch, chipotle, zanahoria y chiles caribe.', p: 555,
      grupos: [{ titulo: 'Elige tus salsas', min: 1, max: 2, opciones: SALSAS }] } ] },
  { cat: 'Hamburguesas', icon: 'burger', items: [
    { id: 'sencilla', n: 'Sencilla', d: 'Carne 100% res a la plancha con queso amarillo, queso blanco y un toque de BBQ. Con papas a la francesa y un chile caribe.', p: 110 },
    { id: 'doble', n: 'Doble', d: 'Doble carne 100% res con queso amarillo, queso blanco y un toque de BBQ. Con papas a la francesa y un chile caribe.', p: 130 },
    { id: 'cheetos', n: "Cheeto's Flamin' Hot", d: 'Carne 100% res a la plancha con Cheetos Flamin’ Hot bañada en queso amarillo. Con papas a la francesa.', p: 145 },
    { id: 'pollo', n: 'De pollo', d: 'Pechuga de pollo empanizada bañada en salsa, con lechuga y queso. Con papas a la francesa.', p: 120,
      grupos: [una('Elige la salsa', ['Buffalo', 'BBQ', 'Natural'])] } ] },
  { cat: 'Hamburguesas de la casa', icon: 'burger', items: [
    { id: 'baconion', n: 'Baconion', nueva: true, d: 'La nueva de la casa.', p: 155 },
    { id: 'crujiente', n: 'Crujiente', d: 'Hamburguesa de la casa.', p: 155 },
    { id: 'clasica', n: 'Clásica', d: 'Hamburguesa de la casa.', p: 125 },
    { id: 'sonorense', n: 'Sonorense', d: 'Hamburguesa de la casa.', p: 155 },
    { id: 'monster', n: 'Monster', d: 'Hamburguesa de la casa.', p: 165 } ] },
  { cat: 'Papas', icon: 'fries', items: [
    { id: 'papas631', n: 'Papas 631', top: true, d: 'Papas con boneless bañados, con queso, aderezo ranch y trocitos de tocino.', p: 155, grupos: [salsa] },
    { id: 'papasfh', n: "Papas 631 Flamin' Hot", d: 'Las Papas 631 con Flamin’ Hot.', p: 165 },
    { id: 'tosti', n: 'Tosti-Boneless', d: 'Tostitos con boneless.', p: 145, grupos: [salsa] },
    { id: 'quesab', n: 'Quesadilla Boneless', d: 'Quesadilla con boneless.', p: 115, grupos: [salsa] } ] },
  { cat: 'Ensaladas', icon: 'salad', items: [
    { id: 'ensbon', n: 'Ensalada de boneless', d: 'Balance con mucho sabor.', p: 155, grupos: [salsa] },
    { id: 'enspech', n: 'Ensalada de pechuga', d: 'Balance con mucho sabor.', p: 150 } ] },
  { cat: 'Caldos', icon: 'soup', items: [
    { id: 'marinera', n: 'Sopa Marinera', top: true, d: 'Caldo de mariscos con camarón, pulpo y más.', p: 125 },
    { id: 'marinera2', n: '2 Sopas Marineras', promo: true, d: 'Promoción: 2 sopas marineras.', p: 235 },
    { id: 'cahucam', n: 'Cahuamanta con camarón', d: '', p: 120 },
    { id: 'cahuamanta', n: 'Cahuamanta', d: '', p: 105 },
    { id: 'sopacam', n: 'Sopa de camarón', d: '', p: 155 },
    { id: 'albondigas', n: 'Albóndigas', d: '', p: 150 },
    { id: 'consome', n: 'Consomé bichi', d: '', p: 30 } ] },
  { cat: 'Para los peques', icon: 'kids', items: [
    { id: 'peques', n: 'Combo Peques', d: '1 hamburguesa mini de carne o pollo, papas fritas, 1 jugo de frutas y 1 nieve.', p: 100,
      grupos: [una('¿De carne o de pollo?', ['Carne', 'Pollo'])] },
    { id: 'nuggets', n: 'Nuggets de pollo', d: '6 piezas de crujientes nuggets de pollo con papas a la francesa.', p: 89 } ] },
  { cat: 'Adicionales', icon: 'fries', items: [
    { id: 'dedo1', n: 'Dedo de queso (1 pz)', d: 'Tira de queso mozzarella empanizada.', p: 18 },
    { id: 'dedo5', n: 'Dedos de queso (5 pz)', d: '5 tiras de queso mozzarella empanizadas, con aderezo.', p: 85 },
    { id: 'aros', n: 'Aros de cebolla (10 pz)', d: '10 crujientes aros de cebolla con aderezo.', p: 60 } ] },
  { cat: 'Milkshakes', icon: 'shake', items: [
    { id: 'msfresa', n: 'Milkshake de fresa', d: '', p: 85 },
    { id: 'msvain', n: 'Milkshake de vainilla', d: '', p: 85 },
    { id: 'msoreo', n: 'Milkshake de Oreo', d: '', p: 85 },
    { id: 'msmagnum', n: 'Milkshake Magnum', d: '', p: 99 },
    { id: 'msbubu', n: 'Milkshake Bubulubu', d: '', p: 99 } ] },
  { cat: 'Bebidas', icon: 'drink', items: [
    { id: 'limnat', n: 'Limonada natural', d: '', p: 40 },
    { id: 'limcham', n: 'Limonada chamoyada', d: '', p: 45 },
    { id: 'limrosa', n: 'Limonada rosa', d: '', p: 45 },
    { id: 'pina', n: 'Agua de piña', d: '', p: 40 },
    { id: 'jamaica', n: 'Agua de jamaica', d: '', p: 40 },
    { id: 'horchata', n: 'Horchata', d: '', p: 40 },
    { id: 'te', n: 'Té helado', d: '', p: 35 },
    { id: 'refresco', n: 'Refresco', d: '', p: 36, grupos: [una('Elige tu refresco', ['Coca-Cola', 'Coca-Cola sin azúcar', 'Fanta fresa', 'Fanta naranja', 'Sprite'])] } ] }
];

const ICONS = {
  soup: '<svg viewBox="0 0 60 60"><path d="M22 10c-3 4 3 6 0 10M30 8c-3 4 3 6 0 10M38 10c-3 4 3 6 0 10" stroke="#c9c2b8" stroke-width="2.5" stroke-linecap="round" fill="none"/><path d="M6 28h48c0 13-11 22-24 22S6 41 6 28z" fill="#fff"/><path d="M9 28h42c-1 9-10 16-21 16S10 37 9 28z" fill="#f08a3c"/><path d="M20 32c2-3 6-3 7 0-1 3-5 3-7 0z" fill="#ffb3a0"/><path d="M33 34c2-3 6-3 7 0-1 3-5 3-7 0z" fill="#ffb3a0"/><circle cx="29" cy="38" r="2" fill="#5fa83a"/></svg>',
  wing: '<svg viewBox="0 0 60 60"><path d="M9 33c0-13 15-20 27-18 9 2 16 8 18 15 2 6-3 11-9 10-5 0-7-3-11-3-6 0-10 6-17 5-5-1-8-4-8-9z" fill="#ffd9a0"/><path d="M15 29c4-6 12-9 20-7" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="26" cy="32" r="1.8" fill="#c2401a"/><circle cx="36" cy="28" r="1.6" fill="#c2401a"/></svg>',
  burger: '<svg viewBox="0 0 60 60"><path d="M9 27c0-11 10-16 21-16s21 5 21 16z" fill="#ffc46b"/><rect x="7" y="28" width="46" height="6" rx="3" fill="#86c34f"/><rect x="8" y="34" width="44" height="5" rx="2.5" fill="#ffd23d"/><rect x="8" y="38" width="44" height="7" rx="3.5" fill="#7a3415"/><path d="M9 45h42c0 5-4 8-9 8H18c-5 0-9-3-9-8z" fill="#ffc46b"/><circle cx="23" cy="19" r="1.5" fill="#fff"/><circle cx="32" cy="16" r="1.5" fill="#fff"/><circle cx="39" cy="20" r="1.5" fill="#fff"/></svg>',
  fries: '<svg viewBox="0 0 60 60"><g fill="#ffd84d"><rect x="16" y="9" width="5" height="25" rx="2"/><rect x="23" y="6" width="5" height="28" rx="2"/><rect x="30" y="8" width="5" height="26" rx="2"/><rect x="37" y="11" width="5" height="23" rx="2"/></g><path d="M13 28h34l-4 23H17z" fill="#fff"/><path d="M13 28h34l-1 5H14z" fill="#e2412f"/><path d="M20 37h4v4h-4zm8 0h4v4h-4zm8 0h4v4h-4zm-12 7h4v4h-4zm8 0h4v4h-4z" fill="#e2412f"/></svg>',
  combo: '<svg viewBox="0 0 60 60"><path d="M4 33c0-8 9-12 17-11 6 1 11 5 12 10 1 4-2 7-6 7-3 0-5-2-8-2-4 0-7 4-11 3-3-1-4-4-4-7z" fill="#ffd9a0"/><path d="M29 22c0-7 6-10 13-10s13 3 13 10z" fill="#ffc46b"/><rect x="28" y="23" width="28" height="5" rx="2.5" fill="#7a3415"/><path d="M29 29h26c0 4-3 6-6 6H35c-3 0-6-2-6-6z" fill="#ffc46b"/><path d="M14 40h20l-3 14H17z" fill="#e2412f"/><g fill="#ffd84d"><rect x="18" y="32" width="3" height="9" rx="1.5"/><rect x="23" y="30" width="3" height="11" rx="1.5"/><rect x="28" y="33" width="3" height="8" rx="1.5"/></g></svg>',
  salad: '<svg viewBox="0 0 60 60"><path d="M8 30h44c0 12-10 20-22 20S8 42 8 30z" fill="#fff"/><path d="M8 30h44c0 2 0 3-1 5H9c-1-2-1-3-1-5z" fill="#e2412f"/><circle cx="20" cy="25" r="8" fill="#86c34f"/><circle cx="32" cy="22" r="9" fill="#5fa83a"/><circle cx="42" cy="26" r="7" fill="#86c34f"/><circle cx="27" cy="27" r="3" fill="#e2412f"/><circle cx="38" cy="28" r="3" fill="#ffd9a0"/></svg>',
  kids: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="20" fill="#ffd23d"/><circle cx="23" cy="26" r="2.5" fill="#1b1b1b"/><circle cx="37" cy="26" r="2.5" fill="#1b1b1b"/><path d="M21 35c5 6 13 6 18 0" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="18" cy="33" r="3" fill="#ff8a7a"/><circle cx="42" cy="33" r="3" fill="#ff8a7a"/></svg>',
  shake: '<svg viewBox="0 0 60 60"><path d="M18 12c0-5 24-5 24 0 3 0 4 3 3 5H15c-1-2 0-5 3-5z" fill="#fff"/><path d="M16 18h28l-4 34H20z" fill="#f4dfe8"/><path d="M17 26h26l-3 26H20z" fill="#e88ab0"/><rect x="33" y="2" width="3" height="18" rx="1.5" fill="#e2412f" transform="rotate(14 34 11)"/><circle cx="30" cy="9" r="4" fill="#e2412f"/></svg>',
  drink: '<svg viewBox="0 0 60 60"><path d="M17 16h26l-3 36H20z" fill="#fff"/><path d="M18 26h24l-2 26H20z" fill="#ffd23d"/><circle cx="26" cy="36" r="3" fill="#fff" fill-opacity=".7"/><circle cx="34" cy="44" r="2" fill="#fff" fill-opacity=".7"/><rect x="32" y="4" width="3" height="18" rx="1.5" fill="#e2412f" transform="rotate(12 33 13)"/><path d="M40 16a6 6 0 1 1 0-1" fill="#86c34f"/></svg>'
};

const NEGOCIO = {
  nombre: 'SonAlitas',
  direccion: 'Av. Álvaro Obregón 1775, Nogales, Son.',
  whatsapp: '526311629533',
  clabeDemo: '012180001234567897',
  bancoDemo: 'BBVA México'
};

/* Almacenamiento: el cliente y el panel leen y escriben lo mismo. */
const KEY = 'sonalitas.demo.v1';
const AJUSTES_BASE = { abierta: true, prep: 20, entrega: 35, envio: 30, minimo: 0, agotados: [], whatsapp: NEGOCIO.whatsapp };
const DB = {
  leer() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); return { pedidos: d.pedidos || [], ajustes: { ...AJUSTES_BASE, ...(d.ajustes || {}) }, folio: d.folio || 100 }; }
    catch (e) { return { pedidos: [], ajustes: { ...AJUSTES_BASE }, folio: 100 }; }
  },
  guardar(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} DB._canal && DB._canal.postMessage('cambio'); },
  alCambiar(fn) {
    addEventListener('storage', e => { if (e.key === KEY) fn(); });
    try { DB._canal = new BroadcastChannel(KEY); DB._canal.onmessage = fn; } catch (e) {}
    setInterval(fn, 4000);
  }
};

const ITEMS = Object.fromEntries(MENU.flatMap(c => c.items.map(i => [i.id, { ...i, icon: c.icon, cat: c.cat }])));
const money = n => '$' + Number(n).toLocaleString('es-MX');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const optNombre = o => Array.isArray(o) ? o[0] : o;
const optPrecio = o => Array.isArray(o) ? o[1] : 0;
const ETAPAS = { nuevo: 'Recibido', preparando: 'En preparación', listo: 'Listo para recoger', camino: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' };
