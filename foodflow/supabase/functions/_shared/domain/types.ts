/**
 * Tipos de dominio de FoodFlow.
 *
 * Este directorio se comparte entre el navegador (alias `@shared`) y las
 * Edge Functions de Supabase (Deno). Reglas:
 *  - Sin dependencias de React, DOM, Node ni Deno.
 *  - Imports relativos con extensión `.ts` (requisito de Deno).
 *  - Dinero SIEMPRE en enteros de centavos (nunca floats).
 */

export const ORDER_STATUSES = [
  'received',
  'accepted',
  'preparing',
  'ready',
  'on_the_way',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['pending', 'approved', 'rejected', 'cancelled', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const FULFILLMENT_TYPES = ['pickup', 'delivery'] as const;
export type FulfillmentType = (typeof FULFILLMENT_TYPES)[number];

/**
 * Métodos de pago. Hoy solo transferencia bancaria (SPEI): el cliente transfiere
 * a la cuenta del restaurante, sube su comprobante y el restaurante confirma el
 * pago en su panel. Agregar un método = agregar un valor aquí y al enum de Postgres.
 */
export const PAYMENT_METHODS = ['transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Define cómo se presenta un grupo de opciones en la tienda. */
export const OPTION_KINDS = ['size', 'ingredients', 'extras', 'preparation', 'custom'] as const;
export type OptionKind = (typeof OPTION_KINDS)[number];

export const RESTAURANT_ROLES = ['owner', 'admin', 'staff'] as const;
export type RestaurantRole = (typeof RESTAURANT_ROLES)[number];

/** Centavos. 12550 = $125.50 */
export type Cents = number;

export interface OptionValue {
  id: string;
  name: string;
  /** Diferencia sobre el precio base, en centavos (puede ser 0). */
  price_delta: Cents;
  /** Preseleccionado. En grupos `ingredients` significa "incluido de fábrica". */
  is_default: boolean;
  is_available: boolean;
  sort_order: number;
}

export interface OptionGroup {
  id: string;
  name: string;
  kind: OptionKind;
  /** min_select >= 1 vuelve el grupo obligatorio. */
  min_select: number;
  max_select: number;
  sort_order: number;
  values: OptionValue[];
}

export interface MenuProduct {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  base_price: Cents;
  image_url: string | null;
  is_active: boolean;
  /** false = agotado (visible, pero no se puede pedir). */
  is_available: boolean;
  sort_order: number;
  options: OptionGroup[];
  /** Promoción por volumen: `quantity` piezas por `price` (p. ej. 3 × $250). */
  promo?: BundlePromo | null;
}

export interface BundlePromo {
  quantity: number;
  /** Precio del paquete, en centavos. Las opciones con costo se cobran aparte. */
  price: Cents;
}

export type CouponType = 'percent' | 'fixed' | 'free_delivery';

export interface Coupon {
  code: string;
  type: CouponType;
  /** percent: 1–100. fixed: centavos. free_delivery: ignorado. */
  value: number;
  min_subtotal: Cents;
  /** Tope de descuento para cupones porcentuales (centavos). */
  max_discount: Cents | null;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  uses_count: number;
  is_active: boolean;
}

/** Reglas comerciales del restaurante que afectan el total. */
export interface OrderSettings {
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  delivery_fee: Cents;
  /** Subtotal a partir del cual el envío es gratis (null = nunca). */
  free_delivery_from: Cents | null;
  /** Subtotal mínimo para aceptar un pedido (0 = sin mínimo). */
  min_order_amount: Cents;
}

/** Horario semanal. weekday: 0 = domingo … 6 = sábado (igual que Postgres `extract(dow)`). */
export interface OpeningHours {
  weekday: number;
  /** "HH:MM" en la zona horaria del restaurante. */
  opens_at: string;
  /** "HH:MM". Si es <= opens_at, el turno cruza la medianoche. */
  closes_at: string;
}

/** Cuenta a la que el cliente transfiere (la configura cada restaurante). */
export interface BankAccount {
  bank_name: string;
  account_holder: string;
  /** CLABE interbancaria de 18 dígitos. */
  clabe: string;
  /** Instrucciones adicionales opcionales ("Envía tu comprobante…"). */
  instructions?: string | null;
}
