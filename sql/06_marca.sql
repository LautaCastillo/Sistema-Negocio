-- Marca del producto. El mismo nombre puede repetirse si cambia la marca.
begin;
alter table public.producto add column marca text check (btrim(marca) <> '');
drop index public.producto_nombre;
create unique index producto_nombre on public.producto (lower(nombre), lower(coalesce(marca, ''))) where activo;

drop function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text);
create function public.guardar_producto(
  p_id uuid, p_nombre text, p_unidad text, p_precio bigint, p_costo bigint,
  p_minimo numeric, p_codigo text, p_activo boolean, p_categoria text default null, p_marca text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede editar productos'; end if;
  if v_id is null then
    insert into public.producto (nombre, unidad, precio, stock_minimo, codigo, activo, categoria, marca)
    values (btrim(p_nombre), p_unidad, p_precio, p_minimo, nullif(btrim(p_codigo), ''), p_activo,
            coalesce(nullif(btrim(p_categoria), ''), 'Varios'), nullif(btrim(p_marca), ''))
    returning id into v_id;
  else
    update public.producto set nombre = btrim(p_nombre), unidad = p_unidad, precio = p_precio,
      stock_minimo = p_minimo, codigo = nullif(btrim(p_codigo), ''), activo = p_activo,
      categoria = coalesce(nullif(btrim(p_categoria), ''), categoria),
      marca = case when p_marca is null then marca else nullif(btrim(p_marca), '') end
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
revoke execute on function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text,text) from public, anon;
grant execute on function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text,text) to authenticated;

create or replace function public.panel(p_dias int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tz constant text := 'America/Argentina/Salta';
  v_desde timestamptz := ((now() at time zone v_tz)::date - (p_dias - 1))::timestamp at time zone v_tz;
  res jsonb;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede ver el panel'; end if;
  with v as (
    select id, (creada_en at time zone v_tz)::date as dia from public.venta
    where anulada_en is null and creada_en >= v_desde
  ),
  pg as (select v.dia, p.* from public.pago p join v on v.id = p.venta_id),
  it as (
    select i.*, c.costo_unit from public.venta_item i join v on v.id = i.venta_id
    left join public.venta_item_costo c on c.item_id = i.id
  )
  select jsonb_build_object(
    'cantidad', (select count(*) from v),
    'total', (select coalesce(sum(importe), 0) from pg),
    'comisiones', (select coalesce(round(sum(importe * comision_aplicada / 100)), 0) from pg),
    'vendido_con_costo', (select coalesce(sum(importe), 0) from it where costo_unit is not null),
    'costo', (select coalesce(round(sum(cantidad * costo_unit)), 0) from it),
    'sin_costo', (select count(*) from it where costo_unit is null),
    'por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'total',
                  coalesce((select sum(importe) from pg where pg.dia = d.dia), 0)) order by d.dia), '[]')
                from (select (v_desde at time zone v_tz)::date + g as dia
                      from generate_series(0, p_dias - 1) g) d),
    'por_medio', (select coalesce(jsonb_agg(to_jsonb(x) order by x.total desc), '[]') from
                   (select m.nombre, sum(pg.importe) as total from pg
                    join public.medio_pago m on m.id = pg.medio_id group by m.nombre) x),
    'productos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.total desc), '[]') from
                   (select concat_ws(' · ', p.nombre, p.marca) as nombre, p.unidad, sum(it.cantidad) as cantidad, sum(it.importe) as total
                    from it join public.producto p on p.id = it.producto_id
                    group by p.id order by total desc limit 10) x),
    'stock_bajo', (select coalesce(jsonb_agg(to_jsonb(x) order by x.stock), '[]') from
                    (select concat_ws(' · ', nombre, marca) as nombre, unidad, stock, stock_minimo from public.producto
                     where activo and stock <= stock_minimo) x)
  ) into res;
  return res;
end $$;
commit;
