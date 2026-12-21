const test=require('node:test');
const assert=require('node:assert');
const {aCentavos,pantallaVentas}=require('../js/core/turno.js');

test('aCentavos acepta cero y decimales, rechaza negativos y vacíos',()=>{
  assert.strictEqual(aCentavos(0),0);
  assert.strictEqual(aCentavos(1500.5),150050);
  assert.strictEqual(aCentavos(0.29),29);
  assert.strictEqual(aCentavos(-1),null);
  assert.strictEqual(aCentavos(NaN),null);
});

test('pantallaVentas según sesión, usuario y turno',()=>{
  const u={activo:true};
  assert.strictEqual(pantallaVentas({sesion:null}),'ingreso');
  assert.strictEqual(pantallaVentas({sesion:{},usuario:null}),'sinPermiso');
  assert.strictEqual(pantallaVentas({sesion:{},usuario:{activo:false}}),'sinPermiso');
  assert.strictEqual(pantallaVentas({sesion:{},usuario:u,turno:null}),'abrir');
  assert.strictEqual(pantallaVentas({sesion:{},usuario:u,turno:{}}),'abierto');
});
