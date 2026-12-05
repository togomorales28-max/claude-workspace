-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 4/4 · Storage y Realtime
-- Rutas: <restaurant_id>/<archivo>. La primera carpeta decide el permiso.
-- ════════════════════════════════════════════════════════════════════════

-- Fotos de menú, logos y portadas: lectura pública, escritura del restaurante.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Comprobantes de transferencia: privados. Los sube la Edge Function
-- `payment-proof` (service role); el equipo los ve con URL firmada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy menu_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and private.is_manager(private.try_uuid((storage.foldername(name))[1])));
create policy menu_images_update on storage.objects for update to authenticated
  using (bucket_id = 'menu-images' and private.is_manager(private.try_uuid((storage.foldername(name))[1])))
  with check (bucket_id = 'menu-images' and private.is_manager(private.try_uuid((storage.foldername(name))[1])));
create policy menu_images_delete on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and private.is_manager(private.try_uuid((storage.foldername(name))[1])));

create policy payment_proofs_select on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and private.is_member(private.try_uuid((storage.foldername(name))[1])));

-- Realtime: el panel escucha pedidos y pagos nuevos (filtrados por RLS).
alter publication supabase_realtime add table public.orders, public.payments;
