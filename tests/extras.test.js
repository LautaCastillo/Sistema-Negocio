const test=require('node:test'), assert=require('node:assert');
const {precioNuevo,porVencer,reposicion,textoPedido}=require('../js/core/extras.js');
const {sincronizar}=require('../js/core/cola.js');
const {esperadoPorMedio}=require('../js/core/caja.js');

test('precio nuevo redondea hacia arriba',()=>{
  assert.equal(precioNuevo(150000,10,10000),170000);
  assert.equal(precioNuevo(100000,10,100),110000);   // sin error de coma flotante
  assert.equal(precioNuevo(100000,-10,100),90000);
});
test('por vencer incluye vencidos y ordena por fecha',()=>{
  const p=[{nombre:'a',activo:true,vence:'2026-12-30'},{nombre:'b',activo:true,vence:'2026-12-01'},{nombre:'c',activo:true,vence:'2027-03-01'},{nombre:'d',activo:true,vence:null}];
  assert.deepEqual(porVencer(p,'2026-12-22',15).map(x=>[x.nombre,x.dias]),[['b',-21],['a',8]]);
});
test('reposición agrupa por proveedor y arma el pedido',()=>{
  const g=reposicion([{nombre:'Yerba',activo:true,stock:1,stock_minimo:5,unidad:'unidad',proveedor:'Norte'},{nombre:'Pan',activo:true,stock:9,stock_minimo:1,unidad:'kg'},{nombre:'Sal',activo:true,stock:0,stock_minimo:2,unidad:'unidad'}]);
  assert.deepEqual(g.map(x=>x[0]),['Norte','Sin proveedor']);
  assert.match(textoPedido(g[0][1]),/- Yerba \(quedan 1\)/);
});
test('los cobros de fiado suman y el fiado no se arquea',()=>{
  const medios=[{id:1,es_efectivo:true},{id:2},{id:5,es_fiado:true}];
  const e=esperadoPorMedio({fondo:1000,ventas:[{pago:[{medio_id:5,importe:700}]}],salidas:[],cobros:[{medio_id:1,importe:300},{medio_id:2,importe:200}],medios});
  assert.deepEqual(e,{1:1300,2:200});
});
test('la cola sube lo que puede y separa lo rechazado',async()=>{
  const cola=[{id:'a'},{id:'b'},{id:'c'},{id:'d'}];
  const r=await sincronizar(cola,async v=>{
    if(v.id==='b') throw Object.assign(new Error('precio'),{code:'P0001'});
    if(v.id==='c') throw new Error('sin red');
  });
  assert.equal(r.subidas,1);
  assert.deepEqual(r.cola.map(v=>[v.id,v.error||null]),[['b','precio'],['c',null],['d',null]]);
});
