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
  P('cat-hamb', 'Cowboy', 14000, 'Carne de res, tocino, aros de cebolla y salsa BBQ. Incluye papas.', {
    image: '/demo/burger-steak/cowboy.webp',
    featured: true,
    options: burgerOptions(),
  }),
  P('cat-hamb', 'Gula', 16000, 'Doble carne de res y doble tocino. Incluye papas.', {
    image: '/demo/burger-steak/gula.webp',
    featured: true,
    options: burgerOptions(),
  }),
  P('cat-hamb', 'Sencilla', 11000, 'Carne de res. Incluye papas.', { options: burgerOptions() }),
  P('cat-hamb', 'Mexicana', 14000, 'Guacamole y tocino. Incluye papas.', { options: burgerOptions() }),
  P('cat-hamb', 'Hawaiana', 14000, 'Piña y tocino. Incluye papas.', { options: burgerOptions() }),
  P('cat-hamb', 'Buffalo Burger', 14000, 'Boneless en salsa búfalo, ranch y vegetales. Incluye papas.', { options: burgerOptions() }),
  P('cat-hamb', 'Especial con tocino', 14000, 'Incluye papas.', { options: burgerOptions() }),
  P('cat-hamb', 'Club Sandwich', 14000, 'Incluye papas.', {
    image: '/demo/burger-steak/club-sandwich.webp',
  }),
  P('cat-combos', 'House Sampler', 32000, 'Boneless, 4 dedos de queso, 5 aros de cebolla y papas fritas.', {
    image: '/demo/burger-steak/house-sampler.webp',
    featured: true,
  }),
  P('cat-combos', 'Súper combo', 17500, 'Hamburguesa, boneless y papas.', { image: '/demo/burger-steak/super-combo.webp' }),
  P('cat-combos', 'Mega combo', 22000, 'Hamburguesa, boneless, papas fritas, dedos de queso, aros de cebolla y refresco.', { image: '/demo/burger-steak/mega-combo.webp' }),
  P('cat-combos', 'Combo pareja', 32000, '2 hamburguesas, papas fritas, boneless y aros de cebolla.', { image: '/demo/burger-steak/combo-pareja.webp' }),
  P('cat-combos', 'Combo familiar', 51000, '4 hamburguesas, boneless, papas fritas, papas sazonadas y aros de cebolla.', { image: '/demo/burger-steak/combo-familiar.webp' }),
  P('cat-combos', 'Mega sampler', 62000, 'Boneless, papas fritas, 6 dedos de queso, 10 aros de cebolla y 8 aderezos.'),
  P('cat-papas', 'Papas Flamin Hot', 12000, 'Papas fritas, Sabritas Flamin Hot y queso amarillo.', {
    image: '/demo/burger-steak/papas-flamin-hot.webp',
    featured: true,
  }),
  P('cat-papas', 'Papas especiales', 17000, 'Papas fritas, boneless, queso amarillo, aderezo ranch y salsa a elegir.', {
    image: '/demo/burger-steak/papas-especiales.webp',
    options: salsa(),
  }),
  P('cat-papas', 'Orden de papas', 7000, ''),
  P('cat-papas', 'Salchipapas', 14000, 'Papas fritas, salchicha, tocino, aguacate, aderezo ranch y salsa búfalo.'),
  P('cat-boneless', 'Boneless orden chica', 15000, 'Acompañada de papas fritas y aderezo ranch.', { options: salsa() }),
  P('cat-boneless', 'Boneless orden grande', 18000, 'Acompañada de papas fritas y 2 aderezos ranch.', { options: salsa() }),
  P('cat-ensaladas', 'Ensalada boneless', 16000, '', { image: '/demo/burger-steak/ensalada-boneless.webp' }),
  P('cat-ensaladas', 'Ensalada a la plancha', 16000, ''),
  P('cat-extras', 'Cajita kids', 15000, 'Hamburguesa o boneless naturales, papas, jugo y sorpresa.', {
    image: '/demo/burger-steak/cajita-kids.webp',
    options: [group('Elige', 'custom', 1, 1, [['Hamburguesa', 0, true], ['Boneless naturales']])],
  }),
  P('cat-extras', 'Aros de cebolla', 10000, '5 piezas.'),
  P('cat-extras', 'Dedos de queso', 11000, '5 piezas.'),
  P('cat-malteadas', 'Malteada', 9000, 'Fresa, vainilla o chocolate.', {
    image: '/demo/burger-steak/malteada.webp',
    options: [group('Sabor', 'preparation', 1, 1, [['Fresa', 0, true], ['Vainilla'], ['Chocolate']])],
  }),
  P('cat-bebidas', 'Soda de lata', 3500, ''),
  P('cat-bebidas', 'Soda de 600 ml', 4000, ''),
  P('cat-bebidas', 'Soda de 2 L', 6500, ''),
  P('cat-bebidas', 'Soda de 3 L', 8500, ''),
  P('cat-bebidas', 'Agua fresca', 3000, ''),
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
