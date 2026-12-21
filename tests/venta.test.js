const test=require('node:test');
const assert=require('node:assert');
const {armarPagos,totalesPorMedio}=require('../js/core/venta.js');

test('un solo medio lleva todo el importe',()=>{
  assert.deepStrictEqual(armarPagos({total:150000,medio:2}),{pagos:[{medio_id:2,importe:150000}]});
});
test('sin importe o sin medio es error',()=>{
  assert.ok(armarPagos({total:null,medio:1}).error);
  assert.ok(armarPagos({total:0,medio:1}).error);
  assert.ok(armarPagos({total:100,medio:null}).error);
});
test('dividido: las partes tienen que sumar el total',()=>{
  const d=partes=>armarPagos({total:1000,dividido:true,partes});
  assert.deepStrictEqual(d({1:600,2:400,3:0}).pagos,[{medio_id:1,importe:600},{medio_id:2,importe:400}]);
  assert.strictEqual(d({1:600}).falta,400);
  assert.strictEqual(d({1:1200}).falta,-200);
  assert.ok(d({1:1000,2:null}).error);
});
test('totales por medio',()=>{
  const v=[{pago:[{medio_id:1,importe:500},{medio_id:2,importe:300}]},{pago:[{medio_id:1,importe:200}]}];
  assert.deepStrictEqual(totalesPorMedio(v),{porMedio:{1:700,2:300},total:1000});
});
