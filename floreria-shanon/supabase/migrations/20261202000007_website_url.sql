-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 7 · Dirección pública de la tienda de cada restaurante
-- La usan el QR, "Compartir" y los avisos de WhatsApp cuando el panel se abre
-- desde la app instalada (que no vive en el mismo dominio que la tienda) o
-- cuando el restaurante tiene su propio dominio.
-- ════════════════════════════════════════════════════════════════════════
alter table public.restaurants
  add column website_url text check (website_url is null or website_url ~ '^https://[^\s/$.?#].[^\s]*$');

grant update (website_url) on public.restaurants to authenticated;
