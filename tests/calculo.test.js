const test=require('node:test');
const assert=require('node:assert');
const {prep,priceFor,breakdown,costoPorcion}=require('../js/core/calculo.js');
const {DEFAULTS}=require('../js/config/valores.js');

const base=()=>prep(DEFAULTS,{costo:1000,incluyeIva:true,rubro:0,fleteOn:true});
const medio=id=>DEFAULTS.medios.find(m=>m.id===id);

test('precios del ejemplo',()=>{
  assert.strictEqual(priceFor(base(),DEFAULTS,medio('efectivo')),1370);
  assert.strictEqual(priceFor(base(),DEFAULTS,medio('deb0')),1390);
});

test('la ganancia nunca queda por debajo de la pedida',()=>{
  const b=base();
  for(const m of DEFAULTS.medios){
    const P=priceFor(b,DEFAULTS,m);
    assert.ok(breakdown(b,DEFAULTS,m,P).ganancia>=b.costoTotal*b.g-1e-6,m.id);
  }
});

test('costo de una porción con merma',()=>{
  assert.strictEqual(costoPorcion({base:'kg',precio:9000,merma:10,gramos:100}),1000);
});
