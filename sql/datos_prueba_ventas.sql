-- VENTAS DE PRUEBA de los últimos 30 días. Correr después de datos_prueba.sql, una sola vez.
-- Ids de venta que empiezan con dddddddd y de turno con eeeeeeee: así se pueden borrar (borrar_datos_prueba.sql).
do $$
declare
  dueno uuid; t uuid; v uuid; d int; k int; n int := 0; cuantas int; cuando timestamptz; desde timestamptz;
  hoy date := (now() at time zone 'America/Argentina/Salta')::date;
  r record; it bigint; q numeric(12,3); total bigint; azar float; m smallint;
begin
  if exists (select 1 from public.venta where id::text like 'dddddddd%') then raise exception 'Las ventas de prueba ya están cargadas'; end if;
  select id into dueno from public.usuario where rol='dueno' limit 1;
  perform setseed(0.42);
  for d in reverse 29..0 loop
    if d > 0 then
      t := ('eeeeeeee-0000-4000-8000-' || lpad(d::text,12,'0'))::uuid;
      desde := ((hoy - d) + time '08:30') at time zone 'America/Argentina/Salta';
      insert into public.turno (id, abierto_por, abierto_en, fondo_inicial, cerrado_por, cerrado_en)
      values (t, dueno, desde, 5000000, dueno, desde + interval '13 hours');
      cuantas := 8 + floor(random()*11);
      -- más movimiento viernes y sábado
      if extract(isodow from hoy - d) in (5,6) then cuantas := cuantas + 8; end if;
    else
      select id, abierto_en into t, desde from public.turno where cerrado_en is null;
      exit when t is null;
      cuantas := 6;
    end if;
    for k in 1..cuantas loop
      n := n + 1;
      v := ('dddddddd-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid;
      if d > 0 then cuando := desde + random() * interval '12 hours';
      else cuando := desde + (now() - desde) * (k::float / (cuantas + 1)); end if;
      insert into public.venta (id, turno_id, usuario_id, creada_en) values (v, t, dueno, cuando);
      total := 0;
      for r in select p.id, p.precio, p.unidad, p.categoria, c.costo from public.producto p
               left join public.producto_costo c on c.producto_id = p.id
               where p.activo order by random() limit 1 + floor(random()*4)::int loop
        q := case
          when r.unidad = 'kg' and r.categoria = 'Panadería' then (5 + floor(random()*26)) * 0.05
          when r.unidad = 'kg' then (2 + floor(random()*9)) * 0.05
          when r.unidad = 'metro' then 1 + floor(random()*4)
          else 1 + floor(random()*random()*3) end;
        insert into public.venta_item (venta_id, producto_id, cantidad, precio_unit, importe)
        values (v, r.id, q, r.precio, round(r.precio*q)) returning id into it;
        if r.costo is not null then insert into public.venta_item_costo values (it, r.costo); end if;
        insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo, venta_id, fecha)
        values (r.id, dueno, -q, 'venta', v, cuando);
        total := total + round(r.precio*q);
      end loop;
      azar := random();
      select id into m from public.medio_pago where nombre = case when azar < .55 then 'Efectivo'
        when azar < .80 then 'Transferencia o QR' when azar < .92 then 'Débito' else 'Crédito' end;
      insert into public.pago (venta_id, medio_id, importe, comision_aplicada)
      select v, id, total, comision from public.medio_pago where id = m;
    end loop;
  end loop;
  -- El stock actual no cambia: se registra una compra anterior que cubre lo vendido.
  insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo, fecha)
  select producto_id, dueno, sum(cantidad), 'compra', ((hoy - 30) + time '08:00') at time zone 'America/Argentina/Salta'
  from public.venta_item where venta_id::text like 'dddddddd%' group by producto_id;
end $$;
