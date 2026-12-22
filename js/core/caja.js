// Importes en centavos. El efectivo esperado incluye el fondo y descuenta las salidas (igual que resumen_turno).
// cobros: deudas de fiado cobradas en el turno. El fiado no se cuenta en el arqueo.
function esperadoPorMedio({fondo,ventas=[],salidas=[],medios,cobros=[]}){
  const esperado={};
  for(const m of medios) if(!m.es_fiado) esperado[m.id]=m.es_efectivo?fondo-salidas.reduce((s,x)=>s+x.importe,0):0;
  for(const v of ventas) for(const p of v.pago) if(p.medio_id in esperado) esperado[p.medio_id]+=p.importe;
  for(const c of cobros) if(c.medio_id in esperado) esperado[c.medio_id]+=c.importe;
  return esperado;
}
// contado: {medio_id: centavos|null}. Diferencia positiva: sobra. null si falta contar un medio.
function arqueo(medios,esperado,contado){
  const filas=[]; let total=0;
  for(const m of medios.filter(x=>!x.es_fiado)){
    const c=contado[m.id];
    if(c==null) return null;
    filas.push({id:m.id,nombre:m.nombre,esperado:esperado[m.id],contado:c,diferencia:c-esperado[m.id]});
    total+=c-esperado[m.id];
  }
  return {filas,total};
}
if(typeof module!=='undefined') module.exports={esperadoPorMedio,arqueo};
