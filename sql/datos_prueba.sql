-- DATOS DE PRUEBA: nombres genéricos, precios, costos y cantidades inventados. Reemplazar por los reales.
-- Carga una sola vez, sobre una tabla de productos vacía.
with datos(categoria,nombre,unidad,precio,costo,stock,minimo) as (values
  ('Art. de limpieza','Lavandina 1 l','unidad',120000,85700,18,6),
  ('Art. de limpieza','Detergente 750 ml','unidad',180000,128600,14,5),
  ('Art. de limpieza','Jabón en polvo 800 g','unidad',320000,228600,2,4),
  ('Art. de limpieza','Desodorante de piso 900 ml','unidad',150000,107100,11,4),
  ('Art. de limpieza','Esponja de cocina','unidad',60000,42900,30,10),
  ('Art. de limpieza','Papel higiénico x4','unidad',240000,171400,20,8),
  ('Art. de limpieza','Lavandina suelta','litro',70000,50000,40,10),
  ('Útiles','Cuaderno 48 hojas','unidad',150000,107100,25,8),
  ('Útiles','Lapicera azul','unidad',50000,35700,60,20),
  ('Útiles','Lápiz negro','unidad',35000,25000,48,15),
  ('Útiles','Goma de borrar','unidad',30000,21400,30,10),
  ('Útiles','Plasticola 30 g','unidad',90000,64300,3,6),
  ('Útiles','Lápices de colores x12','unidad',320000,228600,9,3),
  ('Útiles','Tijera escolar','unidad',180000,128600,7,3),
  ('Mercadería','Azúcar 1 kg','unidad',160000,114300,22,8),
  ('Mercadería','Yerba 500 g','unidad',260000,185700,16,6),
  ('Mercadería','Fideos 500 g','unidad',130000,92900,30,10),
  ('Mercadería','Arroz 1 kg','unidad',200000,142900,18,6),
  ('Mercadería','Aceite 900 ml','unidad',320000,228600,10,4),
  ('Mercadería','Harina 000 1 kg','unidad',110000,78600,0,6),
  ('Mercadería','Puré de tomate 520 g','unidad',90000,64300,24,8),
  ('Fiambres y quesos','Jamón cocido','kg',1200000,857100,4.5,1.5),
  ('Fiambres y quesos','Paleta','kg',850000,607100,3.8,1.5),
  ('Fiambres y quesos','Salame','kg',1400000,1000000,3.2,1),
  ('Fiambres y quesos','Mortadela','kg',600000,428600,0.6,1),
  ('Fiambres y quesos','Queso cremoso','kg',980000,700000,6.5,2),
  ('Fiambres y quesos','Queso barra','kg',1100000,785700,4,1.5),
  ('Panadería','Pan francés','kg',250000,178600,8,3),
  ('Panadería','Bizcochos','kg',450000,321400,2.5,1),
  ('Panadería','Tortillas','unidad',35000,25000,30,10),
  ('Panadería','Facturas','unidad',50000,35700,24,12),
  ('Golosinas','Alfajor simple','unidad',70000,50000,60,20),
  ('Golosinas','Caramelos surtidos','kg',650000,464300,4,1),
  ('Golosinas','Chicle','unidad',15000,10700,200,50),
  ('Golosinas','Chocolate 25 g','unidad',90000,64300,35,10),
  ('Golosinas','Chupetín','unidad',20000,14300,80,30),
  ('Golosinas','Galletitas dulces','unidad',120000,85700,26,10),
  ('Golosinas','Turrón','unidad',35000,25000,4,12),
  ('Bebidas','Gaseosa cola 2,25 l','unidad',350000,250000,24,8),
  ('Bebidas','Gaseosa 500 ml','unidad',140000,100000,30,12),
  ('Bebidas','Agua mineral 1,5 l','unidad',110000,78600,22,8),
  ('Bebidas','Jugo en polvo','unidad',35000,25000,90,30),
  ('Bebidas','Soda sifón 2 l','unidad',100000,71400,12,4),
  ('Bebidas','Cerveza 1 l','unidad',300000,214300,5,8),
  ('Cotillón','Globos x25','unidad',220000,157100,12,4),
  ('Cotillón','Velas de cumpleaños x12','unidad',90000,64300,15,5),
  ('Cotillón','Vasos descartables x50','unidad',180000,128600,10,4),
  ('Cotillón','Serpentina','unidad',30000,21400,40,10),
  ('Cotillón','Bengala para torta','unidad',80000,57100,18,6),
  ('Cotillón','Cinta decorativa','metro',15000,10700,120,20),
  ('Bijouterie','Aros','unidad',150000,107100,20,5),
  ('Bijouterie','Pulsera','unidad',180000,128600,14,4),
  ('Bijouterie','Collar','unidad',280000,200000,8,3),
  ('Bijouterie','Anillo','unidad',120000,85700,16,4),
  ('Bijouterie','Hebilla para pelo','unidad',70000,50000,30,10),
  ('Bijouterie','Gomitas para pelo x10','unidad',90000,64300,2,5),
  ('Electrónica','Cargador USB','unidad',650000,464300,8,3),
  ('Electrónica','Cable USB tipo C','unidad',350000,250000,12,4),
  ('Electrónica','Auriculares con cable','unidad',500000,357100,9,3),
  ('Electrónica','Pilas AA x2','unidad',180000,128600,24,8),
  ('Electrónica','Lámpara LED 9 W','unidad',220000,157100,15,5),
  ('Electrónica','Zapatilla 4 tomas','unidad',750000,535700,1,2),
  ('Electrónica','Cable unipolar 2,5 mm','metro',90000,64300,90,20)
), nuevos as (
  insert into public.producto (categoria,nombre,unidad,precio,stock,stock_minimo)
  select categoria,nombre,unidad,precio,stock,minimo from datos
  where not exists (select 1 from public.producto)
  returning id,nombre,stock
), costos as (
  insert into public.producto_costo (producto_id,costo)
  select n.id,d.costo from nuevos n join datos d using (nombre)
)
insert into public.stock_movimiento (producto_id,usuario_id,cantidad,motivo)
select n.id,u.id,n.stock,'compra' from nuevos n
cross join (select id from public.usuario where rol='dueno' limit 1) u
where n.stock>0;
