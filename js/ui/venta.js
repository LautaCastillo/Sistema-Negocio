/* ---------- Ventas: abrir turno y vender por producto ---------- */
// id: se conserva mientras se reintente la misma venta, así el servidor no la duplica.
const venta={visibles:8,categoria:'',buscar:'',turno:null,productos:[],top:[],medios:[],clientes:[],cliente:'',items:[],medio:null,dividido:false,id:null,firma:'',sinRed:false};
const UNIDADES={unidad:'u.',kg:'kg',litro:'l',metro:'m',cm:'cm'};
const pesos=c=>money(c/100,2);
// Menos de un kilo se muestra en gramos.
const cant=(n,u)=>u==='kg'&&Math.abs(n)<1&&Number(n)!==0?Math.round(n*1000)+' g':numStr(+Number(n).toFixed(3))+' '+UNIDADES[u];
const sufijo=u=>u==='kg'?'g':UNIDADES[u];
const categorias=lista=>[...new Set(lista.map(p=>p.categoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
// Color fijo por categoría, para reconocerla de un vistazo.
const colorDe=c=>`hsl(${[...String(c??'')].reduce((h,x)=>(h*31+x.charCodeAt(0))%360,7)} 60% 42%)`;
const porUnidad=p=>p.unidad==='unidad'?'':' / '+UNIDADES[p.unidad];
const resultado=(p,accion)=>`<button type="button" class="res" data-act="${accion}" data-v="${p.id}"><span>${esc(nombreDe(p))}<small>Quedan ${cant(p.stock,p.unidad)}</small></span><b>${pesos(p.precio)}${porUnidad(p)}</b></button>`;
const tarjetaProducto=p=>`<button type="button" class="prod" style="--c:${colorDe(p.categoria)}" data-act="vAgregar" data-v="${p.id}">
  <span>${esc(nombreDe(p))}</span><b>${pesos(p.precio)}${porUnidad(p)}</b><small${Number(p.stock)<=Number(p.stock_minimo)?' class="alerta"':''}>${Number(p.stock)<=0?'Sin stock':'Quedan '+cant(p.stock,p.unidad)}</small></button>`;
const porId=id=>venta.productos.find(p=>p.id===id);
const fiado=()=>venta.medios.find(m=>m.es_fiado);
const hoyLocal=f=>new Date(f).toDateString()===new Date().toDateString();
function vaciarCarrito(){Object.assign(venta,{items:[],medio:null,dividido:false,firma:'',cliente:''})}

PANTALLAS.ventas={
  async cargar(){
    const turno=await nube.turnoAbierto();
    let d={turno};
    if(turno){
      const [medios,ventas,productos,top,salidas,cobros,clientes]=await Promise.all([nube.mediosPago(),nube.ventasTurno(turno.id),nube.productos(),nube.masVendidos(),nube.salidasTurno(turno.id),nube.cobrosTurno(turno.id),nube.clientes()]);
      d={turno,medios,ventas,salidas,cobros,clientes,productos:productos.filter(p=>p.activo),top};
    }
    guardarCopia('venta',d);
    return d;
  },
  sinRed(){const d=leerCopia('venta'); return d?.turno?{...d,offline:true}:null},
  pintar(d,aviso,ok){
    if(!d.turno){
      $('#app').innerHTML=`<form class="card angosta" id="fTurno" novalidate><h2>Abrir turno</h2>
        <p class="hint">${esc(usuarioActual.nombre)}, contá el efectivo que hay en la caja antes de empezar. Si te olvidás de cerrar el turno, se cierra solo a las 00:00, sin arqueo.</p>
        <label for="vFondo">Fondo inicial ($)</label><input id="vFondo" type="text" inputmode="decimal" autocomplete="off">
        ${mensajes(aviso,ok)}<button class="btn full" type="submit">Abrir turno</button></form><div class="angosta">${botonSalir}</div>`;
      return;
    }
    pintarCaja(d,aviso,ok);
  }
};

function pintarCaja({turno,medios,ventas,salidas,cobros=[],clientes=[],productos,top,offline},aviso,ok){
  Object.assign(caja,{turno,medios,ventas,salidas,cobros});
  Object.assign(venta,{turno:turno.id,productos,top,medios,clientes,medio:null,dividido:false,sinRed:!!offline,abiertoEn:turno.abierto_en});
  venta.items=venta.items.filter(i=>porId(i.id));
  const {porMedio,total}=totalesPorMedio(ventas);
  const hora=f=>new Date(f).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false});
  const cats=categorias(productos);
  if(!cats.includes(venta.categoria)) venta.categoria='';
  const chip=(valor,texto)=>`<button type="button" class="chip cat" style="--c:${valor?colorDe(valor):'var(--accent)'}" data-act="vCategoria" data-v="${esc(valor)}" aria-pressed="${valor===venta.categoria}">${esc(texto)}</button>`;
  $('#app').innerHTML=`${offline?'<div class="note">Sin conexión: podés seguir vendiendo. Las ventas se guardan en este dispositivo y se suben solas cuando vuelva internet.</div>':''}
  <div id="vCola"></div>
  <div class="caja">
    <section class="card catalogo"><h2>Productos</h2>
      ${productos.length?`<div class="buscar-fila"><input id="vBuscar" type="text" autocomplete="off" enterkeyhint="done" aria-label="Buscar producto" placeholder="Buscar por nombre, marca o código" value="${esc(venta.buscar)}">${botonEscanear('vBuscar')}</div>
      <div class="fila-cats">${chip('','Más vendidos')}${cats.map(c=>chip(c,c)).join('')}</div>
      <div id="vProductos" class="productos-grid"></div>`
      :`<p>Todavía no hay productos cargados.</p><button class="btn" type="button" data-act="tab" data-v="stock">Ir a Stock</button>`}
    </section>
  <form class="card carrito" id="fVenta" novalidate><h2>Venta actual</h2>
    <div id="vCarrito"></div>
    <div class="fila-total"><span>Total</span><span class="total" id="vTotal"></span></div>
    <div id="vUno"><div class="lbl">¿Cómo paga?</div>
      <div class="medios" role="group" aria-label="Medio de pago">${medios.map(m=>`<button type="button" class="opt" data-act="vMedio" data-v="${m.id}" aria-pressed="false">${esc(m.nombre)}</button>`).join('')}</div></div>
    <div id="vPartes" hidden>${medios.map(m=>`<label for="vP${m.id}">${esc(m.nombre)} ($)</label><input id="vP${m.id}" data-parte="${m.id}" type="text" inputmode="decimal" autocomplete="off">`).join('')}
      <p class="hint" id="vFalta" aria-live="polite"></p></div>
    <div id="vFiado" hidden></div>
    ${mensajes(aviso,ok)}
    <div class="ventas-acciones"><button class="btn full" type="submit">Registrar venta</button>
      <button class="btn ghost full" type="button" data-act="vDividir">Pagó con más de un medio</button></div>
  </form>
  <div class="historial">
    <section class="card"><h2>Ventas del turno</h2>
      <div class="total">${pesos(total)}</div>
      <p class="hint">${ventas.length} ${ventas.length===1?'venta':'ventas'} · abrió ${esc(turno.abierto_por)} el ${esc(new Date(turno.abierto_en).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short',hour12:false}))} con ${pesos(turno.fondo_inicial)}</p>
      ${ventas.length?`<table>${medios.filter(m=>porMedio[m.id]).map(m=>`<tr><td>${esc(m.nombre)}</td><td class="n">${pesos(porMedio[m.id])}</td></tr>`).join('')}</table>
      <h3>Últimas</h3><table>${ventas.map((v,n)=>`<tr class="fila-venta"${n<venta.visibles?'':' hidden'}><td>${hora(v.creada_en)}${v.pendiente?' <span class="alerta">Sin subir</span>':''}<br><span class="hint">${v.venta_item.map(i=>esc(nombreDe(i.producto))+' × '+cant(i.cantidad,i.producto.unidad)).join(', ')}</span></td><td class="n">${pesos(v.pago.reduce((s,p)=>s+p.importe,0))}<br>${v.pendiente?'':`<button type="button" class="editar anular" data-act="vAnular" data-v="${v.id}">Anular</button>`}</td></tr>`).join('')}</table>
      ${ventas.length>venta.visibles?`<button class="btn ghost full" type="button" data-act="vMas">Ver más (${ventas.length-venta.visibles})</button>`:''}`:''}
    </section>
    ${tarjetaCaja()}
    ${botonSalir}
  </div>
  </div>
  <button type="button" class="barra-total" id="vBarra" data-act="vCobrar" hidden></button>`;
  pintarProductos();
  pintarCarrito();
  pintarCola();
}
// Una sola lista: lo que se busca, la categoría elegida o los más vendidos.
function pintarProductos(){
  const caja=$('#vProductos'); if(!caja) return;
  let lista;
  if(venta.buscar.trim()) lista=filtrar(venta.productos,venta.buscar);
  else if(venta.categoria) lista=venta.productos.filter(p=>p.categoria===venta.categoria);
  else{lista=venta.top.map(porId).filter(Boolean); if(!lista.length) lista=venta.productos.slice(0,8)}
  caja.innerHTML=lista.map(tarjetaProducto).join('')||'<p class="hint">No hay productos con ese nombre.</p>';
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
  const barra=$('#vBarra'), n=venta.items.length;
  barra.hidden=!n;
  barra.innerHTML=`<span>${n} ${n===1?'producto':'productos'}</span><b>${pesos(total)}</b><span>Cobrar</span>`;
  mostrarFalta(total);
  return valido?total:null;
}
function leerPartes(){
  const partes={};
  document.querySelectorAll('[data-parte]').forEach(x=>partes[x.dataset.parte]=x.value.trim()===''?0:aCentavos(parseNum(x.value)));
  return partes;
}
const usaFiado=()=>{const f=fiado(); return !!f&&(venta.dividido?leerPartes()[f.id]>0:venta.medio===f.id)};
function pintarFiado(){
  const caja=$('#vFiado'), ver=usaFiado();
  if(ver&&caja.hidden) caja.innerHTML=`<label for="vCliente">¿A quién se le fía?</label><select id="vCliente"><option value="">Elegí un cliente</option>${venta.clientes.map(c=>`<option value="${c.id}"${c.id===venta.cliente?' selected':''}>${esc(c.nombre)}${c.saldo>0?' (debe '+pesos(c.saldo)+')':''}</option>`).join('')}</select>
    <div class="buscar-fila"><input id="vClienteNuevo" type="text" autocomplete="off" aria-label="Cliente nuevo" placeholder="O escribí un cliente nuevo"><button type="button" class="btn ghost small" data-act="vCrearCliente">Agregar</button></div>`;
  caja.hidden=!ver;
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

/* Ventas guardadas sin conexión. */
let subiendo=false;
function pintarCola(){
  const caja=$('#vCola'); if(!caja) return;
  const cola=leerCola(), malas=cola.filter(v=>v.error);
  caja.innerHTML=cola.length?`<div class="note">${cola.length} ${cola.length===1?'venta sin subir':'ventas sin subir'}.
    ${malas.map(v=>`<p>${esc(v.detalle)} (${pesos(v.total)}): ${esc(v.error)} <button type="button" class="editar anular" data-act="vDescartar" data-v="${v.id}">Descartar</button></p>`).join('')}
    <button type="button" class="btn ghost small" data-act="vSubir">Subir ahora</button></div>`:'';
}
async function subirPendientes(){
  if(subiendo||!leerCola().length) return;
  subiendo=true;
  const antes=leerCola();
  const r=await sincronizar(antes,v=>nube.registrarVenta(v));
  // Lo que se haya encolado mientras se subía se conserva.
  const nuevas=leerCola().filter(v=>!antes.some(a=>a.id===v.id));
  guardarCola([...r.cola,...nuevas]);
  subiendo=false;
  if(r.subidas&&ui.tab==='ventas'&&!$('dialog[open]')) return renderProtegida('',r.subidas===1?'Se subió 1 venta guardada.':`Se subieron ${r.subidas} ventas guardadas.`);
  pintarCola();
}
window.addEventListener('online',subirPendientes);
setInterval(subirPendientes,60000);
function encolar(v){
  if(!hoyLocal(venta.abiertoEn)) return false;
  guardarCola([...leerCola(),v]);
  // La copia local refleja la venta para que los totales y el stock sigan siendo útiles.
  const d=leerCopia('venta');
  if(d?.turno){
    for(const i of v.items){const p=d.productos.find(x=>x.id===i.producto_id); if(p) p.stock=Number(p.stock)-i.cantidad}
    d.ventas.unshift({id:v.id,creada_en:v.creada_en,pago:v.pagos,pendiente:true,venta_item:v.items.map(i=>({cantidad:i.cantidad,producto:porId(i.producto_id)}))});
    guardarCopia('venta',d);
    pintarCaja({...d,offline:true},'','Venta guardada sin conexión: '+pesos(v.total));
  }
  return true;
}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="vAgregar"],[data-act="vQuitar"],[data-act="vMedio"],[data-act="vDividir"],[data-act="vCategoria"],[data-act="vGramos"],[data-act="vCobrar"],[data-act="vSubir"],[data-act="vDescartar"],[data-act="vCrearCliente"]'); if(!b) return;
  const a=b.dataset.act;
  if(a==='vAgregar'){
    const buscando=!!venta.buscar;
    agregar(b.dataset.v);
    if(buscando){venta.buscar='';$('#vBuscar').value='';pintarProductos()}
    return;
  }
  if(a==='vCobrar') return $('#fVenta').scrollIntoView({behavior:'smooth'});
  if(a==='vSubir'){b.disabled=true;guardarCola(leerCola().map(({error,...v})=>v));await subirPendientes();return pintarCola()}
  if(a==='vDescartar') return twoTap(b,'Tocá otra vez: la venta se pierde',()=>{guardarCola(leerCola().filter(v=>v.id!==b.dataset.v));pintarCola()});
  if(a==='vCrearCliente'){
    const nombre=$('#vClienteNuevo').value.trim();
    if(!nombre){$('#vError').textContent='Escribí el nombre del cliente.';return}
    try{
      venta.cliente=await nube.guardarCliente(nombre,'');
      venta.clientes=await nube.clientes();
    }catch(err){$('#vError').textContent=textoError(err);return}
    $('#vFiado').hidden=true; pintarFiado(); $('#vError').textContent=''; return;
  }
  if(a==='vCategoria'){
    venta.categoria=b.dataset.v; venta.buscar=''; $('#vBuscar').value='';
    document.querySelectorAll('[data-act="vCategoria"]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    return pintarProductos();
  }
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
  pintarFiado();
  $('#vError').textContent='';
});
document.addEventListener('change',e=>{if(e.target.id==='vCliente') venta.cliente=e.target.value});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset?.cant||el.dataset?.parte) $('#vError').textContent='';
  if(el.id==='vBuscar'){venta.buscar=el.value;return pintarProductos()}
  if(el.dataset?.cant){venta.items.find(i=>i.id===el.dataset.cant).cantidad=el.value;actualizarTotal()}
  else if(el.dataset?.parte){actualizarTotal();pintarFiado()}
});
// Enter en el buscador (o el lector de código de barras) agrega el primer resultado y no envía la venta.
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter') return;
  if(e.target.id==='vBuscar'){e.preventDefault();if(venta.buscar.trim()) $('#vProductos .prod')?.click()}
  else if(e.target.dataset?.cant||e.target.id==='vClienteNuevo') e.preventDefault();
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
  const cliente=usaFiado()?venta.cliente:null;
  if(usaFiado()&&!cliente){error.textContent='Elegí a quién se le fía.';return}
  const items=venta.items.map(i=>({producto_id:i.id,cantidad:cantidadVenta(i.cantidad,porId(i.id).unidad)}));
  const firma=venta.turno+JSON.stringify([items,r.pagos,cliente]);
  if(venta.firma!==firma) Object.assign(venta,{firma,id:crypto.randomUUID()});
  const datos={id:venta.id,turno:venta.turno,items,pagos:r.pagos,cliente,creada_en:new Date().toISOString()};
  boton.disabled=true;
  try{
    await nube.registrarVenta(datos);
  }catch(err){
    if(err.message==='El turno no está abierto') return renderProtegida('El turno se cerró y la venta no se registró. Abrí uno nuevo y tocá Registrar otra vez.');
    // Sin código de error: no llegó respuesta. Se guarda con el mismo id, así no se duplica.
    if(!err.code){
      const detalle=venta.items.map(i=>nombreDe(porId(i.id))).join(', ');
      const pendiente={...datos,diferida:true,total,detalle};
      vaciarCarrito();
      if(encolar(pendiente)) return;
    }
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
