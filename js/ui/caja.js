/* ---------- Caja: salidas (solo dueño) y cierre de turno con arqueo ---------- */
const caja={turno:null,medios:[],ventas:[],salidas:[],cobros:[]};
const efectivoEsperado=()=>{
  const e=esperadoPorMedio({fondo:caja.turno.fondo_inicial,ventas:caja.ventas,salidas:caja.salidas,cobros:caja.cobros,medios:caja.medios});
  return caja.medios.filter(m=>m.es_efectivo).reduce((s,m)=>s+e[m.id],0);
};
const horaDe=f=>new Date(f).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit',hour12:false});
const conSigno=c=>c===0?'Justo':(c>0?'Sobran ':'Faltan ')+pesos(Math.abs(c));

function tarjetaCaja(){
  const dueno=usuarioActual.rol==='dueno';
  return `<section class="card"><h2>Caja</h2>
    <p class="hint">Efectivo que tiene que haber: <b>${pesos(efectivoEsperado())}</b></p>
    ${caja.salidas.length?`<h3>Salidas del turno</h3><table>${caja.salidas.map(s=>`<tr><td>${horaDe(s.fecha)}<br><span class="hint">${esc(s.motivo)}</span></td><td class="n">${pesos(s.importe)}</td></tr>`).join('')}</table>`:''}
    <div class="botones">${dueno?'<button type="button" class="btn ghost" data-act="cSalida">Registrar salida</button>':''}
      <button type="button" class="btn ghost" data-act="cCierre">Cerrar turno</button></div>
  </section><dialog id="cDialogo" aria-labelledby="cTitulo"></dialog>`;
}

const pieCaja=texto=>`<p class="bad" id="cError" role="alert"></p>
  <div class="botones"><button type="button" class="btn ghost" data-act="cCerrar">Cancelar</button><button class="btn" type="submit">${texto}</button></div>`;
const importe=(id,titulo,extra='')=>`<div><label for="${id}">${titulo}</label><input id="${id}" type="text" inputmode="decimal" autocomplete="off" ${extra}></div>`;

function abrirSalida(){
  const d=$('#cDialogo');
  d.innerHTML=`<form id="fSalida" novalidate><h2 id="cTitulo">Registrar salida de caja</h2>
    <p class="hint">Efectivo en caja: ${pesos(efectivoEsperado())}. Una salida no se puede borrar ni editar.</p>
    <div class="campos">${importe('cImporte','Importe ($)')}
    <div><label for="cMotivo">Motivo</label><input id="cMotivo" type="text" autocomplete="off" maxlength="200" placeholder="Pago a proveedor, retiro..."></div></div>
    ${pieCaja('Registrar salida')}</form>`;
  d.showModal(); $('#cImporte').focus();
}
function abrirCierre(){
  const d=$('#cDialogo');
  if(leerCola().length){
    d.innerHTML=`<h2 id="cTitulo">Cerrar turno</h2><p>Hay ventas sin subir en este dispositivo. Subilas (o descartá las rechazadas) antes de cerrar, así el arqueo da bien.</p><div class="botones"><button type="button" class="btn" data-act="cCerrar">Entendido</button></div>`;
    d.showModal(); return;
  }
  d.innerHTML=`<form id="fCierre" novalidate><h2 id="cTitulo">Cerrar turno</h2>
    <p class="hint">Anotá lo que contaste. En efectivo va toda la plata de la caja, con el fondo incluido. En los otros medios, lo que figure en el posnet o la app del banco (0 si no hubo).</p>
    <div class="campos">${caja.medios.filter(m=>!m.es_fiado).map(m=>importe('cM'+m.id,esc(m.nombre)+' ($)',`data-contado="${m.id}"`)).join('')}</div>
    <div id="cResumen"></div>
    ${pieCaja('Revisar')}</form>`;
  d.showModal(); d.querySelector('input').focus();
}
function leerContado(){
  const c={};
  document.querySelectorAll('[data-contado]').forEach(x=>c[x.dataset.contado]=aCentavos(parseNum(x.value)));
  return c;
}
// Si se cambia un importe después de revisar, hay que volver a revisar.
function pedirRevision(){
  const f=$('#fCierre'); if(!f) return;
  delete f.dataset.revisado; $('#cResumen').innerHTML=''; $('#cError').textContent='';
  f.querySelector('[type=submit]').textContent='Revisar';
}

document.addEventListener('input',e=>{if(e.target.dataset?.contado) pedirRevision()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="cSalida"],[data-act="cCierre"],[data-act="cCerrar"]'); if(!b) return;
  if(b.dataset.act==='cSalida') abrirSalida();
  else if(b.dataset.act==='cCierre') abrirCierre();
  else $('#cDialogo').close();
});
document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fSalida'&&f.id!=='fCierre') return;
  e.preventDefault();
  const boton=f.querySelector('[type=submit]'), error=$('#cError');
  error.textContent='';
  if(f.id==='fSalida'){
    const plata=aCentavos(parseNum($('#cImporte').value)), motivo=$('#cMotivo').value.trim();
    if(!plata){error.textContent='Ingresá un importe.';return}
    if(!motivo){error.textContent='Escribí el motivo.';return}
    if(plata>efectivoEsperado()){error.textContent='Es más que el efectivo en caja. Revisá el importe.';return}
    boton.disabled=true;
    try{await nube.registrarSalida(caja.turno.id,plata,motivo)}
    // No se reintenta solo: si la respuesta se perdió, la salida puede haber quedado guardada.
    catch(err){return renderProtegida('No se pudo confirmar la salida. Fijate en "Salidas del turno" antes de cargarla otra vez.')}
    return renderProtegida('','Salida registrada: '+pesos(plata));
  }
  const contado=leerContado(), esperado=esperadoPorMedio({fondo:caja.turno.fondo_inicial,ventas:caja.ventas,salidas:caja.salidas,cobros:caja.cobros,medios:caja.medios});
  const r=arqueo(caja.medios,esperado,contado);
  if(!r){error.textContent='Completá todos los importes (0 si no hubo).';return}
  if(!f.dataset.revisado){
    f.dataset.revisado='1';
    $('#cResumen').innerHTML=`<table><tr><th>Medio</th><th class="n">Esperado</th><th class="n">Contado</th></tr>
      ${r.filas.map(x=>`<tr><td>${esc(x.nombre)}<br><span class="hint">${conSigno(x.diferencia)}</span></td><td class="n">${pesos(x.esperado)}</td><td class="n">${pesos(x.contado)}</td></tr>`).join('')}</table>
      <p class="${r.total?'bad':'ok'}">Total: ${conSigno(r.total)}</p>
      <p class="hint">Después de cerrar no se pueden registrar ni anular ventas de este turno.</p>`;
    boton.textContent='Confirmar cierre';
    return;
  }
  boton.disabled=true;
  const turno=caja.turno.id;
  try{await nube.cerrarTurno(turno,r.filas.map(x=>({medio_id:x.id,importe:x.contado})))}
  catch(err){
    if(err.message==='El turno no está abierto') return renderProtegida('El turno ya estaba cerrado.');
    boton.disabled=false; error.textContent=textoError(err); return;
  }
  vaciarCarrito();
  // La diferencia que se informa es la que calculó la base, por si entró una venta desde otro dispositivo.
  let aviso='Turno cerrado.';
  try{
    const filas=await nube.resumenTurno(turno);
    aviso+=' Arqueo: '+conSigno(filas.reduce((s,x)=>s+(x.diferencia||0),0))+'.';
  }catch(err){}
  return renderProtegida('',aviso);
});
