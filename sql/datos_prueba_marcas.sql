-- DATOS DE PRUEBA: marcas de ejemplo y el mismo producto en una segunda marca. Correr una sola vez.
begin;
update public.producto p set marca = m.marca from (values
  ('Lavandina 1 l','Ayudín'),('Detergente 750 ml','Magistral'),('Jabón en polvo 800 g','Ala'),('Desodorante de piso 900 ml','Poett'),
  ('Esponja de cocina','Mortimer'),('Papel higiénico x4','Higienol'),('Cuaderno 48 hojas','Rivadavia'),('Lapicera azul','Bic'),
  ('Lápiz negro','Faber-Castell'),('Plasticola 30 g','Plasticola'),('Lápices de colores x12','Faber-Castell'),('Tijera escolar','Maped'),
  ('Azúcar 1 kg','Ledesma'),('Yerba 500 g','Playadito'),('Fideos 500 g','Matarazzo'),('Arroz 1 kg','Gallo'),('Aceite 900 ml','Natura'),
  ('Harina 000 1 kg','Cañuelas'),('Puré de tomate 520 g','Arcor'),('Jamón cocido','Paladini'),('Paleta','Paladini'),('Salame','Cagnoli'),
  ('Mortadela','Paladini'),('Queso cremoso','La Paulina'),('Queso barra','La Serenísima'),('Alfajor simple','Guaymallén'),
  ('Caramelos surtidos','Arcor'),('Chicle','Beldent'),('Chocolate 25 g','Arcor'),('Galletitas dulces','Bagley'),('Turrón','Arcor'),
  ('Gaseosa cola 2,25 l','Coca-Cola'),('Gaseosa 500 ml','Sprite'),('Agua mineral 1,5 l','Villavicencio'),('Jugo en polvo','Tang'),
  ('Cerveza 1 l','Salta'),('Pilas AA x2','Duracell'),('Lámpara LED 9 W','Philips')
) as m(nombre, marca) where p.nombre = m.nombre and p.marca is null;

with otra(nombre,marca,precio,costo,stock) as (values
  ('Yerba 500 g','Taragüí',280000,200000,12), ('Gaseosa cola 2,25 l','Manaos',220000,157100,18),
  ('Fideos 500 g','Lucchetti',115000,82100,20), ('Alfajor simple','Jorgito',90000,64300,40),
  ('Lavandina 1 l','Querubín',95000,67900,15), ('Azúcar 1 kg','Chango',150000,107100,14)
), nuevos as (
  insert into public.producto (nombre, marca, categoria, unidad, precio, stock, stock_minimo)
  select distinct on (o.nombre) o.nombre, o.marca, p.categoria, p.unidad, o.precio, o.stock, p.stock_minimo
  from otra o join public.producto p on p.nombre = o.nombre
  where not exists (select 1 from public.producto x where x.nombre = o.nombre and x.marca = o.marca)
  returning id, nombre, marca, stock
), costos as (
  insert into public.producto_costo (producto_id, costo)
  select n.id, o.costo from nuevos n join otra o using (nombre, marca)
)
insert into public.stock_movimiento (producto_id, usuario_id, cantidad, motivo)
select n.id, u.id, n.stock, 'compra' from nuevos n
cross join (select id from public.usuario where rol = 'dueno' limit 1) u;
commit;
