let cargaVentas=0;
async function renderVentas(aviso,ok){
  const carga=++cargaVentas, app=$('#app');
  const vigente=()=>carga===cargaVentas&&ui.tab==='ventas';
  app.innerHTML='<div class="card"><p class="hint">Cargando…</p></div>';
  let sesion,usuario=null,turno=null,medios=[],ventas=[];
  try{
    sesion=await nube.sesion();
    if(sesion) usuario=await nube.miUsuario(sesion.user.id);
    if(usuario&&usuario.activo) turno=await nube.turnoAbierto();
    if(turno) [medios,ventas]=await Promise.all([nube.mediosPago(),nube.ventasTurno(turno.id)]);
  }catch(e){
    if(vigente()) app.innerHTML=`<div class="card"><h2>Sin conexión</h2><p>No se pudo conectar con el servidor. Revisá internet y probá de nuevo.</p><button class="btn full" type="button" data-act="reintentar">Reintentar</button></div>`;
    return;
  }
  if(!vigente()) return;
  const error=`<p class="bad" id="vError" role="alert">${esc(aviso||'')}</p>`;
  const salir='<button class="btn ghost full" type="button" data-act="salir">Salir</button>';
  const p=pantallaVentas({sesion,usuario,turno});
  if(p==='ingreso') app.innerHTML=`<form class="card" id="fIngreso"><h2>Ingresar</h2>
    <label for="vEmail">Email</label><input id="vEmail" type="email" autocomplete="username" required>
    <label for="vClave">Contraseña</label><input id="vClave" type="password" autocomplete="current-password" required>
    ${error}<button class="btn full" type="submit">Entrar</button></form>`;
  else if(p==='sinPermiso') app.innerHTML=`<div class="card"><h2>Sin permiso</h2><p>Esta cuenta no está habilitada como personal del negocio.</p>${salir}</div>`;
  else if(p==='abrir') app.innerHTML=`<form class="card" id="fTurno" novalidate><h2>Abrir turno</h2>
    <p class="hint">${esc(usuario.nombre)}, contá el efectivo que hay en la caja antes de empezar.</p>
    <label for="vFondo">Fondo inicial ($)</label><input id="vFondo" type="text" inputmode="decimal" autocomplete="off">
    ${error}<button class="btn full" type="submit">Abrir turno</button></form>${salir}`;
  else pintarCaja({turno,medios,ventas,aviso,salir,ok});
}

document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fIngreso'&&f.id!=='fTurno') return;
  e.preventDefault();
  const boton=f.querySelector('[type=submit]'), error=$('#vError');
  error.textContent='';
  let fondo;
  if(f.id==='fTurno'){
    fondo=aCentavos(parseNum($('#vFondo').value));
    if(fondo===null){error.textContent='Ingresá un importe. Si la caja está vacía, poné 0.';return}
  }
  boton.disabled=true;
  try{
    if(f.id==='fIngreso') await nube.ingresar($('#vEmail').value.trim(),$('#vClave').value);
    else await nube.abrirTurno(fondo);
    await renderVentas();
  }catch(err){
    // 23505: otro dispositivo abrió el turno antes.
    if(err.code==='23505') return renderVentas('Ya había un turno abierto desde otro dispositivo.');
    boton.disabled=false;
    error.textContent=err.code==='invalid_credentials'?'Email o contraseña incorrectos.':'No se pudo completar. Revisá internet y probá de nuevo.';
  }
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="salir"],[data-act="reintentar"]'); if(!b) return;
  if(b.dataset.act==='salir'){
    b.disabled=true;
    try{await nube.salir()}catch(err){return renderVentas('No se pudo cerrar la sesión. Probá de nuevo.')}
  }
  renderVentas();
});
