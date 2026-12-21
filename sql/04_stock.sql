-- Stock y venta por producto. Importes en centavos; precio y costo son por unidad de medida.
begin;

create table public.producto (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null check (btrim(nombre) <> ''),
  unidad       text not null check (unidad in ('unidad','kg','litro','metro','cm')),
  precio       bigint not null check (precio > 0),
  stock        numeric(12,3) not null default 0,  -- puede quedar negativo si el conteo estaba mal
  stock_minimo numeric(12,3) not null default 0 check (stock_minimo >= 0),
  codigo       text unique,
  activo       boolean not null default true
);
create unique index producto_nombre on public.producto (lower(nombre)) where activo;

-- Costos aparte: solo los ve el dueño.
create table public.producto_costo (
  producto_id uuid primary key references public.producto(id),
  costo       bigint not null check (costo >= 0)
);

create table public.venta_item (
  id          bigint generated always as identity primary key,
  venta_id    uuid not null references public.venta(id),
  producto_id uuid not null references public.producto(id),
  cantidad    numeric(12,3) not null check (cantidad > 0),
  precio_unit bigint not null,
  importe     bigint not null
);
create index on public.venta_item (venta_id);
create index on public.venta_item (producto_id);

create table public.venta_item_costo (
  item_id    bigint primary key references public.venta_item(id),
  costo_unit bigint not null
);

create table public.stock_movimiento (
  id          bigint generated always as identity primary key,
  producto_id uuid not null references public.producto(id),
  usuario_id  uuid not null references public.usuario(id),
  cantidad    numeric(12,3) not null check (cantidad <> 0),
  motivo      text not null check (motivo in ('compra','ajuste','venta','anulacion')),
  venta_id    uuid references public.venta(id),
  fecha       timestamptz not null default now()
);
create index on public.stock_movimiento (producto_id);

create function public.guardar_producto(
  p_id uuid, p_nombre text, p_unidad text, p_precio bigint, p_costo bigint,
  p_minimo numeric, p_codigo text, p_activo boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede editar productos'; end if;
  if v_id is null then
    insert into public.producto (nombre, unidad, precio, stock_minimo, codigo, activo)
    values (btrim(p_nombre), p_unidad, p_precio, p_minimo, nullif(btrim(p_codigo), ''), p_activo)
    returning id into v_id;
  else
    update public.producto set nombre = btrim(p_nombre), unidad = p_unidad, precio = p_precio,
      stock_minimo = p_minimo, codigo = nullif(btrim(p_codigo), ''), activo = p_activo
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

create function public.mover_stock(p_producto uuid, p_cantidad numeric, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede cargar stock'; end if;
  if p_motivo not in ('compra','ajuste') then raise exception 'Motivo inválido'; end if;
  update public.producto set stock = stock + p_cantidad where id = p_producto;
  if not found then raise exception 'Producto inexistente'; end if;
  insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo)
  values (p_producto, auth.uid(), p_cantidad, p_motivo);
end $$;

-- La venta ahora se arma con productos. El precio lo pone el servidor.
-- p_items: [{"producto_id":"...","cantidad":1.5}], p_pagos: [{"medio_id":1,"importe":150000}]
drop function public.registrar_venta(uuid, uuid, jsonb, timestamptz, text);
create function public.registrar_venta(
  p_id uuid, p_turno uuid, p_items jsonb, p_pagos jsonb, p_creada_en timestamptz default now()
) returns void language plpgsql security definer set search_path = '' as $$
declare n int; v_total bigint; v_pagado bigint; r record; v_item bigint;
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  if exists (select 1 from public.venta where id = p_id) then return; end if;
  perform 1 from public.turno where id = p_turno and cerrado_en is null for share;
  if not found then raise exception 'El turno no está abierto'; end if;

  insert into public.venta (id, turno_id, usuario_id, creada_en)
  values (p_id, p_turno, auth.uid(), p_creada_en)
  on conflict (id) do nothing;
  if not found then return; end if;

  -- Bloqueo en orden para que dos cajas no se traben entre sí.
  perform 1 from public.producto
  where id in (select (x->>'producto_id')::uuid from jsonb_array_elements(p_items) x)
  order by id for update;

  n := 0;
  for r in
    select p.id, p.precio, x.cantidad, c.costo
    from jsonb_to_recordset(p_items) as x(producto_id uuid, cantidad numeric(12,3))
    join public.producto p on p.id = x.producto_id and p.activo
    left join public.producto_costo c on c.producto_id = p.id
  loop
    insert into public.venta_item (venta_id, producto_id, cantidad, precio_unit, importe)
    values (p_id, r.id, r.cantidad, r.precio, round(r.precio * r.cantidad))
    returning id into v_item;
    if r.costo is not null then insert into public.venta_item_costo values (v_item, r.costo); end if;
    update public.producto set stock = stock - r.cantidad where id = r.id;
    insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo, venta_id)
    values (r.id, auth.uid(), -r.cantidad, 'venta', p_id);
    n := n + 1;
  end loop;
  if n = 0 or n <> jsonb_array_length(p_items) then
    raise exception 'Venta sin productos o con un producto dado de baja';
  end if;

  insert into public.pago (venta_id, medio_id, importe, comision_aplicada)
  select p_id, m.id, x.importe, m.comision
  from jsonb_to_recordset(p_pagos) as x(medio_id smallint, importe bigint)
  join public.medio_pago m on m.id = x.medio_id and m.activo;
  get diagnostics n = row_count;
  if n = 0 or n <> jsonb_array_length(p_pagos) then
    raise exception 'Pagos vacíos o con un medio inválido';
  end if;

  select sum(importe) into v_total from public.venta_item where venta_id = p_id;
  select sum(importe) into v_pagado from public.pago where venta_id = p_id;
  if v_total <> v_pagado then
    raise exception 'El total no coincide: puede haber cambiado un precio. Recargá la página.';
  end if;
end $$;

-- Anular devuelve el stock.
create or replace function public.anular_venta(p_id uuid, p_motivo text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  if coalesce(btrim(p_motivo), '') = '' then raise exception 'Falta el motivo'; end if;
  perform 1 from public.turno t join public.venta v on v.turno_id = t.id
  where v.id = p_id and t.cerrado_en is null for share of t;
  if not found then raise exception 'Venta inexistente o turno cerrado'; end if;
  update public.venta
  set anulada_en = now(), anulada_por = auth.uid(), motivo_anulacion = p_motivo
  where id = p_id and anulada_en is null;
  if not found then raise exception 'La venta ya estaba anulada'; end if;
  update public.producto p set stock = p.stock + i.cantidad
  from (select producto_id, sum(cantidad) cantidad from public.venta_item
        where venta_id = p_id group by 1) i
  where p.id = i.producto_id;
  insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo, venta_id)
  select producto_id, auth.uid(), cantidad, 'anulacion', p_id
  from public.venta_item where venta_id = p_id;
end $$;

-- Productos más vendidos de los últimos 30 días, para los botones rápidos.
create function public.mas_vendidos() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select i.producto_id from public.venta_item i
  join public.venta v on v.id = i.venta_id
  where public.mi_rol() is not null and v.anulada_en is null and v.creada_en > now() - interval '30 days'
  group by i.producto_id order by count(*) desc limit 8
$$;

create function public.panel(p_dias int) returns jsonb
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
                   (select p.nombre, p.unidad, sum(it.cantidad) as cantidad, sum(it.importe) as total
                    from it join public.producto p on p.id = it.producto_id
                    group by p.id order by total desc limit 10) x),
    'stock_bajo', (select coalesce(jsonb_agg(to_jsonb(x) order by x.stock), '[]') from
                    (select nombre, unidad, stock, stock_minimo from public.producto
                     where activo and stock <= stock_minimo) x)
  ) into res;
  return res;
end $$;

alter table public.producto         enable row level security;
alter table public.producto_costo   enable row level security;
alter table public.venta_item       enable row level security;
alter table public.venta_item_costo enable row level security;
alter table public.stock_movimiento enable row level security;

-- Sin escritura directa: todo pasa por las funciones.
revoke all on public.producto, public.producto_costo, public.venta_item,
  public.venta_item_costo, public.stock_movimiento from anon, authenticated;
grant select on public.producto, public.producto_costo, public.venta_item,
  public.venta_item_costo, public.stock_movimiento to authenticated;

create policy leer on public.producto for select to authenticated using (public.mi_rol() is not null);
create policy leer on public.venta_item for select to authenticated using (public.mi_rol() is not null);
create policy leer on public.producto_costo for select to authenticated using (public.mi_rol() = 'dueno');
create policy leer on public.venta_item_costo for select to authenticated using (public.mi_rol() = 'dueno');
create policy leer on public.stock_movimiento for select to authenticated using (public.mi_rol() = 'dueno');

revoke execute on function
  public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean),
  public.mover_stock(uuid,numeric,text),
  public.registrar_venta(uuid,uuid,jsonb,jsonb,timestamptz),
  public.mas_vendidos(), public.panel(int) from public, anon;
grant execute on function
  public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean),
  public.mover_stock(uuid,numeric,text),
  public.registrar_venta(uuid,uuid,jsonb,jsonb,timestamptz),
  public.mas_vendidos(), public.panel(int) to authenticated;

commit;
