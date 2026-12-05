-- Burger Steak 2.0 · Métodos de pago para el checkout por WhatsApp.
-- Va en su propia migración: un valor nuevo de enum no puede usarse en la misma transacción.
alter type public.payment_method add value if not exists 'cash';
alter type public.payment_method add value if not exists 'card';
