/* ---------- Stock ---------- */
const stock={productos:[],buscar:'',categoria:''};
const costoDe=p=>(Array.isArray(p.producto_costo)?p.producto_costo[0]:p.producto_costo)?.costo??null;
const bajo=p=>p.activo&&Number(p.stock)<=Number(p.stock_minimo);
const enPesos=c=>c==null?'':numStr(c/100);

// La marca aparece solo si la base ya tiene la columna (sql/06_marca.sql).
const hayMarca=lista=>!lista.length||'marca' in lista[0];
const UNIDAD_NOMBRE=[['unidad','Unidad'],['kg','Kilo'],['litro','Litro'],['metro','Metro'],['cm','Centímetro']];
const valoresDe=(lista,campo)=>[...new Set(lista.map(p=>p[campo]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
const hoyISO=()=>new Date().toLocaleDateString('en-CA');
const opciones=(id,lista)=>`<datalist id="${id}">${lista.map(v=>`<option value="${esc(v)}">`).join('')}</datalist>`;

PANTALLAS.stock={
  cargar:()=>nube.productos(),
  pintar(productos,aviso,ok){
    stock.productos=productos;
    const dueno=usuarioActual.rol==='dueno';
    const bajos=productos.filter(bajo).length;
    $('#app').innerHTML=`<div class="stock">
    <section class="card">
      <div class="cabecera"><div><h2>Stock</h2>
        <p class="hint">${productos.filter(x=>x.activo).length} productos · ${bajos} con stock bajo</p></div>
        ${dueno?'<div class="acciones"><button type="button" class="btn ghost" data-act="sMasivo">Actualizar precios</button><button type="button" class="btn ghost" data-act="sPedido">Pedido</button><button type="button" class="btn" data-act="sNuevo">+ Nuevo producto</button></div>':''}</div>
      <div class="filtros">
        <input id="sBuscar" type="text" autocomplete="off" aria-label="Buscar" placeholder="Buscar por nombre, marca o código" value="${esc(stock.buscar)}">
        <select id="sFiltro" aria-label="Categoría"><option value="">Todas las categorías</option>${categorias(productos).map(c=>`<option${c===stock.categoria?' selected':''}>${esc(c)}</option>`).join('')}</select>
      </div>
      <p class="bad" role="alert">${esc(aviso||'')}</p><p class="ok" role="status">${esc(ok||'')}</p>
      <div class="scroll" id="sLista"></div>
      ${botonSalir}
    </section>
    <dialog id="sDialogo" aria-labelledby="sTitulo"></dialog>
    </div>`;
    pintarListaStock();
  }
};
function pintarListaStock(){
  const dueno=usuarioActual.rol==='dueno';
  const lista=filtrar(stock.productos,stock.buscar).filter(p=>!stock.categoria||p.categoria===stock.categoria);
  const accion=(act,p,texto)=>`<button type="button" class="chip" data-act="${act}" data-v="${p.id}" aria-label="${texto}: ${esc(nombreDe(p))}">${texto}</button>`;
  $('#sLista').innerHTML=lista.length?`<table class="productos"><tr><th>Producto</th>${hayMarca(stock.productos)?'<th class="ancho">Marca</th>':''}<th class="ancho">Categoría</th><th class="n">Precio</th><th class="n">Stock</th>${dueno?'<th class="ancho"></th>':''}</tr>
    ${lista.map(p=>{
      const botones=dueno?`<div class="acciones">${accion('sPrecio',p,'Precio')}${accion('sMover',p,'Cargar')}${accion('sEditar',p,'Editar')}</div>`:'';
      return `<tr${p.activo?'':' class="baja"'}><td><b>${esc(p.nombre)}</b>${p.activo?'':' <span class="hint">(dado de baja)</span>'}
        <div class="angosto"><span class="hint">${esc([p.marca,p.categoria].filter(Boolean).join(' · '))}</span></div></td>
        ${hayMarca(stock.productos)?`<td class="ancho">${esc(p.marca??'—')}</td>`:''}<td class="ancho">${esc(p.categoria??'')}</td>
        <td class="n">${pesos(p.precio)}</td><td class="n"><span class="${bajo(p)?'alerta':''}">${cant(p.stock,p.unidad)}</span></td>
        ${dueno?`<td class="celda-acciones">${botones}</td>`:''}</tr>`}).join('')}</table>`
    :`<p class="hint">${stock.productos.length?'No hay productos que coincidan.':'Todavía no cargaste productos.'}</p>`;
}

/* Precios en bloque: filtra, muestra cómo queda y recién ahí aplica. */
const selector=(id,titulo,lista)=>`<div><label for="${id}">${titulo}</label><select id="${id}"><option value="">Todos</option>${lista.map(v=>`<option>${esc(v)}</option>`).join('')}</select></div>`;
function abrirMasivo(d){
  d.innerHTML=`<form id="fMasivo" novalidate><h2 id="sTitulo">Actualizar precios</h2>
    <div class="campos">${selector('mCategoria','Categoría',categorias(stock.productos))}${selector('mMarca','Marca',valoresDe(stock.productos,'marca'))}${selector('mProveedor','Proveedor',valoresDe(stock.productos,'proveedor'))}
    ${campo('mPorcentaje','Porcentaje (negativo para bajar)')}
    <div><label for="mRedondeo">Redondear hacia arriba a</label><select id="mRedondeo"><option value="100">$ 1</option><option value="1000">$ 10</option><option value="5000" selected>$ 50</option><option value="10000">$ 100</option></select></div></div>
    <div id="mVista"></div>${pie('Ver cómo queda')}</form>`;
  d.showModal(); $('#mPorcentaje').focus();
}
function leerMasivo(){
  return {p_categoria:$('#mCategoria').value,p_marca:$('#mMarca').value,p_proveedor:$('#mProveedor').value,
    p_porcentaje:Number($('#mPorcentaje').value.trim().replace(',','.')||NaN),p_redondeo:Number($('#mRedondeo').value)};
}
const afectados=f=>stock.productos.filter(p=>p.activo&&(!f.p_categoria||p.categoria===f.p_categoria)&&(!f.p_marca||p.marca===f.p_marca)&&(!f.p_proveedor||p.proveedor===f.p_proveedor));
function cambioMasivo(){
  const f=$('#fMasivo'); if(!f) return;
  delete f.dataset.revisado; $('#mVista').innerHTML=''; $('#sError').textContent='';
  f.querySelector('[type=submit]').textContent='Ver cómo queda';
}
/* Pedido: lo que está en stock bajo, por proveedor, para mandar por WhatsApp. */
function abrirPedido(d){
  const grupos=reposicion(stock.productos);
  d.innerHTML=`<h2 id="sTitulo">Pedido a proveedores</h2>${grupos.length?grupos.map(([nombre,lista])=>`<h3>${esc(nombre)}</h3>
    <table>${lista.map(p=>`<tr><td>${esc(nombreDe(p))}</td><td class="n">${cant(p.stock,p.unidad)}</td></tr>`).join('')}</table>
    <a class="btn ghost small" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(textoPedido(lista))}">Mandar por WhatsApp</a>`).join(''):'<p class="hint">No hay productos con stock bajo.</p>'}
    <div class="botones"><button type="button" class="btn" data-act="sCerrar">Cerrar</button></div>`;
  d.showModal();
}
document.addEventListener('input',e=>{if(e.target.closest?.('#fMasivo')) cambioMasivo()});
document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fMasivo') return;
  e.preventDefault();
  const d=leerMasivo(), lista=afectados(d), error=$('#sError'), boton=f.querySelector('[type=submit]');
  if(!(d.p_porcentaje>-100&&d.p_porcentaje<=1000&&d.p_porcentaje!==0)){error.textContent='Ingresá un porcentaje, por ejemplo 10 o -5.';return}
  if(!lista.length){error.textContent='No hay productos con ese filtro.';return}
  if(!f.dataset.revisado){
    f.dataset.revisado='1';
    $('#mVista').innerHTML=`<p><b>${lista.length}</b> ${lista.length===1?'producto':'productos'}</p><div class="vista"><table><tr><th>Producto</th><th class="n">Ahora</th><th class="n">Queda</th></tr>
      ${lista.map(p=>`<tr><td>${esc(nombreDe(p))}</td><td class="n">${pesos(p.precio)}</td><td class="n"><b>${pesos(precioNuevo(p.precio,d.p_porcentaje,d.p_redondeo))}</b></td></tr>`).join('')}</table></div>`;
    boton.textContent='Aplicar a '+lista.length;
    return;
  }
  boton.disabled=true;
  let n;
  try{n=await nube.actualizarPrecios(d)}
  // No se reintenta solo: aplicarlo dos veces sube dos veces.
  catch(err){return actualizarLista('No se pudo confirmar. Revisá los precios antes de volver a aplicar.')}
  await actualizarLista('',`Precios actualizados: ${n}.`);
});

/* Paneles: alta y edición, precio y carga de mercadería. */
const campo=(id,titulo,valor='',extra='inputmode="decimal"')=>`<div><label for="${id}">${titulo}</label><input id="${id}" type="text" autocomplete="off" value="${esc(valor)}" ${extra}></div>`;
const pie=texto=>`<p class="bad" id="sError" role="alert"></p>
  <div class="botones"><button type="button" class="btn ghost" data-act="sCerrar">Cancelar</button><button class="btn" type="submit">${texto}</button></div>`;

function abrirDialogo(tipo,id){
  const d=$('#sDialogo'); if(!d||usuarioActual.rol!=='dueno') return;
  const p=stock.productos.find(x=>x.id===id)||null;
  if(tipo==='masivo') return abrirMasivo(d);
  if(tipo==='pedido') return abrirPedido(d);
  if(tipo!=='producto'&&!p) return;
  if(tipo==='precio') d.innerHTML=`<form id="fPrecio" data-id="${p.id}" novalidate><h2 id="sTitulo">Actualizar precio</h2>
    <p class="hint">${esc(nombreDe(p))}. Precio actual: ${pesos(p.precio)} / ${UNIDADES[p.unidad]}</p>
    <div class="campos">${campo('sPrecio','Precio nuevo ($)',enPesos(p.precio))}${campo('sCosto','Costo ($, opcional)',enPesos(costoDe(p)))}</div>
    ${pie('Guardar precio')}</form>`;
  else if(tipo==='mover') d.innerHTML=`<form id="fMover" data-id="${p.id}" novalidate><h2 id="sTitulo">Cargar mercadería</h2>
    <p class="hint">${esc(nombreDe(p))}. Hay ${cant(p.stock,p.unidad)}.</p>
    <div class="campos">${campo('sCantidad',p.unidad==='kg'?'Cantidad (en kilos)':'Cantidad')}
    <div><label for="sMotivo">Motivo</label><select id="sMotivo"><option value="compra">Compra (suma)</option><option value="ajuste">Ajuste (negativo para restar)</option></select></div></div>
    ${pie('Actualizar stock')}</form>`;
  else d.innerHTML=`<form id="fProducto" data-id="${p?.id??''}" novalidate><h2 id="sTitulo">${p?'Editar producto':'Nuevo producto'}</h2>
    <div class="campos">
      ${campo('sNombre','Nombre',p?.nombre??'','')}
      ${hayMarca(stock.productos)?campo('sMarca','Marca (opcional)',p?.marca??'','list="sMarcas"'):''}
      ${campo('sCategoria','Categoría',p?.categoria??'','list="sCategorias" placeholder="Varios"')}
      <div><label for="sUnidad">Se vende por</label><select id="sUnidad">${UNIDAD_NOMBRE.map(([v,n])=>`<option value="${v}"${p?.unidad===v?' selected':''}>${n}</option>`).join('')}</select></div>
      ${campo('sPrecio','Precio de venta ($)',enPesos(p?.precio))}
      ${campo('sCosto','Costo ($, opcional)',p?enPesos(costoDe(p)):'')}
      ${p?'':campo('sInicial','Cantidad que tenés ahora')}
      ${campo('sMinimo','Avisar cuando queden',p?numStr(Number(p.stock_minimo)):'0')}
      ${campo('sProveedor','Proveedor (opcional)',p?.proveedor??'','list="sProveedores"')}
      <div><label for="sVence">Vence el (opcional)</label><input id="sVence" type="date" value="${esc(p?.vence??'')}"></div>
      <div><label for="sCodigo">Código de barras (opcional)</label><div class="buscar-fila"><input id="sCodigo" type="text" autocomplete="off" inputmode="numeric" value="${esc(p?.codigo??'')}">${botonEscanear('sCodigo')}</div></div>
    </div>
    ${opciones('sMarcas',valoresDe(stock.productos,'marca'))}${opciones('sProveedores',valoresDe(stock.productos,'proveedor'))}${opciones('sCategorias',categorias(stock.productos))}
    ${p?`<label class="chk"><input type="checkbox" id="sActivo"${p.activo?' checked':''}> A la venta</label>`:''}
    ${pie(p?'Guardar cambios':'Agregar producto')}</form>`;
  d.showModal();
  const primero=d.querySelector('input'); primero.focus(); if(tipo==='precio') primero.select();
}
// Cierra el panel y actualiza la lista sin perder la posición ni los filtros.
async function actualizarLista(aviso,ok){
  let productos;
  try{productos=await nube.productos()}catch(e){return renderProtegida(aviso,ok)}
  if(ui.tab!=='stock') return;
  const y=window.scrollY;
  PANTALLAS.stock.pintar(productos,aviso,ok);
  window.scrollTo(0,y);
}

document.addEventListener('input',e=>{if(e.target.id==='sBuscar'){stock.buscar=e.target.value;pintarListaStock()}});
document.addEventListener('change',e=>{if(e.target.id==='sFiltro'){stock.categoria=e.target.value;pintarListaStock()}});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="sNuevo"],[data-act="sEditar"],[data-act="sPrecio"],[data-act="sMover"],[data-act="sCerrar"],[data-act="sMasivo"],[data-act="sPedido"]'); if(!b) return;
  const tipo={sNuevo:'producto',sEditar:'producto',sPrecio:'precio',sMover:'mover',sMasivo:'masivo',sPedido:'pedido'}[b.dataset.act];
  if(tipo) abrirDialogo(tipo,b.dataset.v); else $('#sDialogo').close();
});
document.addEventListener('submit',async e=>{
  const f=e.target; if(!['fProducto','fMover','fPrecio'].includes(f.id)) return;
  e.preventDefault();
  const boton=f.querySelector('[type=submit]'), error=$('#sError'), texto=id=>$(id).value.trim();
  const p=stock.productos.find(x=>x.id===f.dataset.id)||null;
  const falla=m=>{boton.disabled=false;error.textContent=m};
  if(f.id==='fMover'){
    const motivo=$('#sMotivo').value, q=aCantidad($('#sCantidad').value,p.unidad,motivo==='ajuste');
    if(q===null) return falla('Ingresá una cantidad válida.');
    boton.disabled=true; error.textContent='';
    try{await nube.moverStock(p.id,q,motivo)}catch(err){return falla(textoError(err))}
    return actualizarLista('','Stock actualizado: '+nombreDe(p));
  }
  const precio=aCentavos(parseNum(texto('#sPrecio')));
  const costo=texto('#sCosto')===''?null:aCentavos(parseNum(texto('#sCosto')));
  if(!precio) return falla('Ingresá el precio de venta.');
  if(costo===null&&texto('#sCosto')!=='') return falla('El costo no es válido.');
  if(f.id==='fPrecio'){
    boton.disabled=true; error.textContent='';
    try{
      await nube.guardarProducto({p_id:p.id,p_nombre:p.nombre,p_unidad:p.unidad,p_precio:precio,p_costo:costo,
        p_minimo:Number(p.stock_minimo),p_codigo:p.codigo??'',p_activo:p.activo});
    }catch(err){return falla(textoError(err))}
    return actualizarLista('','Precio actualizado: '+nombreDe(p)+' a '+pesos(precio));
  }
  const unidad=$('#sUnidad').value;
  const cero=t=>t===''||t==='0'?0:aCantidad(t,unidad);
  const minimo=cero(texto('#sMinimo')), inicial=p?0:cero(texto('#sInicial'));
  if(!texto('#sNombre')) return falla('Falta el nombre.');
  if(minimo===null||inicial===null) return falla('Revisá las cantidades.');
  boton.disabled=true; error.textContent='';
  let id;
  try{
    id=await nube.guardarProducto({p_id:p?.id??null,p_nombre:texto('#sNombre'),p_unidad:unidad,p_precio:precio,p_costo:costo,
      p_minimo:minimo,p_codigo:texto('#sCodigo'),p_activo:p?$('#sActivo').checked:true,
      p_categoria:texto('#sCategoria'),p_proveedor:texto('#sProveedor'),p_vence:$('#sVence').value,...($('#sMarca')?{p_marca:texto('#sMarca')}:{})});
  }catch(err){return falla(textoError(err))}
  try{if(inicial) await nube.moverStock(id,inicial,'compra')}
  catch(err){return actualizarLista('El producto se creó, pero no se cargó la cantidad. Usá el botón "Cargar".')}
  await actualizarLista('',p?'Cambios guardados.':'Producto agregado.');
});
