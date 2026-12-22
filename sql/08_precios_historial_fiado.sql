-- Precios en bloque, historial de cierres, fiado, proveedor, vencimiento y ventas sin conexión.
begin;

alter table public.producto add column proveedor text check (btrim(proveedor) <> '');
alter table public.producto add column vence date;

drop function public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text,text);
create function public.guardar_producto(
  p_id uuid, p_nombre text, p_unidad text, p_precio bigint, p_costo bigint,
  p_minimo numeric, p_codigo text, p_activo boolean, p_categoria text default null, p_marca text default null,
  p_proveedor text default null, p_vence text default null   -- null: no cambiar; '': borrar
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid := p_id;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede editar productos'; end if;
  if v_id is null then
    insert into public.producto (nombre, unidad, precio, stock_minimo, codigo, activo, categoria, marca, proveedor, vence)
    values (btrim(p_nombre), p_unidad, p_precio, p_minimo, nullif(btrim(p_codigo), ''), p_activo,
            coalesce(nullif(btrim(p_categoria), ''), 'Varios'), nullif(btrim(p_marca), ''),
            nullif(btrim(p_proveedor), ''), nullif(p_vence, '')::date)
    returning id into v_id;
  else
    update public.producto set nombre = btrim(p_nombre), unidad = p_unidad, precio = p_precio,
      stock_minimo = p_minimo, codigo = nullif(btrim(p_codigo), ''), activo = p_activo,
      categoria = coalesce(nullif(btrim(p_categoria), ''), categoria),
      marca = case when p_marca is null then marca else nullif(btrim(p_marca), '') end,
      proveedor = case when p_proveedor is null then proveedor else nullif(btrim(p_proveedor), '') end,
      vence = case when p_vence is null then vence else nullif(p_vence, '')::date end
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

-- Sube (o baja) un porcentaje y redondea hacia arriba al múltiplo indicado, en centavos.
-- Un filtro vacío no filtra.
create function public.actualizar_precios(
  p_categoria text, p_marca text, p_proveedor text, p_porcentaje numeric, p_redondeo bigint
) returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede cambiar precios'; end if;
  if p_porcentaje is null or p_porcentaje = 0 or p_porcentaje <= -100 or p_porcentaje > 1000 then
    raise exception 'Porcentaje inválido';
  end if;
  if p_redondeo is null or p_redondeo < 1 then raise exception 'Redondeo inválido'; end if;
  update public.producto
  set precio = greatest(ceil(precio * (100 + round(p_porcentaje, 2)) / 100 / p_redondeo), 1) * p_redondeo
  where activo
    and (coalesce(p_categoria, '') = '' or categoria = p_categoria)
    and (coalesce(p_marca, '') = '' or marca = p_marca)
    and (coalesce(p_proveedor, '') = '' or proveedor = p_proveedor);
  get diagnostics n = row_count;
  return n;
end $$;

-- Fiado. Saldo del cliente = suma de importes: la venta suma, el cobro y la anulación restan.
create table public.cliente (
  id       uuid primary key default gen_random_uuid(),
  nombre   text not null check (btrim(nombre) <> ''),
  telefono text
);
create unique index cliente_nombre on public.cliente (lower(nombre));

create table public.fiado_mov (
  id         bigint generated always as identity primary key,
  ref        uuid unique,  -- identifica un cobro, para no duplicarlo al reintentar
  cliente_id uuid not null references public.cliente(id),
  turno_id   uuid not null references public.turno(id),
  venta_id   uuid references public.venta(id),
  medio_id   smallint references public.medio_pago(id),  -- solo en los cobros
  importe    bigint not null check (importe <> 0),
  usuario_id uuid not null references public.usuario(id),
  fecha      timestamptz not null default now()
);
create index on public.fiado_mov (cliente_id);
create index on public.fiado_mov (turno_id);
create index on public.fiado_mov (venta_id);

alter table public.medio_pago add column es_fiado boolean not null default false;
insert into public.medio_pago (nombre, es_fiado) values ('Fiado', true);

alter table public.cliente enable row level security;
alter table public.fiado_mov enable row level security;
revoke all on public.cliente, public.fiado_mov from anon, authenticated;
grant select on public.cliente, public.fiado_mov to authenticated;
create policy leer on public.cliente for select to authenticated using (public.mi_rol() is not null);
create policy leer on public.fiado_mov for select to authenticated using (public.mi_rol() is not null);

create function public.guardar_cliente(p_nombre text, p_telefono text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  if coalesce(btrim(p_nombre), '') = '' then raise exception 'Falta el nombre'; end if;
  insert into public.cliente (nombre, telefono) values (btrim(p_nombre), nullif(btrim(p_telefono), ''))
  returning id into v_id;
  return v_id;
end $$;

create view public.saldo_cliente with (security_invoker = true) as
select c.id, c.nombre, c.telefono, coalesce(sum(f.importe), 0)::bigint as saldo
from public.cliente c left join public.fiado_mov f on f.cliente_id = c.id
group by c.id;
revoke all on public.saldo_cliente from anon, authenticated;
grant select on public.saldo_cliente to authenticated;

create function public.cobrar_fiado(p_ref uuid, p_cliente uuid, p_turno uuid, p_medio smallint, p_importe bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  perform 1 from public.cliente where id = p_cliente for update;
  if not found then raise exception 'Cliente inexistente'; end if;
  if exists (select 1 from public.fiado_mov where ref = p_ref) then return; end if;
  perform 1 from public.turno where id = p_turno and cerrado_en is null for share;
  if not found then raise exception 'El turno no está abierto'; end if;
  perform 1 from public.medio_pago where id = p_medio and activo and not es_fiado;
  if not found then raise exception 'Medio de pago inválido'; end if;
  if p_importe is null or p_importe <= 0
     or p_importe > (select coalesce(sum(importe), 0) from public.fiado_mov where cliente_id = p_cliente) then
    raise exception 'El importe tiene que ser mayor a cero y no superar la deuda';
  end if;
  insert into public.fiado_mov (ref, cliente_id, turno_id, medio_id, importe, usuario_id)
  values (p_ref, p_cliente, p_turno, p_medio, -p_importe, auth.uid());
end $$;

-- p_diferida: venta hecha sin conexión. Entra aunque el turno ya se haya cerrado,
-- si se hizo mientras estaba abierto y no pasaron más de 7 días.
drop function public.registrar_venta(uuid,uuid,jsonb,jsonb,timestamptz);
create function public.registrar_venta(
  p_id uuid, p_turno uuid, p_items jsonb, p_pagos jsonb, p_creada_en timestamptz default now(),
  p_cliente uuid default null, p_diferida boolean default false
) returns void language plpgsql security definer set search_path = '' as $$
declare n int; v_total bigint; v_pagado bigint; v_fiado bigint; r record; v_item bigint;
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  if exists (select 1 from public.venta where id = p_id) then return; end if;
  perform 1 from public.turno where id = p_turno
    and (cerrado_en is null or (p_diferida and p_creada_en between abierto_en - interval '5 minutes' and cerrado_en
                                and p_creada_en > now() - interval '7 days'))
    for share;
  if not found then raise exception 'El turno no está abierto'; end if;

  insert into public.venta (id, turno_id, usuario_id, creada_en)
  values (p_id, p_turno, auth.uid(), p_creada_en)
  on conflict (id) do nothing;
  if not found then return; end if;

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

  select sum(p.importe) into v_fiado from public.pago p
  join public.medio_pago m on m.id = p.medio_id and m.es_fiado where p.venta_id = p_id;
  if v_fiado is not null then
    if p_cliente is null then raise exception 'Elegí a quién se le fía'; end if;
    insert into public.fiado_mov (cliente_id, turno_id, venta_id, importe, usuario_id)
    values (p_cliente, p_turno, p_id, v_fiado, auth.uid());
  end if;
end $$;

-- Anular devuelve el stock y descuenta la deuda.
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
  insert into public.fiado_mov (cliente_id, turno_id, venta_id, importe, usuario_id)
  select cliente_id, turno_id, venta_id, -importe, auth.uid()
  from public.fiado_mov where venta_id = p_id and importe > 0;
end $$;

-- El arqueo no cuenta el fiado; sí suma los cobros de deudas al medio con que se pagaron.
create or replace view public.resumen_turno with (security_invoker = true) as
select t.id as turno_id, m.id as medio_id, m.nombre, e.esperado,
       a.importe_contado as contado, a.importe_contado - e.esperado as diferencia
from public.turno t
cross join public.medio_pago m
cross join lateral (
  select (coalesce((select sum(p.importe) from public.pago p
                    join public.venta v on v.id = p.venta_id
                    where v.turno_id = t.id and v.anulada_en is null and p.medio_id = m.id), 0)
    - coalesce((select sum(importe) from public.fiado_mov where turno_id = t.id and medio_id = m.id), 0)
    + case when m.es_efectivo then
        t.fondo_inicial - coalesce((select sum(importe) from public.movimiento_caja
                                    where turno_id = t.id), 0)
      else 0 end)::bigint as esperado
) e
left join public.arqueo a on a.turno_id = t.id and a.medio_id = m.id
where not m.es_fiado;

create function public.historial_turnos(p_limite int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.mi_rol() is distinct from 'dueno' then raise exception 'Solo el dueño puede ver el historial'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(x) order by x.abierto_en desc), '[]') from (
    select t.abierto_en, t.cerrado_en, t.cierre_automatico as automatico, t.fondo_inicial,
      a.nombre as abierto_por, c.nombre as cerrado_por,
      (select count(*) from public.venta v where v.turno_id = t.id and v.anulada_en is null) as ventas,
      (select coalesce(sum(p.importe), 0) from public.pago p join public.venta v on v.id = p.venta_id
        where v.turno_id = t.id and v.anulada_en is null) as total,
      (select coalesce(jsonb_agg(jsonb_build_object('motivo', motivo, 'importe', importe) order by fecha), '[]')
        from public.movimiento_caja where turno_id = t.id) as salidas,
      (select jsonb_agg(jsonb_build_object('nombre', r.nombre, 'esperado', r.esperado,
                        'contado', r.contado, 'diferencia', r.diferencia) order by r.medio_id)
        from public.resumen_turno r where r.turno_id = t.id) as medios
    from public.turno t
    join public.usuario a on a.id = t.abierto_por
    left join public.usuario c on c.id = t.cerrado_por
    where t.cerrado_en is not null
    order by t.abierto_en desc limit least(greatest(p_limite, 1), 200)) x);
end $$;

revoke execute on function
  public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text,text,text,text),
  public.actualizar_precios(text,text,text,numeric,bigint), public.guardar_cliente(text,text),
  public.cobrar_fiado(uuid,uuid,uuid,smallint,bigint),
  public.registrar_venta(uuid,uuid,jsonb,jsonb,timestamptz,uuid,boolean),
  public.historial_turnos(int) from public, anon;
grant execute on function
  public.guardar_producto(uuid,text,text,bigint,bigint,numeric,text,boolean,text,text,text,text),
  public.actualizar_precios(text,text,text,numeric,bigint), public.guardar_cliente(text,text),
  public.cobrar_fiado(uuid,uuid,uuid,smallint,bigint),
  public.registrar_venta(uuid,uuid,jsonb,jsonb,timestamptz,uuid,boolean),
  public.historial_turnos(int) to authenticated;

commit;
