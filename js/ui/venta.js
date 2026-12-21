/* ---------- Ventas: abrir turno y vender por producto ---------- */
// id: se conserva mientras se reintente la misma venta, así el servidor no la duplica.
const venta={visibles:8,categoria:'',turno:null,productos:[],items:[],medio:null,dividido:false,id:null,firma:''};
const UNIDADES={unidad:'u.',kg:'kg',litro:'l',metro:'m',cm:'cm'};
const pesos=c=>money(c/100,2);
// Menos de un kilo se muestra en gramos.
const cant=(n,u)=>u==='kg'&&Math.abs(n)<1&&Number(n)!==0?Math.round(n*1000)+' g':numStr(+Number(n).toFixed(3))+' '+UNIDADES[u];
const sufijo=u=>u==='kg'?'g':UNIDADES[u];
const categorias=lista=>[...new Set(lista.map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
const resultado=(p,accion)=>`<button type="button" class="res" data-act="${accion}" data-v="${p.id}"><span>${esc(nombreDe(p))}<small>Quedan ${cant(p.stock,p.unidad)}</small></span><b>${pesos(p.precio)}${p.unidad==='unidad'?'':' / '+UNIDADES[p.unidad]}</b></button>`;
const porId=id=>venta.productos.find(p=>p.id===id);
function vaciarCarrito(){Object.assign(venta,{items:[],medio:null,dividido:false,firma:''})}

PANTALLAS.ventas={
  async cargar(){
    const turno=await nube.turnoAbierto();
    if(!turno) return {turno};
    const [medios,ventas,productos,top]=await Promise.all([nube.mediosPago(),nube.ventasTurno(turno.id),nube.productos(),nube.masVendidos()]);
    return {turno,medios,ventas,productos:productos.filter(p=>p.activo),top};
  },
  pintar(d,aviso,ok){
    if(!d.turno){
      $('#app').innerHTML=`<form class="card angosta" id="fTurno" novalidate><h2>Abrir turno</h2>
        <p class="hint">${esc(usuarioActual.nombre)}, contá el efectivo que hay en la caja antes de empezar.</p>
        <label for="vFondo">Fondo inicial ($)</label><input id="vFondo" type="text" inputmode="decimal" autocomplete="off">
        ${mensajes(aviso)}<button class="btn full" type="submit">Abrir turno</button></form><div class="angosta">${botonSalir}</div>`;
      return;
    }
    pintarCaja(d,aviso,ok);
  }
};

function pintarCaja({turno,medios,ventas,productos,top},aviso,ok){
  Object.assign(venta,{turno:turno.id,productos,medio:null,dividido:false});
  venta.items=venta.items.filter(i=>porId(i.id));
  const {porMedio,total}=totalesPorMedio(ventas);
  const rapidos=top.map(porId).filter(Boolean);
  const botones=(rapidos.length?rapidos:productos).slice(0,8);
  const hora=f=>new Date(f).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false});
  $('#app').innerHTML=`<div class="caja">
    <section class="card catalogo"><h2>Productos</h2>
      ${productos.length?`<label for="vBuscar">Buscar por nombre</label><input id="vBuscar" type="text" autocomplete="off" enterkeyhint="done">
      <div id="vResultados"></div>
      <div class="lbl">Categorías</div>
      <div class="chips">${categorias(productos).map(c=>`<button type="button" class="chip" data-act="vCategoria" data-v="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
      <div id="vDeCategoria" class="de-categoria"></div>
      <div class="lbl">${rapidos.length?'Más vendidos':'Accesos rápidos'}</div>
      <div class="medios">${botones.map(p=>`<button type="button" class="opt" data-act="vAgregar" data-v="${p.id}">${esc(nombreDe(p))}<small>${pesos(p.precio)} / ${UNIDADES[p.unidad]}</small></button>`).join('')}</div>`
      :`<p>Todavía no hay productos cargados.</p><button class="btn" type="button" data-act="tab" data-v="stock">Ir a Stock</button>`}
      ${FEATURES.codigoBarras?'':'<button class="btn ghost full" type="button" disabled>Escanear código de barras (desactivado)</button>'}
    </section>
  <form class="card carrito" id="fVenta" novalidate><h2>Venta actual</h2>
    <div id="vCarrito"></div>
    <div class="fila-total"><span>Total</span><span class="total" id="vTotal"></span></div>
    <div id="vUno"><div class="lbl">¿Cómo paga?</div>
      <div class="medios" role="group" aria-label="Medio de pago">${medios.map(m=>`<button type="button" class="opt" data-act="vMedio" data-v="${m.id}" aria-pressed="false">${esc(m.nombre)}</button>`).join('')}</div></div>
    <div id="vPartes" hidden>${medios.map(m=>`<label for="vP${m.id}">${esc(m.nombre)} ($)</label><input id="vP${m.id}" data-parte="${m.id}" type="text" inputmode="decimal" autocomplete="off">`).join('')}
      <p class="hint" id="vFalta" aria-live="polite"></p></div>
    ${mensajes(aviso,ok)}
    <div class="ventas-acciones"><button class="btn full" type="submit">Registrar venta</button>
      <button class="btn ghost full" type="button" data-act="vDividir">Pagó con más de un medio</button></div>
  </form>
  <div class="historial">
    <section class="card"><h2>Ventas del turno</h2>
      <div class="total">${pesos(total)}</div>
      <p class="hint">${ventas.length} ${ventas.length===1?'venta':'ventas'} · abrió ${esc(turno.abierto_por)} el ${esc(new Date(turno.abierto_en).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short',hour12:false}))} con ${pesos(turno.fondo_inicial)}</p>
      ${ventas.length?`<table>${medios.filter(m=>porMedio[m.id]).map(m=>`<tr><td>${esc(m.nombre)}</td><td class="n">${pesos(porMedio[m.id])}</td></tr>`).join('')}</table>
      <h3>Últimas</h3><table>${ventas.map((v,n)=>`<tr class="fila-venta"${n<venta.visibles?'':' hidden'}><td>${hora(v.creada_en)}<br><span class="hint">${v.venta_item.map(i=>esc(nombreDe(i.producto))+' × '+cant(i.cantidad,i.producto.unidad)).join(', ')}</span></td><td class="n">${pesos(v.pago.reduce((s,p)=>s+p.importe,0))}<br><button type="button" class="editar anular" data-act="vAnular" data-v="${v.id}">Anular</button></td></tr>`).join('')}</table>
      ${ventas.length>venta.visibles?`<button class="btn ghost full" type="button" data-act="vMas">Ver más (${ventas.length-venta.visibles})</button>`:''}`:''}
    </section>
    ${botonSalir}
  </div>
  </div>`;
  pintarCarrito();
  pintarCategoria();
}
function pintarCategoria(){
  document.querySelectorAll('[data-act="vCategoria"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===venta.categoria));
  const caja=$('#vDeCategoria');
  if(caja) caja.innerHTML=venta.productos.filter(p=>p.categoria===venta.categoria).map(p=>resultado(p,'vAgregar')).join('');
}

function pintarCarrito(){
  $('#vCarrito').innerHTML=venta.items.length?venta.items.map(i=>{
    const p=porId(i.id);
    return `<div class="item"><div class="nom"><b>${esc(nombreDe(p))}</b><span class="hint">${pesos(p.precio)} / ${UNIDADES[p.unidad]}</span></div>
      <div class="inwrap"><input type="text" inputmode="decimal" data-cant="${p.id}" value="${esc(i.cantidad)}" aria-label="Cantidad de ${esc(nombreDe(p))}" autocomplete="off"><span class="suf">${sufijo(p.unidad)}</span></div>
      <span class="sub" data-sub="${p.id}"></span>
      <button type="button" class="quitar" data-act="vQuitar" data-v="${p.id}" aria-label="Quitar ${esc(nombreDe(p))}">×</button>
      ${p.unidad==='kg'?`<div class="pesos-rapidos">${[100,250,500,1000].map(g=>`<button type="button" class="chip" data-act="vGramos" data-v="${p.id}" data-g="${g}">${g<1000?g+' g':'1 kg'}</button>`).join('')}</div>`:''}</div>`;
  }).join(''):'<p class="hint">Tocá un producto para agregarlo.</p>';
  actualizarTotal();
}
// Total en centavos; null si alguna cantidad no es válida.
function actualizarTotal(){
  let total=0,valido=true;
  for(const i of venta.items){
    const p=porId(i.id), q=cantidadVenta(i.cantidad,p.unidad), sub=q===null?null:importeLinea(p.precio,q);
    $(`[data-sub="${i.id}"]`).textContent=sub===null?'—':pesos(sub);
    if(sub===null) valido=false; else total+=sub;
  }
  $('#vTotal').textContent=pesos(total);
  mostrarFalta(total);
  return valido?total:null;
}
function leerPartes(){
  const partes={};
  document.querySelectorAll('[data-parte]').forEach(x=>partes[x.dataset.parte]=x.value.trim()===''?0:aCentavos(parseNum(x.value)));
  return partes;
}
function mostrarFalta(total){
  if(!venta.dividido) return;
  const {falta}=armarPagos({total,dividido:true,partes:leerPartes()});
  $('#vFalta').textContent=falta>0?'Falta '+pesos(falta):falta<0?'Sobra '+pesos(-falta):'';
}
function sumarAlCarrito(p){
  const ya=venta.items.find(i=>i.id===p.id);
  if(!ya) venta.items.push({id:p.id,cantidad:p.unidad==='unidad'?'1':''});
  else if(p.unidad==='unidad') ya.cantidad=String((aCantidad(ya.cantidad,p.unidad)||0)+1);
}
function agregar(id){
  const p=porId(id);
  sumarAlCarrito(p);
  $('#vError').textContent=''; const ok=$('#fVenta .ok'); if(ok) ok.textContent='';
  pintarCarrito();
  if(p.unidad!=='unidad') $(`[data-cant="${id}"]`).focus();
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="vAgregar"],[data-act="vQuitar"],[data-act="vMedio"],[data-act="vDividir"],[data-act="vCategoria"],[data-act="vGramos"]'); if(!b) return;
  const a=b.dataset.act;
  if(a==='vAgregar'){
    agregar(b.dataset.v);
    if(b.closest('#vResultados')){$('#vBuscar').value='';$('#vResultados').innerHTML=''}
    return;
  }
  if(a==='vCategoria'){venta.categoria=venta.categoria===b.dataset.v?'':b.dataset.v;return pintarCategoria()}
  if(a==='vGramos'){
    venta.items.find(i=>i.id===b.dataset.v).cantidad=b.dataset.g;
    $(`[data-cant="${b.dataset.v}"]`).value=b.dataset.g;
    $('#vError').textContent=''; actualizarTotal(); return;
  }
  if(a==='vQuitar'){venta.items=venta.items.filter(i=>i.id!==b.dataset.v);return pintarCarrito()}
  if(a==='vMedio'){
    venta.medio=Number(b.dataset.v);
    document.querySelectorAll('[data-act="vMedio"]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  }else{
    venta.dividido=!venta.dividido;
    $('#vUno').hidden=venta.dividido; $('#vPartes').hidden=!venta.dividido;
    b.textContent=venta.dividido?'Pagó con un solo medio':'Pagó con más de un medio';
    actualizarTotal();
  }
  $('#vError').textContent='';
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset?.cant||el.dataset?.parte) $('#vError').textContent='';
  if(el.id==='vBuscar'){
    const r=el.value.trim()?filtrar(venta.productos,el.value).slice(0,6):[];
    $('#vResultados').innerHTML=r.map(p=>resultado(p,'vAgregar')).join('')||(el.value.trim()?'<p class="hint">No hay productos con ese nombre.</p>':'');
    return;
  }
  if(el.dataset?.cant){venta.items.find(i=>i.id===el.dataset.cant).cantidad=el.value;actualizarTotal()}
  else if(el.dataset?.parte) actualizarTotal();
});
// Enter en el buscador agrega el primer resultado y no envía la venta.
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter') return;
  if(e.target.id==='vBuscar'){e.preventDefault();$('#vResultados .res')?.click()}
  else if(e.target.dataset?.cant) e.preventDefault();
});
document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fVenta'&&f.id!=='fTurno') return;
  e.preventDefault();
  const error=$('#vError'), boton=f.querySelector('[type=submit]');
  error.textContent='';
  if(f.id==='fTurno'){
    const fondo=aCentavos(parseNum($('#vFondo').value));
    if(fondo===null){error.textContent='Ingresá un importe. Si la caja está vacía, poné 0.';return}
    boton.disabled=true;
    try{await nube.abrirTurno(fondo);await renderProtegida()}
    catch(err){
      if(err.code==='23505') return renderProtegida('Ya había un turno abierto desde otro dispositivo.');
      boton.disabled=false;error.textContent=textoError(err);
    }
    return;
  }
  if(!venta.items.length){error.textContent='Agregá al menos un producto.';return}
  const total=actualizarTotal();
  if(total===null){error.textContent='Revisá las cantidades: hay una vacía o no válida.';return}
  const r=armarPagos({total,medio:venta.medio,dividido:venta.dividido,partes:venta.dividido?leerPartes():{}});
  if(r.error){error.textContent=r.error;return}
  const items=venta.items.map(i=>({producto_id:i.id,cantidad:cantidadVenta(i.cantidad,porId(i.id).unidad)}));
  const firma=venta.turno+JSON.stringify([items,r.pagos]);
  if(venta.firma!==firma) Object.assign(venta,{firma,id:crypto.randomUUID()});
  boton.disabled=true;
  try{
    await nube.registrarVenta(venta.id,venta.turno,items,r.pagos);
  }catch(err){
    boton.disabled=false;
    error.textContent=err.code==='P0001'?err.message:'No se pudo confirmar la venta. Revisá internet y tocá Registrar otra vez: no se va a duplicar si no cambiás los datos.';
    return;
  }
  vaciarCarrito();
  await renderProtegida('','Venta registrada: '+pesos(total));
});
/* ---------- Anular una venta del turno: pide el motivo y devuelve el stock ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="vAnular"],[data-act="vNoAnular"]'); if(!b) return;
  $('#filaAnular')?.remove();
  if(b.dataset.act==='vNoAnular') return;
  b.closest('tr').insertAdjacentHTML('afterend',`<tr id="filaAnular"><td colspan="2"><form id="fAnular" data-id="${b.dataset.v}" novalidate>
    <label for="vMotivo">¿Por qué se anula?</label><input id="vMotivo" type="text" autocomplete="off" maxlength="200">
    <p class="bad" id="vErrorAnular" role="alert"></p>
    <button class="btn danger small" type="submit">Confirmar anulación</button>
    <button class="btn ghost small" type="button" data-act="vNoAnular">Cancelar</button></form></td></tr>`);
  $('#vMotivo').focus();
});
document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fAnular') return;
  e.preventDefault();
  const motivo=$('#vMotivo').value.trim(), error=$('#vErrorAnular'), boton=f.querySelector('[type=submit]');
  if(!motivo){error.textContent='Escribí el motivo.';return}
  boton.disabled=true; error.textContent='';
  try{await nube.anularVenta(f.dataset.id,motivo)}
  catch(err){
    // Si otro dispositivo (o un intento anterior) ya la anuló, se actualiza la lista.
    if(err.message==='La venta ya estaba anulada') return renderProtegida(err.message);
    boton.disabled=false; error.textContent=textoError(err); return;
  }
  await renderProtegida('','Venta anulada. El stock se devolvió.');
});
// Muestra las ventas anteriores del turno de a 8.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="vMas"]'); if(!b) return;
  venta.visibles+=8;
  const filas=document.querySelectorAll('.fila-venta');
  filas.forEach((f,n)=>f.hidden=n>=venta.visibles);
  if(filas.length>venta.visibles) b.textContent=`Ver más (${filas.length-venta.visibles})`; else b.remove();
});
