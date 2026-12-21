begin;

-- Rol del usuario conectado; null si no es personal activo.
create function public.mi_rol() returns text
language sql stable security definer set search_path = '' as
$$ select rol from public.usuario where id = auth.uid() and activo $$;

-- Venta y pagos en una sola transacción. Reintentar con el mismo id no duplica.
-- p_pagos: [{"medio_id":1,"importe":150000}, ...]
create function public.registrar_venta(
  p_id uuid, p_turno uuid, p_pagos jsonb,
  p_creada_en timestamptz default now(), p_origen text default 'manual'
) returns void language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  if exists (select 1 from public.venta where id = p_id) then return; end if;
  perform 1 from public.turno where id = p_turno and cerrado_en is null for share;
  if not found then raise exception 'El turno no está abierto'; end if;

  insert into public.venta (id, turno_id, usuario_id, creada_en, origen)
  values (p_id, p_turno, auth.uid(), p_creada_en, p_origen)
  on conflict (id) do nothing;
  if not found then return; end if;

  insert into public.pago (venta_id, medio_id, importe, comision_aplicada)
  select p_id, m.id, x.importe, m.comision
  from jsonb_to_recordset(p_pagos) as x(medio_id smallint, importe bigint)
  join public.medio_pago m on m.id = x.medio_id and m.activo;
  get diagnostics n = row_count;
  if n = 0 or n <> jsonb_array_length(p_pagos) then
    raise exception 'Pagos vacíos o con un medio inválido';
  end if;
end $$;

create function public.anular_venta(p_id uuid, p_motivo text)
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
end $$;

-- p_contado: [{"medio_id":1,"importe":4500000}, ...]
create function public.cerrar_turno(p_turno uuid, p_contado jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.mi_rol() is null then raise exception 'Sin permiso'; end if;
  update public.turno set cerrado_en = now(), cerrado_por = auth.uid()
  where id = p_turno and cerrado_en is null;
  if not found then raise exception 'El turno no está abierto'; end if;
  insert into public.arqueo (turno_id, medio_id, importe_contado)
  select p_turno, x.medio_id, x.importe
  from jsonb_to_recordset(p_contado) as x(medio_id smallint, importe bigint);
end $$;

-- Esperado, contado y diferencia por turno y medio de pago.
create view public.resumen_turno with (security_invoker = true) as
select t.id as turno_id, m.id as medio_id, m.nombre, e.esperado,
       a.importe_contado as contado, a.importe_contado - e.esperado as diferencia
from public.turno t
cross join public.medio_pago m
cross join lateral (
  select (coalesce((select sum(p.importe) from public.pago p
                    join public.venta v on v.id = p.venta_id
                    where v.turno_id = t.id and v.anulada_en is null and p.medio_id = m.id), 0)
    + case when m.es_efectivo then
        t.fondo_inicial - coalesce((select sum(importe) from public.movimiento_caja
                                    where turno_id = t.id), 0)
      else 0 end)::bigint as esperado
) e
left join public.arqueo a on a.turno_id = t.id and a.medio_id = m.id;

alter table public.usuario         enable row level security;
alter table public.medio_pago      enable row level security;
alter table public.turno           enable row level security;
alter table public.venta           enable row level security;
alter table public.pago            enable row level security;
alter table public.movimiento_caja enable row level security;
alter table public.arqueo          enable row level security;

revoke all on public.usuario, public.medio_pago, public.turno, public.venta, public.pago,
  public.movimiento_caja, public.arqueo, public.resumen_turno from anon, authenticated;
grant select on public.usuario, public.medio_pago, public.turno, public.venta, public.pago,
  public.movimiento_caja, public.arqueo, public.resumen_turno to authenticated;
grant insert, update on public.usuario, public.medio_pago to authenticated;
grant insert (fondo_inicial) on public.turno to authenticated;
grant insert (turno_id, importe, motivo) on public.movimiento_caja to authenticated;

create policy leer on public.usuario for select to authenticated
  using (id = auth.uid() or public.mi_rol() = 'dueno');
create policy alta on public.usuario for insert to authenticated
  with check (public.mi_rol() = 'dueno');
create policy cambio on public.usuario for update to authenticated
  using (public.mi_rol() = 'dueno') with check (public.mi_rol() = 'dueno');

create policy leer on public.medio_pago for select to authenticated using (public.mi_rol() is not null);
create policy alta on public.medio_pago for insert to authenticated with check (public.mi_rol() = 'dueno');
create policy cambio on public.medio_pago for update to authenticated
  using (public.mi_rol() = 'dueno') with check (public.mi_rol() = 'dueno');

create policy leer on public.turno for select to authenticated using (public.mi_rol() is not null);
create policy abrir on public.turno for insert to authenticated with check (public.mi_rol() is not null);

create policy leer on public.venta for select to authenticated using (public.mi_rol() is not null);
create policy leer on public.pago for select to authenticated using (public.mi_rol() is not null);
create policy leer on public.arqueo for select to authenticated using (public.mi_rol() is not null);

create policy leer on public.movimiento_caja for select to authenticated using (public.mi_rol() is not null);
-- Solo el dueño registra salidas, y con el turno abierto.
create policy salida on public.movimiento_caja for insert to authenticated
  with check (public.mi_rol() = 'dueno'
    and exists (select 1 from public.turno t where t.id = turno_id and t.cerrado_en is null));

revoke execute on function public.mi_rol(), public.registrar_venta(uuid,uuid,jsonb,timestamptz,text),
  public.anular_venta(uuid,text), public.cerrar_turno(uuid,jsonb) from public, anon;
grant execute on function public.mi_rol(), public.registrar_venta(uuid,uuid,jsonb,timestamptz,text),
  public.anular_venta(uuid,text), public.cerrar_turno(uuid,jsonb) to authenticated;

commit;
