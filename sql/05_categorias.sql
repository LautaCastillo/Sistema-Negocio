-- Categoría de cada producto. guardar_producto la recibe como último parámetro, opcional.
begin;
alter table public.producto add column categoria text not null default 'Varios' check (btrim(categoria) <> '');

drop function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean);
create function public.guardar_producto(
  p_id uuid, p_nombre text, p_unidad text, p_precio bigint, p_costo bigint,
  p_minimo numeric, p_codigo text, p_activo boolean, p_categoria text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede editar productos'; end if;
  if v_id is null then
    insert into public.producto (nombre, unidad, precio, stock_minimo, codigo, activo, categoria)
    values (btrim(p_nombre), p_unidad, p_precio, p_minimo, nullif(btrim(p_codigo), ''), p_activo,
            coalesce(nullif(btrim(p_categoria), ''), 'Varios'))
    returning id into v_id;
  else
    update public.producto set nombre = btrim(p_nombre), unidad = p_unidad, precio = p_precio,
      stock_minimo = p_minimo, codigo = nullif(btrim(p_codigo), ''), activo = p_activo,
      categoria = coalesce(nullif(btrim(p_categoria), ''), categoria)
    where id = v_id;
    if not found then raise exception 'Producto inexistente'; end if;
  end if;
  if p_costo is null then
    delete from public.producto_costo where producto_id = v_id;
  else
    insert into public.producto_costo values (v_id, p_costo)
    on conflict (producto_id) do update set costo = excluded.costo;
  end if;
  return v_id;
end $$;
revoke execute on function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text) from public, anon;
grant execute on function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text) to authenticated;
commit;
