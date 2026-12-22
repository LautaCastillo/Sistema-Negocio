-- Cierra solos, al cambiar el día en Salta, los turnos que quedaron abiertos.
-- No hay arqueo: nadie contó la plata, así que no se inventa.
alter table public.turno add column cierre_automatico boolean not null default false;

-- Un turno cerrado tiene quién lo cerró, salvo que se haya cerrado solo.
alter table public.turno drop constraint turno_check;
alter table public.turno add constraint turno_check check (
  case when cerrado_en is null then cerrado_por is null and not cierre_automatico
       else (cerrado_por is null) = cierre_automatico end);

create function public.cerrar_turnos_olvidados() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  update public.turno set cerrado_en = now(), cierre_automatico = true
  where cerrado_en is null
    and (abierto_en at time zone 'America/Argentina/Salta')::date
      < (now() at time zone 'America/Argentina/Salta')::date;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.cerrar_turnos_olvidados() from public, anon, authenticated;

-- Cada hora en punto: cierra a las 00:00 y, si esa corrida falla, la siguiente lo corrige.
create extension if not exists pg_cron;
select cron.schedule('cerrar-turnos-olvidados', '0 * * * *', 'select public.cerrar_turnos_olvidados()');
