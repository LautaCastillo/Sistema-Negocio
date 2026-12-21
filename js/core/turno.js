// Pesos a centavos (entero). null si no es un importe válido.
function aCentavos(n){
  return Number.isFinite(n)&&n>=0?Math.round(n*100):null;
}
// Qué pantalla de Ventas corresponde.
function pantallaVentas({sesion,usuario,turno}){
  if(!sesion) return 'ingreso';
  if(!usuario||!usuario.activo) return 'sinPermiso';
  return turno?'abierto':'abrir';
}
if(typeof module!=='undefined') module.exports={aCentavos,pantallaVentas};
