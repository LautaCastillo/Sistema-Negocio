// Precio con un porcentaje aplicado, redondeado hacia arriba. Igual que actualizar_precios en la base.
function precioNuevo(precio,porcentaje,redondeo){
  const n=precio*Math.round((100+porcentaje)*100);
  return Math.max(Math.ceil(n/(10000*redondeo)),1)*redondeo;
}
// Fechas 'AAAA-MM-DD'. dias negativo: ya venció.
function porVencer(productos,hoy,aviso=15){
  const dia=f=>Date.parse(f+'T00:00:00Z')/864e5;
  return productos.filter(p=>p.activo&&p.vence).map(p=>({...p,dias:dia(p.vence)-dia(hoy)}))
    .filter(p=>p.dias<=aviso).sort((a,b)=>a.dias-b.dias);
}
// [[proveedor, productos con stock bajo]]; "Sin proveedor" al final.
function reposicion(productos){
  const grupos={};
  for(const p of productos.filter(x=>x.activo&&Number(x.stock)<=Number(x.stock_minimo)))
    (grupos[p.proveedor||'Sin proveedor']??=[]).push(p);
  return Object.entries(grupos).sort(([a],[b])=>(a==='Sin proveedor')-(b==='Sin proveedor')||a.localeCompare(b,'es'));
}
function textoPedido(productos){
  return 'Hola, necesito reponer:\n'+productos.map(p=>`- ${p.marca?p.nombre+' · '+p.marca:p.nombre} (quedan ${String(+Number(p.stock).toFixed(3)).replace('.',',')}${p.unidad==='unidad'?'':' '+p.unidad})`).join('\n');
}
if(typeof module!=='undefined') module.exports={precioNuevo,porVencer,reposicion,textoPedido};
