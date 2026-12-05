-- ════════════════════════════════════════════════════════════════════════
-- FoodFlow · 6 · Guardar opciones de un producto en una sola transacción
-- Antes se borraban y recreaban con varias llamadas: si una fallaba, el
-- producto quedaba sin opciones y un cliente que pedía en ese instante
-- recibía error. Ahora todo ocurre o nada ocurre.
-- ════════════════════════════════════════════════════════════════════════
create function public.save_product_options(p_product_id uuid, p_options jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  rid uuid;
  g jsonb;
  v jsonb;
  gi integer := 0;
  vi integer;
  opt_id uuid;
begin
  select restaurant_id into rid from public.products where id = p_product_id;
  if rid is null or not private.is_manager(rid) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  if jsonb_typeof(p_options) <> 'array' or jsonb_array_length(p_options) > 20 then
    raise exception 'Opciones inválidas' using errcode = '22023';
  end if;

  delete from public.product_options where product_id = p_product_id;

  for g in select * from jsonb_array_elements(p_options) loop
    insert into public.product_options (restaurant_id, product_id, name, kind, min_select, max_select, sort_order)
    values (rid, p_product_id, trim(g ->> 'name'), (g ->> 'kind')::public.option_kind,
      (g ->> 'min_select')::integer, (g ->> 'max_select')::integer, gi)
    returning id into opt_id;
    gi := gi + 1;
    vi := 0;
    for v in select * from jsonb_array_elements(g -> 'values') loop
      insert into public.product_option_values (restaurant_id, option_id, name, price_delta, is_default, is_available, sort_order)
      values (rid, opt_id, trim(v ->> 'name'), coalesce((v ->> 'price_delta')::integer, 0),
        coalesce((v ->> 'is_default')::boolean, false), coalesce((v ->> 'is_available')::boolean, true), vi);
      vi := vi + 1;
    end loop;
  end loop;
end $$;

revoke execute on function public.save_product_options(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_product_options(uuid, jsonb) to authenticated;
