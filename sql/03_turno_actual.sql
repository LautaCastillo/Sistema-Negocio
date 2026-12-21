-- Turno abierto con el nombre de quien lo abrió (un empleado no puede leer otras filas de usuario).
create function public.turno_actual()
returns table (id uuid, abierto_en timestamptz, fondo_inicial bigint, abierto_por text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.abierto_en, t.fondo_inicial, u.nombre
  from public.turno t join public.usuario u on u.id = t.abierto_por
  where t.cerrado_en is null and public.mi_rol() is not null
$$;
revoke execute on function public.turno_actual() from public, anon;
grant execute on function public.turno_actual() to authenticated;
