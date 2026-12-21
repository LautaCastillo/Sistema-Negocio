// Importes en centavos. partes: {medio_id: importe}, 0 si está vacío y null si no es un número.
function armarPagos({total,medio,dividido,partes={}}){
  if(!(total>0)) return {error:'Ingresá el importe de la venta.'};
  if(!dividido) return medio?{pagos:[{medio_id:medio,importe:total}]}:{error:'Elegí cómo paga.'};
  const lista=Object.entries(partes);
  if(lista.some(([,v])=>v===null)) return {error:'Revisá los importes: hay uno que no es válido.'};
  const falta=total-lista.reduce((s,[,v])=>s+v,0);
  if(falta!==0) return {error:'Las partes no suman el total.',falta};
  return {pagos:lista.filter(([,v])=>v>0).map(([k,v])=>({medio_id:Number(k),importe:v}))};
}
function totalesPorMedio(ventas){
  const porMedio={}; let total=0;
  for(const v of ventas) for(const p of v.pago){
    porMedio[p.medio_id]=(porMedio[p.medio_id]||0)+p.importe; total+=p.importe;
  }
  return {porMedio,total};
}
if(typeof module!=='undefined') module.exports={armarPagos,totalesPorMedio};
