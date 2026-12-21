-- Ventas y caja. Importes en centavos. Ejecutar una sola vez en el editor SQL de Supabase.
begin;

create table public.usuario (
  id     uuid primary key references auth.users(id),
  nombre text not null,
  rol    text not null check (rol in ('dueno','empleado')),
  activo boolean not null default true
);

create table public.medio_pago (
  id                smallint generated always as identity primary key,
  nombre            text not null unique,
  comision          numeric(5,2) not null default 0 check (comision >= 0),
  dias_acreditacion smallint not null default 0 check (dias_acreditacion >= 0),
  es_efectivo       boolean not null default false,
  activo            boolean not null default true
);

create table public.turno (
  id            uuid primary key default gen_random_uuid(),
  abierto_por   uuid not null default auth.uid() references public.usuario(id),
  abierto_en    timestamptz not null default now(),
  fondo_inicial bigint not null check (fondo_inicial >= 0),
  cerrado_por   uuid references public.usuario(id),
  cerrado_en    timestamptz,
  check ((cerrado_por is null) = (cerrado_en is null))
);
-- Un solo turno abierto a la vez (una caja).
create unique index turno_unico_abierto on public.turno ((true)) where cerrado_en is null;

create table public.venta (
  id               uuid primary key,  -- lo genera el dispositivo
  turno_id         uuid not null references public.turno(id),
  usuario_id       uuid not null references public.usuario(id),
  creada_en        timestamptz not null,
  origen           text not null default 'manual' check (origen in ('manual','foto')),
  anulada_en       timestamptz,
  anulada_por      uuid references public.usuario(id),
  motivo_anulacion text
);
create index on public.venta (turno_id);

create table public.pago (
  id                bigint generated always as identity primary key,
  venta_id          uuid not null references public.venta(id),
  medio_id          smallint not null references public.medio_pago(id),
  importe           bigint not null check (importe > 0),
  comision_aplicada numeric(5,2) not null
);
create index on public.pago (venta_id);

create table public.movimiento_caja (
  id         uuid primary key default gen_random_uuid(),
  turno_id   uuid not null references public.turno(id),
  usuario_id uuid not null default auth.uid() references public.usuario(id),
  importe    bigint not null check (importe > 0),
  motivo     text not null check (btrim(motivo) <> ''),
  fecha      timestamptz not null default now()
);

create table public.arqueo (
  turno_id        uuid not null references public.turno(id),
  medio_id        smallint not null references public.medio_pago(id),
  importe_contado bigint not null check (importe_contado >= 0),
  primary key (turno_id, medio_id)
);

insert into public.medio_pago (nombre, es_efectivo) values
  ('Efectivo', true), ('Transferencia o QR', false), ('Débito', false), ('Crédito', false);

commit;
