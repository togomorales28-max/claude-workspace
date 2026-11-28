/**
 * Contrato de la petición de checkout. El navegador lo valida para dar errores
 * inmediatos; la Edge Function lo valida otra vez (la del servidor es la que cuenta).
 * Fíjate en lo que NO hay: precios, subtotales ni totales.
 */
import { z } from 'zod';
import { FULFILLMENT_TYPES, PAYMENT_METHODS } from './types.ts';
import { MAX_LINES, MAX_QUANTITY_PER_LINE } from './pricing.ts';
import { SLUG_PATTERN } from './slug.ts';

// Mensajes por defecto en español (los específicos se definen en cada campo).
z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      return { message: issue.received === 'undefined' ? 'Este dato es obligatorio.' : 'Dato inválido.' };
    case z.ZodIssueCode.too_big:
      return { message: issue.type === 'string' ? `Máximo ${issue.maximum} caracteres.` : 'Valor demasiado grande.' };
    case z.ZodIssueCode.too_small:
      return { message: issue.type === 'string' ? `Mínimo ${issue.minimum} caracteres.` : 'Valor demasiado pequeño.' };
    case z.ZodIssueCode.invalid_enum_value:
      return { message: 'Opción no válida.' };
    default:
      return { message: ctx.defaultError };
  }
});

const text = (max: number) => z.string().trim().max(max);

/** Acepta "55 1234 5678", "+52 55-1234-5678", etc. Devuelve solo dígitos. */
export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => v.length >= 10 && v.length <= 13, 'Escribe un teléfono de 10 dígitos.');

export const cartItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY_PER_LINE),
  option_value_ids: z.array(z.string().uuid()).max(40).default([]),
  notes: text(300).optional().nullable(),
});

export const addressSchema = z.object({
  street: text(160).min(3, 'Escribe la calle y el número.'),
  neighborhood: text(120).min(2, 'Escribe la colonia.'),
  city: text(120).optional().default(''),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'El código postal tiene 5 dígitos.')
    .optional()
    .or(z.literal('')),
  references: text(300).optional().default(''),
});

export const customerSchema = z.object({
  name: text(80).min(2, 'Escribe tu nombre.'),
  phone: phoneSchema,
});

export const checkoutRequestSchema = z
  .object({
    restaurant_slug: z.string().regex(SLUG_PATTERN),
    /** UUID generado una vez por intento de compra: reintentos no duplican el pedido. */
    idempotency_key: z.string().uuid(),
    items: z.array(cartItemSchema).min(1, 'Tu carrito está vacío.').max(MAX_LINES),
    fulfillment: z.enum(FULFILLMENT_TYPES),
    payment_method: z.enum(PAYMENT_METHODS),
    customer: customerSchema,
    address: addressSchema.optional().nullable(),
    coupon_code: z
      .string()
      .trim()
      .toUpperCase()
      .max(32)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    notes: text(500).optional().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.fulfillment === 'delivery' && !v.address) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['address'], message: 'Agrega la dirección de entrega.' });
    }
  });

export type CheckoutRequest = z.input<typeof checkoutRequestSchema>;
export type ValidCheckoutRequest = z.output<typeof checkoutRequestSchema>;
export type AddressInput = z.input<typeof addressSchema>;
