-- Borra las ventas y turnos de prueba, y los productos de prueba sin ventas reales.
begin;
delete from public.venta_item_costo where item_id in (select id from public.venta_item where venta_id::text like 'dddddddd%');
delete from public.stock_movimiento where venta_id::text like 'dddddddd%';
delete from public.venta_item where venta_id::text like 'dddddddd%';
delete from public.pago where venta_id::text like 'dddddddd%';
delete from public.venta where id::text like 'dddddddd%';
delete from public.turno t where t.id::text like 'eeeeeeee%' and not exists (select 1 from public.venta v where v.turno_id = t.id);
-- Compras ficticias que equilibraban el stock (fechadas a las 08:00:00 exactas).
delete from public.stock_movimiento where motivo = 'compra' and venta_id is null
  and (fecha at time zone 'America/Argentina/Salta')::time = time '08:00';
-- Se borran los productos de prueba que no tengan ventas reales. Los tuyos (otro nombre) no se tocan.
create temp table sobrantes on commit drop as
  select id from public.producto p where not exists (select 1 from public.venta_item i where i.producto_id = p.id)
  and p.nombre in (
  'Lavandina 1 l',
  'Detergente 750 ml',
  'Jabón en polvo 800 g',
  'Desodorante de piso 900 ml',
  'Esponja de cocina',
  'Papel higiénico x4',
  'Lavandina suelta',
  'Cuaderno 48 hojas',
  'Lapicera azul',
  'Lápiz negro',
  'Goma de borrar',
  'Plasticola 30 g',
  'Lápices de colores x12',
  'Tijera escolar',
  'Azúcar 1 kg',
  'Yerba 500 g',
  'Fideos 500 g',
  'Arroz 1 kg',
  'Aceite 900 ml',
  'Harina 000 1 kg',
  'Puré de tomate 520 g',
  'Jamón cocido',
  'Paleta',
  'Salame',
  'Mortadela',
  'Queso cremoso',
  'Queso barra',
  'Pan francés',
  'Bizcochos',
  'Tortillas',
  'Facturas',
  'Alfajor simple',
  'Caramelos surtidos',
  'Chicle',
  'Chocolate 25 g',
  'Chupetín',
  'Galletitas dulces',
  'Turrón',
  'Gaseosa cola 2,25 l',
  'Gaseosa 500 ml',
  'Agua mineral 1,5 l',
  'Jugo en polvo',
  'Soda sifón 2 l',
  'Cerveza 1 l',
  'Globos x25',
  'Velas de cumpleaños x12',
  'Vasos descartables x50',
  'Serpentina',
  'Bengala para torta',
  'Cinta decorativa',
  'Aros',
  'Pulsera',
  'Collar',
  'Anillo',
  'Hebilla para pelo',
  'Gomitas para pelo x10',
  'Cargador USB',
  'Cable USB tipo C',
  'Auriculares con cable',
  'Pilas AA x2',
  'Lámpara LED 9 W',
  'Zapatilla 4 tomas',
  'Cable unipolar 2,5 mm');
delete from public.stock_movimiento where producto_id in (select id from sobrantes);
delete from public.producto_costo where producto_id in (select id from sobrantes);
delete from public.producto where id in (select id from sobrantes);
commit;
