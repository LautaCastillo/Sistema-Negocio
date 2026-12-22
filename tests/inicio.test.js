const test=require('node:test'), assert=require('node:assert');
const {resumenInicio}=require('../js/core/inicio.js');
const medios=[{id:1,es_efectivo:true},{id:2,es_efectivo:false}];
const productos=[{id:'a',stock:'2',stock_minimo:'5',activo:true},{id:'b',stock:0,stock_minimo:0,activo:true},
  {id:'c',stock:9,stock_minimo:1,activo:true},{id:'d',stock:0,stock_minimo:3,activo:false}];
test('con turno: vendido, efectivo en caja y stock bajo ordenado',()=>{
  const r=resumenInicio({turno:{fondo_inicial:10000},medios,productos,
    ventas:[{pago:[{medio_id:1,importe:3000},{medio_id:2,importe:500}]},{pago:[{medio_id:2,importe:1000}]}]});
  assert.deepStrictEqual([r.vendido,r.cantidad,r.enCaja],[4500,2,13000]);
  assert.deepStrictEqual(r.bajos.map(p=>p.id),['b','a']);
});
test('sin turno no hay importes',()=>{
  const r=resumenInicio({turno:null,productos});
  assert.deepStrictEqual([r.vendido,r.cantidad,r.enCaja,r.bajos.length],[null,0,null,2]);
});
test('las salidas de caja se descuentan del efectivo',()=>{
  const r=resumenInicio({turno:{fondo_inicial:10000},medios,salidas:[{importe:2500}],ventas:[{pago:[{medio_id:1,importe:3000}]}]});
  assert.strictEqual(r.enCaja,10500);
});
