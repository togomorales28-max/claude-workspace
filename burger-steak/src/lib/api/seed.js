/**
 * Datos iniciales para el MODO LOCAL (sin Supabase). Se cargan automáticamente
 * cuando el almacenamiento local está vacío, así la app funciona desde el primer segundo.
 * Precios en centavos.
 */
export const DEMO_RESTAURANT_ID = 'rest-burger-steak';
export const DEMO_LOGIN = { email: 'demo@burgersteak.mx', password: 'burger123' };

const R = DEMO_RESTAURANT_ID;
let seq = 0;
const id = (prefix) => `${prefix}-${(++seq).toString(36)}`;

const CATEGORIES = [
  ['cat-hamb', 'Hamburguesas'],
  ['cat-combos', 'Combos'],
  ['cat-papas', 'Papas'],
  ['cat-boneless', 'Boneless'],
  ['cat-ensaladas', 'Ensaladas'],
  ['cat-extras', 'Extras'],
  ['cat-malteadas', 'Malteadas'],
  ['cat-bebidas', 'Bebidas'],
];

function group(name, kind, min, max, values) {
  return {
    id: id('opt'),
    name,
    kind,
    min_select: min,
    max_select: max,
    sort_order: 0,
    values: values.map(([vname, delta = 0, isDefault = false], i) => ({
      id: id('val'),
      name: vname,
      price_delta: delta,
      is_default: isDefault,
      is_available: true,
      sort_order: i,
    })),
  };
}

const burgerOptions = () =>
  [
    group('Término de la carne', 'preparation', 1, 1, [['Término medio', 0, true], ['Tres cuartos'], ['Bien cocida']]),
    group('Ingredientes', 'ingredients', 0, 6, [
      ['Cebolla', 0, true],
      ['Tomate', 0, true],
      ['Lechuga', 0, true],
      ['Pepinillos', 0, true],
      ['Mayonesa', 0, true],
    ]),
    group('Extras', 'extras', 0, 4, [['Tocino', 2500], ['Queso extra', 1500], ['Jalapeños', 1000], ['Aguacate', 2000]]),
  ].map((g, i) => ({ ...g, sort_order: i }));

const salsa = () => [group('Salsa', 'preparation', 1, 1, [['Búfalo', 0, true], ['BBQ'], ['Especial'], ['Mango habanero']])];

const P = (category_id, name, price, description, extra = {}) => ({
  id: id('prod'),
  restaurant_id: R,
  category_id,
  name,
  description,
  base_price: price,
  image_url: extra.image ?? null,
  is_active: true,
  is_available: true,
  is_featured: extra.featured ?? false,
  promo: null,
  options: extra.options ?? [],
});

const PRODUCTS = [
  P('cat-hamb', 'Cowboy', 14000, 'Carne de res a la parrilla, tocino, aros de cebolla, queso cheddar y salsa BBQ.', {
    image: '/demo/burger-steak/cowboy.webp',
    featured: true,
    options: burgerOptions(),
  }),
  P('cat-hamb', 'Gula', 16000, 'Doble carne, doble queso, tocino y salsa de la casa. Para los de buen diente.', {
    image: '/demo/burger-steak/gula.webp',
    featured: true,
    options: burgerOptions(),
  }),
  P('cat-hamb', 'Sencilla', 11000, 'Carne de res, queso americano, lechuga, tomate y cebolla.', { options: burgerOptions() }),
  P('cat-hamb', 'Mexicana', 14000, 'Con guacamole, jalapeños y queso asadero.', { options: burgerOptions() }),
  P('cat-hamb', 'Hawaiana', 14000, 'Piña asada, jamón y queso.', { options: burgerOptions() }),
  P('cat-hamb', 'Buffalo Burger', 14000, 'Pollo crujiente bañado en salsa búfalo y aderezo ranch.', { options: burgerOptions() }),
  P('cat-hamb', 'Especial con tocino', 14000, 'Carne de res, tocino crujiente y queso.', { options: burgerOptions() }),
  P('cat-hamb', 'Club Sandwich', 14000, 'Jamón, pollo, tocino, queso, lechuga y tomate. Con papas.', {
    image: '/demo/burger-steak/club-sandwich.webp',
  }),
  P('cat-combos', 'House Sampler', 32000, 'Boneless, dedos de queso, aros de cebolla y papas para compartir.', {
    image: '/demo/burger-steak/house-sampler.webp',
    featured: true,
  }),
  P('cat-combos', 'Súper combo', 17500, 'Hamburguesa sencilla, papas y refresco.', { image: '/demo/burger-steak/super-combo.webp' }),
  P('cat-combos', 'Mega combo', 22000, 'Hamburguesa especial, papas grandes y refresco.', { image: '/demo/burger-steak/mega-combo.webp' }),
  P('cat-combos', 'Combo pareja', 32000, '2 hamburguesas, papas para compartir y 2 refrescos.', { image: '/demo/burger-steak/combo-pareja.webp' }),
  P('cat-combos', 'Combo familiar', 51000, '4 hamburguesas, 2 órdenes de papas y refresco de 2 L.', { image: '/demo/burger-steak/combo-familiar.webp' }),
  P('cat-combos', 'Mega sampler', 62000, 'Todo lo bueno de la casa en una sola charola.'),
  P('cat-papas', 'Papas Flamin Hot', 12000, 'Papas a la francesa con polvo Flamin Hot y queso.', {
    image: '/demo/burger-steak/papas-flamin-hot.webp',
    featured: true,
  }),
  P('cat-papas', 'Papas especiales', 17000, 'Papas con boneless, queso y tu salsa favorita.', {
    image: '/demo/burger-steak/papas-especiales.webp',
    options: salsa(),
  }),
  P('cat-papas', 'Orden de papas', 7000, 'Papas a la francesa clásicas.'),
  P('cat-papas', 'Salchipapas', 14000, 'Papas con salchicha asada, queso y aderezos.'),
  P('cat-boneless', 'Boneless orden chica', 15000, 'Trozos de pechuga empanizados con tu salsa favorita.', { options: salsa() }),
  P('cat-boneless', 'Boneless orden grande', 18000, 'La orden grande, ideal para compartir.', { options: salsa() }),
  P('cat-ensaladas', 'Ensalada boneless', 16000, 'Lechugas, verduras frescas y boneless.', { image: '/demo/burger-steak/ensalada-boneless.webp' }),
  P('cat-ensaladas', 'Ensalada a la plancha', 16000, 'Lechugas, verduras frescas y pechuga a la plancha.'),
  P('cat-extras', 'Cajita kids', 15000, 'Mini hamburguesa o boneless, papas y jugo.', {
    image: '/demo/burger-steak/cajita-kids.webp',
    options: [group('Elige', 'custom', 1, 1, [['Hamburguesa', 0, true], ['Boneless naturales']])],
  }),
  P('cat-extras', 'Aros de cebolla', 10000, 'Crujientes, con aderezo.'),
  P('cat-extras', 'Dedos de queso', 11000, 'Queso mozzarella empanizado con salsa marinara.'),
  P('cat-malteadas', 'Malteada', 9000, 'Malteada cremosa de 16 oz.', {
    image: '/demo/burger-steak/malteada.webp',
    options: [group('Sabor', 'preparation', 1, 1, [['Fresa', 0, true], ['Vainilla'], ['Chocolate']])],
  }),
  P('cat-bebidas', 'Soda de lata', 3500, ''),
  P('cat-bebidas', 'Soda de 600 ml', 4000, ''),
  P('cat-bebidas', 'Soda de 2 L', 6500, ''),
  P('cat-bebidas', 'Soda de 3 L', 8500, ''),
  P('cat-bebidas', 'Agua fresca', 3000, 'Del día.'),
  P('cat-bebidas', 'Té chico', 3000, ''),
  P('cat-bebidas', 'Té grande', 4000, ''),
].map((p, i) => ({ ...p, sort_order: i }));

export function buildSeed() {
  const now = new Date().toISOString();
  return {
    version: 2,
    users: [],
    profiles: [],
    memberships: [],
    restaurants: [
      {
        id: R,
        slug: 'burger-steak',
        name: 'Burger Steak',
        description: 'Hamburguesas, boneless, combos y papas en Nogales, Sonora.',
        logo_url: '/demo/burger-steak/logo.webp',
        cover_url: null,
        brand_color: '#c8102e',
        phone: '6311686022',
        whatsapp: '5216311686022',
        email: null,
        address_line: 'Plaza San Miguel, locales 1 y 2, Col. San Miguel',
        city: 'Nogales, Sonora',
        timezone: 'America/Hermosillo',
        currency: 'MXN',
        status: 'active',
        accepting_orders: true,
        store_mode: 'open',
        payment_methods: ['cash', 'card', 'transfer'],
        pickup_enabled: true,
        delivery_enabled: true,
        delivery_fee: 3000,
        free_delivery_from: null,
        min_order_amount: 0,
        prep_time_minutes: 25,
        delivery_time_minutes: 45,
        delivery_area_note: 'Envíos dentro de Nogales.',
        plan_id: 'pro',
        created_at: now,
      },
    ],
    hours: [0, 2, 3, 4, 5, 6].map((weekday) => ({ restaurant_id: R, weekday, opens_at: '11:15', closes_at: '20:00' })),
    banks: [
      {
        restaurant_id: R,
        bank_name: 'BBVA',
        account_holder: 'Burger Steak',
        clabe: '012345678901234567',
        card_number: '4152313412345678',
        instructions: 'Envía tu comprobante por WhatsApp para preparar tu pedido.',
      },
    ],
    categories: CATEGORIES.map(([cid, name], i) => ({ id: cid, restaurant_id: R, name, description: null, sort_order: i, is_active: true })),
    products: PRODUCTS,
    orders: [],
    counters: { [R]: 1001 },
  };
}
