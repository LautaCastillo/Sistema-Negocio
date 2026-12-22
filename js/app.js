/* ---------- Eventos ---------- */
function show(t){
  ui.tab=t; ui.confirm=null;
  document.querySelectorAll('nav button').forEach(x=>{
    const activo=x.dataset.v===t||(x.dataset.v==='mas'&&['cierres','fiado','calc','lista','config'].includes(t));
    if(activo)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');
  });
  $('.foot').hidden=!!PANTALLAS[t]||t==='mas';
  let listo;
  if(PANTALLAS[t])listo=renderProtegida();else if(t==='calc')renderCalc();else if(t==='lista')renderLista();else if(t==='mas')renderMas();else renderConfig();
  window.scrollTo(0,0);
  return listo;
}
// Solo en celular: lo que no entra en la barra de abajo.
function renderMas(){
  $('#app').innerHTML=`<div class="card angosta menu-mas"><h2>Más</h2>${[...document.querySelectorAll('nav .extra')].map(b=>`<button type="button" class="btn ghost full" data-act="tab" data-v="${b.dataset.v}">${b.textContent.trim()}</button>`).join('')}</div>`;
}
function twoTap(btn,label,fn){
  if(ui.confirm===btn.dataset.act){ui.confirm=null;fn();return}
  ui.confirm=btn.dataset.act; const old=btn.textContent; btn.textContent=label;
  setTimeout(()=>{if(ui.confirm===btn.dataset.act){ui.confirm=null;btn.textContent=old}},4000);
}
function refreshConfig(){usedOpen();renderConfig()}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  const a=b.dataset.act, v=b.dataset.v;
  if(a==='tab') return show(v);
  if(a==='iva'){ui.inp.incluyeIva=v==='1';readInp();return renderCalc()}
  if(a==='modo'||a==='um'||a==='base'||a==='porcion'){
    readInp(); const i=ui.inp;
    if(a==='modo')i.modo=v; else if(a==='um')i.u=v; else if(a==='base')i.base=v; else i.gramos=v;
    return renderCalc();
  }
  if(a==='flete'){readInp();ui.inp.fleteOn=v==='1';return renderCalc()}
  if(a==='ganStep'){const g=$('#gan'),n=parseNum(g.value);g.value=numStr(Math.max(0,(Number.isNaN(n)?0:n)+ +v));readInp();return updateResult()}
  if(a==='medio'){ui.inp.medio=v;document.querySelectorAll('[data-act="medio"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===v));return updateResult()}
  if(a==='guardar'){
    const c=compute(); if(!c.fila||c.fila.P==null) return;
    const d=new Date();
    lista.unshift({n:(ui.inp.nombre.trim()||(c.w?'Sin nombre':''))+(c.w?' (por '+fmtP(c.w.gramos,ui.inp.u)+')':''),r:cfg.rubros[ui.inp.rubro].n,m:c.sel.n,c:c.costoIn,p:c.fila.P,g:c.fila.d.ganancia,f:d.toLocaleDateString('es-AR')});
    saveLista(); b.textContent='Guardado'; return;
  }
  if(a==='delItem'){lista.splice(+v,1);saveLista();return renderLista()}
  if(a==='clearLista') return twoTap(b,'Tocá otra vez para borrar todo',()=>{lista=[];saveLista();renderLista()});
  if(a==='copyCsv'){
    const t=$('#csvTxt'); t.select();
    (navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>$('#copyMsg').textContent='Copiado. Pegalo en Excel o en una hoja de cálculo.').catch(()=>$('#copyMsg').textContent='Seleccioné el texto: copialo con el menú de tu teléfono.');
    return;
  }
  if(a==='unlock'){if($('#pinIn').value===cfg.pin){ui.unlocked=true;renderConfig()}else $('#pinErr').textContent='Clave incorrecta.';return}
  // Configuración
  if(a==='cond'){cfg.cond=v}
  else if(a==='iibbModo'){cfg.iibb.modo=v}
  else if(a==='margenTipo'){cfg.margenTipo=v}
  else if(a==='precioModo'){cfg.precioModo=v}
  else if(a==='addRubro'){cfg.rubros.push({n:'Nuevo rubro',iva:21,g:30})}
  else if(a==='delRubro'){if(cfg.rubros.length>1)cfg.rubros.splice(+v,1);ui.inp.rubro=0;ui.inp.ganPct=null}
  else if(a==='addMedio'){cfg.medios.push({id:'m'+Date.now(),n:'Nuevo medio',com:0,dias:0,banco:true,on:true})}
  else if(a==='delMedio'){if(cfg.medios.length>1)cfg.medios.splice(+v,1)}
  else if(a==='usarFlete'){cfg.flete.pct=Math.round(ui.asist*100)/100}
  else if(a==='copyCfg'){const t=$('#bk');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>$('#bkMsg').textContent='Copiado.').catch(()=>$('#bkMsg').textContent='Copialo con el menú de tu teléfono.');return}
  else if(a==='importCfg'){
    try{const o=JSON.parse($('#bk').value);if(!Array.isArray(o.rubros)||!Array.isArray(o.medios))throw 0;cfg=merge(DEFAULTS,o)}
    catch(err){$('#bkMsg').textContent='El texto no es una configuración válida.';return}
  }
  else if(a==='reset') return twoTap(b,'Tocá otra vez para confirmar',()=>{cfg=merge(DEFAULTS,null);saveCfg();ui.inp.rubro=0;refreshConfig()});
  else return;
  saveCfg(); refreshConfig();
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='rubro'){ui.inp.rubro=+el.value;ui.inp.ganPct=null;const r=cfg.rubros[ui.inp.rubro];$('#gan').value=numStr(r.g);return updateResult()}
  if(el.dataset&&el.dataset.cfg){
    let v;
    if(el.dataset.t==='b')v=el.checked;
    else if(el.dataset.t==='n'){v=parseNum(el.value);if(Number.isNaN(v))v=0}
    else v=el.value;
    setPath(cfg,el.dataset.cfg,v);saveCfg();
    if(el.dataset.cfg==='pin')ui.unlocked=true;
    if(el.dataset.cfg==='nombre')updateHeader();
    if(el.dataset.t==='n'&&el.tagName==='INPUT')el.value=numStr(v);
    if(/\.(on)$|^redondeo$|^refMedio$|^pin$/.test(el.dataset.cfg)||el.dataset.t==='b')refreshConfig();
  }
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(ui.tab==='calc'&&['nombre','costo','unidades','fletePct','gan','peso','merma','gramos','pesada'].includes(el.id)){readInp();updateResult()}
  if(el.dataset&&el.dataset.as){
    const g=id=>parseNum($('#'+id).value);
    const km=g('a_km'),cons=g('a_cons'),lt=g('a_lt'),otros=g('a_otros')||0,compra=g('a_compra');
    const out=$('#a_res'),btn=$('#a_usar');
    if([km,cons,lt,compra].some(x=>!(x>=0))||!(compra>0)){out.textContent='Completá los datos para ver el resultado.';btn.hidden=true;return}
    const gasto=km*cons/100*lt+otros; ui.asist=gasto/compra*100;
    out.innerHTML=`Cada viaje te cuesta ${money(gasto,0)}, que es <b>${pc(ui.asist,2)}</b> de lo que comprás.`;btn.hidden=false;
  }
});
function updateHeader(){const g=(cfg.nombre||'').trim(), n=g&&g!=='Mi negocio'?g:'Kiosco Gloria';$('#brandName').textContent=n;document.title=n+' · Sistema de negocio'}
for(const [modulo,tab] of [['ventasDiarias','ventas'],['inventario','stock'],['dashboard','panel'],['calculadora','calc']])
  if(!FEATURES[modulo]){
    const b=$(`nav [data-v="${tab}"]`), g=b.previousElementSibling;
    if(g?.classList.contains('grupo')&&tab!=='calc') g.remove();
    b.remove();
  }
updateHeader();
show('inicio');
