/* ---------- Inicio: indicadores, pendientes y accesos ---------- */
const inicio={productos:[]};

PANTALLAS.inicio={
  async cargar(){
    const turno=await nube.turnoAbierto();
    const [productos,medios,ventas,salidas,cobros]=await Promise.all([nube.productos(),turno?nube.mediosPago():[],turno?nube.ventasTurno(turno.id):[],turno?nube.salidasTurno(turno.id):[],turno?nube.cobrosTurno(turno.id):[]]);
    return {turno,productos,medios,ventas,salidas,cobros};
  },
  pintar(d){
    const u=usuarioActual, dueno=u.rol==='dueno', r=resumenInicio(d);
    inicio.productos=d.productos.filter(p=>p.activo);
    const plata=c=>c===null?'—':money(c/100,0);
    const kpi=(t,v,s,alerta)=>`<div class="kpi${alerta?' aviso':''}"><span>${t}</span><b>${v}</b><small>${s}</small></div>`;
    const fila=(titulo,detalle,boton)=>`<li><span><b>${titulo}</b><small>${detalle}</small></span>${boton||''}</li>`;
    const boton=(accion,texto,id)=>`<button type="button" class="btn ghost small" data-act="${accion}"${id?` data-v="${id}"`:''}>${texto}</button>`;
    let desde='';
    if(d.turno){
      const a=new Date(d.turno.abierto_en), hoy=a.toDateString()===new Date().toDateString();
      desde=(hoy?'Desde las ':'Desde el '+a.toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'})+' a las ')+a.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false});
    }
    const vencen=porVencer(inicio.productos,hoyISO());
    const pendientes=r.bajos.slice(0,5).map(p=>fila(esc(nombreDe(p)),Number(p.stock)<=0?'Sin stock':(Number(p.stock)===1?'Queda ':'Quedan ')+cant(p.stock,p.unidad),dueno?boton('iCargar','Cargar',p.id):''));
    if(r.bajos.length>5) pendientes.push(fila(`${r.bajos.length-5} productos más`,'Con stock bajo',boton('iStock','Ver')));
    pendientes.push(...vencen.slice(0,5).map(p=>fila(esc(nombreDe(p)),p.dias<0?'Venció hace '+-p.dias+' días':p.dias===0?'Vence hoy':'Vence en '+p.dias+' días',dueno?boton('iEditar','Ver',p.id):'')));
    if(dueno&&r.bajos.length) pendientes.push(fila('Pedido a proveedores','Lista de lo que falta',boton('iPedido','Armar')));
    pendientes.push(d.turno?fila('Turno abierto',desde,boton('iVentas','Ver')):fila('No hay turno abierto','Abrilo para poder vender',boton('iVentas','Abrir')));
    $('#app').innerHTML=`<div class="inicio">
      ${FEATURES.ventasDiarias?`<div class="arriba">
        <div class="buscador"><input id="iBuscar" type="text" autocomplete="off" aria-label="Buscar un producto para vender" placeholder="Buscar un producto para vender"><div id="iResultados"></div></div>
        <button type="button" class="btn" data-act="iVentas">Nueva venta</button></div>`:''}
      <div class="saludo"><h2>Hola, ${esc(u.nombre)}</h2><p class="hint">${dueno?'Dueño':'Personal'}</p></div>
      <div class="indicadores">
        ${kpi('Vendido en el turno',plata(r.vendido),d.turno?r.cantidad+(r.cantidad===1?' venta':' ventas'):'Sin turno')}
        ${kpi('En caja',plata(r.enCaja),'Efectivo')}
        ${kpi('Stock bajo',r.bajos.length,'Por reponer',r.bajos.length>0)}
      </div>
      <section class="card atender"><h2>Para atender ahora</h2><ul>${pendientes.join('')}</ul></section>
      <div class="accesos">${dueno?'<button type="button" class="opt" data-act="iNuevo">Nuevo producto</button>':''}
        ${FEATURES.calculadora?'<button type="button" class="opt" data-act="tab" data-v="calc">Calculadora</button>':''}</div>
      ${botonSalir}
    </div>`;
  }
};
// Abre Stock y, si se pide, el panel que corresponde.
async function irAStock(dialogo,id){
  await show('stock');
  if(dialogo) abrirDialogo(dialogo,id); else $('#sBuscar')?.focus();
}
document.addEventListener('input',e=>{
  if(e.target.id!=='iBuscar') return;
  const texto=e.target.value.trim(), r=texto?filtrar(inicio.productos,texto).slice(0,6):[];
  $('#iResultados').innerHTML=r.map(p=>resultado(p,'iVender')).join('')||(texto?'<p class="hint">No hay productos con ese nombre.</p>':'');
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='iBuscar'){e.preventDefault();$('#iResultados .res')?.click()}});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act^="i"]'); if(!b) return;
  const a=b.dataset.act;
  if(a==='iVentas') show('ventas');
  else if(a==='iStock') irAStock();
  else if(a==='iNuevo') irAStock('producto');
  else if(a==='iCargar') irAStock('mover',b.dataset.v);
  else if(a==='iEditar') irAStock('producto',b.dataset.v);
  else if(a==='iPedido') irAStock('pedido');
  else if(a==='iVender'){sumarAlCarrito(inicio.productos.find(p=>p.id===b.dataset.v));show('ventas')}
});
