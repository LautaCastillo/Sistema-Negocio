/* ---------- Pantallas que necesitan sesión: ventas, stock y panel ---------- */
// Cada módulo registra PANTALLAS.x = {cargar(usuario), pintar(datos, aviso, ok)}.
const PANTALLAS={};
let cargaActual=0, usuarioActual=null;
const botonSalir='<button class="btn ghost full" type="button" data-act="salir">Salir</button>';
const mensajes=(aviso,ok)=>`<p class="bad" id="vError" role="alert">${esc(aviso||'')}</p><p class="ok" role="status">${esc(ok||'')}</p>`;

async function renderProtegida(aviso,ok){
  const carga=++cargaActual, tab=ui.tab, app=$('#app');
  const vigente=()=>carga===cargaActual&&ui.tab===tab;
  app.innerHTML='<div class="card"><p class="hint">Cargando…</p></div>';
  let sesion,usuario=null,datos;
  try{
    sesion=await nube.sesion();
    if(sesion) usuario=await nube.miUsuario(sesion.user.id);
    if(usuario&&usuario.activo) datos=await PANTALLAS[tab].cargar(usuario);
  }catch(e){
    if(vigente()) app.innerHTML='<div class="card"><h2>Sin conexión</h2><p>No se pudo conectar con el servidor. Revisá internet y probá de nuevo.</p><button class="btn full" type="button" data-act="reintentar">Reintentar</button></div>';
    return;
  }
  if(!vigente()) return;
  usuarioActual=usuario;
  if(!sesion) app.innerHTML=`<form class="card angosta" id="fIngreso"><h2>Ingresar</h2>
    <label for="vEmail">Email</label><input id="vEmail" type="email" autocomplete="username" required>
    <label for="vClave">Contraseña</label><input id="vClave" type="password" autocomplete="current-password" required>
    ${mensajes(aviso)}<button class="btn full" type="submit">Entrar</button></form>`;
  else if(!usuario||!usuario.activo) app.innerHTML=`<div class="card angosta"><h2>Sin permiso</h2><p>Esta cuenta no está habilitada como personal del negocio.</p>${botonSalir}</div>`;
  else PANTALLAS[tab].pintar(datos,aviso,ok);
}
// Mensaje para mostrar cuando la base rechaza algo.
const textoError=e=>e.code==='P0001'?e.message:e.code==='23505'?'Ya existe un producto con ese nombre o código.':'No se pudo completar. Revisá internet y probá de nuevo.';

document.addEventListener('submit',async e=>{
  if(e.target.id!=='fIngreso') return;
  e.preventDefault();
  const boton=e.target.querySelector('[type=submit]'), error=$('#vError');
  error.textContent=''; boton.disabled=true;
  try{await nube.ingresar($('#vEmail').value.trim(),$('#vClave').value);await renderProtegida()}
  catch(err){boton.disabled=false;error.textContent=err.code==='invalid_credentials'?'Email o contraseña incorrectos.':textoError(err)}
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="salir"],[data-act="reintentar"]'); if(!b) return;
  if(b.dataset.act==='salir'){
    b.disabled=true;
    try{await nube.salir()}catch(err){return renderProtegida('No se pudo cerrar la sesión. Probá de nuevo.')}
    vaciarCarrito();
  }
  renderProtegida();
});
