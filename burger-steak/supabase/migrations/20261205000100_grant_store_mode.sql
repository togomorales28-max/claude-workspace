-- El panel cambia el interruptor de la tienda (store_mode) y los métodos de pago.
grant update (store_mode, payment_methods) on public.restaurants to authenticated;
