const test=require('node:test'), assert=require('node:assert');
const {esperadoPorMedio,arqueo}=require('../js/core/caja.js');
const medios=[{id:1,nombre:'Efectivo',es_efectivo:true},{id:2,nombre:'Débito',es_efectivo:false}];
const ventas=[{pago:[{medio_id:1,importe:3000},{medio_id:2,importe:500}]},{pago:[{medio_id:1,importe:200}]}];

test('esperado: el efectivo suma el fondo y resta las salidas',()=>{
  assert.deepStrictEqual(esperadoPorMedio({fondo:10000,ventas,salidas:[{importe:700}],medios}),{1:12500,2:500});
});
test('esperado sin ventas ni salidas',()=>{
  assert.deepStrictEqual(esperadoPorMedio({fondo:10000,medios}),{1:10000,2:0});
});
test('arqueo: diferencia por medio y total (positiva sobra, negativa falta)',()=>{
  const r=arqueo(medios,{1:12500,2:500},{1:12000,2:600});
  assert.deepStrictEqual(r.filas.map(f=>f.diferencia),[-500,100]);
  assert.strictEqual(r.total,-400);
});
test('arqueo: falta contar o importe inválido',()=>{
  assert.strictEqual(arqueo(medios,{1:100,2:0},{1:null,2:0}),null);
  assert.strictEqual(arqueo(medios,{1:100,2:0},{2:0}),null);
});
