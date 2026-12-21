const test=require('node:test');
const assert=require('node:assert');
const {aCantidad,cantidadVenta,importeLinea,filtrar,nombreDe}=require('../js/core/stock.js');

test('cantidades: coma o punto son decimales, nunca miles',()=>{
  assert.strictEqual(aCantidad('0,250','kg'),0.25);
  assert.strictEqual(aCantidad('0.250','kg'),0.25);
  assert.strictEqual(aCantidad(' 3 ','unidad'),3);
});
test('cantidades inválidas',()=>{
  for(const t of ['','0','-1','abc','1,2345','1.000,5']) assert.strictEqual(aCantidad(t,'kg'),null,t);
  assert.strictEqual(aCantidad('1,5','unidad'),null);
});
test('los ajustes admiten negativos',()=>{
  assert.strictEqual(aCantidad('-2','unidad',true),-2);
  assert.strictEqual(aCantidad('0','unidad',true),null);
});
test('importe de línea redondeado a centavos',()=>{
  assert.strictEqual(importeLinea(1000000,0.25),250000);
  assert.strictEqual(importeLinea(333,1.5),500);
});
test('búsqueda sin acentos ni mayúsculas, o por código exacto',()=>{
  const p=[{nombre:'Azúcar Ledesma',codigo:'779'},{nombre:'Yerba'}];
  assert.strictEqual(filtrar(p,'azucar').length,1);
  assert.strictEqual(filtrar(p,'779')[0].nombre,'Azúcar Ledesma');
  assert.strictEqual(filtrar(p,'').length,2);
});
test('lo que va por kilo se vende en gramos',()=>{
  assert.strictEqual(cantidadVenta('250','kg'),0.25);
  assert.strictEqual(cantidadVenta('1500','kg'),1.5);
  for(const t of ['','0','0,25','-100','abc']) assert.strictEqual(cantidadVenta(t,'kg'),null,t);
  assert.strictEqual(cantidadVenta('1,5','litro'),1.5);
  assert.strictEqual(cantidadVenta('2','unidad'),2);
});
test('buscar también por categoría',()=>{
  const p=[{nombre:'Turrón',categoria:'Golosinas'},{nombre:'Yerba',categoria:'Mercadería'}];
  assert.strictEqual(filtrar(p,'golosinas')[0].nombre,'Turrón');
  assert.strictEqual(filtrar(p,'mercaderia')[0].nombre,'Yerba');
});
test('marca: se muestra junto al nombre y se puede buscar con él',()=>{
  const p=[{nombre:'Yerba 500 g',marca:'Playadito',categoria:'Mercadería'},{nombre:'Yerba 500 g',marca:'Taragüí',categoria:'Mercadería'}];
  assert.strictEqual(nombreDe(p[0]),'Yerba 500 g · Playadito');
  assert.strictEqual(nombreDe({nombre:'Pan francés',marca:null}),'Pan francés');
  assert.strictEqual(filtrar(p,'taragui').length,1);
  assert.strictEqual(filtrar(p,'yerba playa')[0].marca,'Playadito');
  assert.strictEqual(filtrar(p,'yerba').length,2);
});
