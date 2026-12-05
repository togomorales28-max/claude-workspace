/**
 * Datos iniciales para el MODO DEMO (sin Supabase). Se cargan automáticamente
 * cuando el almacenamiento local está vacío, así la app funciona desde el primer segundo.
 * Precios en centavos. Los 8 arreglos son de EJEMPLO: cámbialos desde el panel (Catálogo).
 */
export const DEMO_RESTAURANT_ID = 'rest-floreria-shanon';
export const DEMO_LOGIN = { email: 'demo@floreriashanon.mx', password: 'shanon123' };

const R = DEMO_RESTAURANT_ID;
let seq = 0;
const id = (prefix) => `${prefix}-${(++seq).toString(36)}`;

const CATEGORIES = [
  ['cat-ramos', 'Ramos'],
  ['cat-arreglos', 'Arreglos'],
  ['cat-cajas', 'Cajas y canastas'],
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

/**
 * Opciones de cada arreglo: Tamaño (con precio extra), Tipo de flor, Color y Extras con precio.
 * `flowers` y `colors` cambian por arreglo; tamaños y extras son iguales para todos.
 */
export const floristOptions = ({ flowers = ['Rosas', 'Tulipanes', 'Girasoles', 'Lilis', 'Mixtas'], colors = ['Rojo', 'Rosa', 'Blanco', 'Amarillo', 'Morado'], sizes = [0, 25000, 55000] } = {}) =>
  [
    group('Tamaño', 'size', 1, 1, [
      ['Chico', sizes[0], true],
      ['Mediano', sizes[1]],
      ['Grande', sizes[2]],
    ]),
    group('Tipo de flor', 'preparation', 1, 1, flowers.map((f, i) => [f, 0, i === 0])),
    group('Color', 'custom', 1, 1, colors.map((c, i) => [c, 0, i === 0])),
    group('Extras', 'extras', 0, 4, [
      ['Globo', 8000],
      ['Chocolates', 12000],
      ['Peluche', 18000],
      ['Vino', 35000],
    ]),
  ].map((g, i) => ({ ...g, sort_order: i }));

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
  options: floristOptions(extra.opts),
});

const IMG = (f) => `/demo/floreria-shanon/${f}.webp`;

/** Arreglos de EJEMPLO (nombre, descripción, precio base = tamaño chico). */
export const SAMPLE_PRODUCTS = [
  P('cat-ramos', 'Ramo Clásico de Rosas (ejemplo)', 65000, 'EJEMPLO · 12 rosas con follaje y papel coreano. Cámbialo desde el panel.', {
    image: IMG('ramo-rosas'),
    featured: true,
    opts: { flowers: ['Rosas'], colors: ['Rojo', 'Rosa', 'Blanco', 'Amarillo'] },
  }),
  P('cat-ramos', 'Ramo de Girasoles (ejemplo)', 55000, 'EJEMPLO · Girasoles con flor de relleno y listón.', {
    image: IMG('girasoles'),
    featured: true,
    opts: { flowers: ['Girasoles', 'Girasoles y rosas'], colors: ['Amarillo', 'Amarillo y blanco'] },
  }),
  P('cat-ramos', 'Tulipanes Primavera (ejemplo)', 79000, 'EJEMPLO · Tulipanes holandeses en ramo envuelto.', {
    image: IMG('tulipanes'),
    opts: { flowers: ['Tulipanes'], colors: ['Rosa', 'Blanco', 'Morado', 'Amarillo', 'Rojo'] },
  }),
  P('cat-arreglos', 'Arreglo Amor Eterno (ejemplo)', 89000, 'EJEMPLO · Rosas en base de cerámica con follaje fino.', {
    image: IMG('amor-eterno'),
    featured: true,
    opts: { flowers: ['Rosas', 'Rosas y lilis'] },
  }),
  P('cat-arreglos', 'Arreglo Lilis Blancas (ejemplo)', 72000, 'EJEMPLO · Lilis perfumadas en florero de cristal.', {
    image: IMG('lilis'),
    opts: { flowers: ['Lilis', 'Lilis y rosas'], colors: ['Blanco', 'Rosa'] },
  }),
  P('cat-arreglos', 'Orquídea en Maceta (ejemplo)', 95000, 'EJEMPLO · Orquídea phalaenopsis en maceta decorativa.', {
    image: IMG('orquidea'),
    opts: { flowers: ['Orquídea'], colors: ['Blanco', 'Morado', 'Rosa'], sizes: [0, 30000, 70000] },
  }),
  P('cat-cajas', 'Caja de Rosas y Chocolates (ejemplo)', 99000, 'EJEMPLO · Caja redonda con rosas y chocolates finos.', {
    image: IMG('caja-rosas'),
    featured: true,
    opts: { flowers: ['Rosas'], colors: ['Rojo', 'Rosa', 'Blanco'] },
  }),
  P('cat-cajas', 'Canasta Cumpleaños (ejemplo)', 85000, 'EJEMPLO · Flores mixtas de colores en canasta de mimbre.', {
    image: IMG('canasta'),
    opts: { flowers: ['Mixtas', 'Gerberas', 'Rosas y girasoles'], colors: ['Multicolor', 'Rosa', 'Amarillo'] },
  }),
].map((p, i) => ({ ...p, sort_order: i }));

export function buildSeed() {
  const now = new Date().toISOString();
  return {
    version: 3,
    users: [],
    profiles: [],
    memberships: [],
    restaurants: [
      {
        id: R,
        slug: 'floreria-shanon',
        name: 'Florería Shanon',
        description: 'Ramos y arreglos florales a domicilio en Nogales, Sonora.',
        logo_url: '/demo/floreria-shanon/logo.webp',
        cover_url: null,
        brand_color: '#D6336C',
        phone: '6310000000',
        whatsapp: '526310000000',
        email: null,
        address_line: 'Nogales, Sonora',
        city: 'Nogales, Sonora',
        timezone: 'America/Hermosillo',
        currency: 'MXN',
        status: 'active',
        accepting_orders: true,
        store_mode: 'auto',
        payment_methods: ['transfer', 'cash'],
        pickup_enabled: true,
        delivery_enabled: true,
        delivery_fee: 8000,
        free_delivery_from: 150000,
        min_order_amount: 0,
        min_lead_hours: 3,
        prep_time_minutes: 60,
        delivery_time_minutes: 120,
        delivery_area_note: 'Entregas dentro de Nogales.',
        plan_id: 'pro',
        created_at: now,
      },
    ],
    // Lunes a sábado 9:00–19:00, domingo 10:00–14:00.
    hours: [
      { restaurant_id: R, weekday: 0, opens_at: '10:00', closes_at: '14:00' },
      ...[1, 2, 3, 4, 5, 6].map((weekday) => ({ restaurant_id: R, weekday, opens_at: '09:00', closes_at: '19:00' })),
    ],
    // CLABE de demostración (empieza con 999): la transferencia NO se ofrece hasta poner la real.
    banks: [
      {
        restaurant_id: R,
        bank_name: 'Banco de ejemplo',
        account_holder: 'Florería Shanon',
        clabe: '999000000000000000',
        card_number: null,
        instructions: null,
      },
    ],
    categories: CATEGORIES.map(([cid, name], i) => ({ id: cid, restaurant_id: R, name, description: null, sort_order: i, is_active: true })),
    products: SAMPLE_PRODUCTS,
    orders: [],
    counters: { [R]: 1001 },
  };
}
