-- Pedidos de prueba: el panel puede simular pedidos reales (llevan la marca
-- "🧪 PEDIDO DE PRUEBA" en las notas) y borrarlos después sin tocar los pedidos reales.
create or replace function public.delete_test_orders(p_restaurant_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not private.is_manager(p_restaurant_id) then
    raise exception 'No tienes permiso para este restaurante.' using errcode = '42501';
  end if;
  delete from public.orders
   where restaurant_id = p_restaurant_id
     and notes like '🧪 PEDIDO DE PRUEBA%';
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.delete_test_orders(uuid) from public, anon;
grant execute on function public.delete_test_orders(uuid) to authenticated;
