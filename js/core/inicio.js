// Números de la pantalla de Inicio. Importes en centavos; null si no hay turno abierto.
function resumenInicio({turno,ventas=[],medios=[],productos=[]}){
  const efectivo=new Set(medios.filter(m=>m.es_efectivo).map(m=>m.id));
  let vendido=0,enEfectivo=0;
  for(const v of ventas) for(const p of v.pago){
    vendido+=p.importe;
    if(efectivo.has(p.medio_id)) enEfectivo+=p.importe;
  }
  const bajos=productos.filter(p=>p.activo&&Number(p.stock)<=Number(p.stock_minimo)).sort((a,b)=>Number(a.stock)-Number(b.stock));
  return {vendido:turno?vendido:null,cantidad:turno?ventas.length:0,enCaja:turno?turno.fondo_inicial+enEfectivo:null,bajos};
}
if(typeof module!=='undefined') module.exports={resumenInicio};
