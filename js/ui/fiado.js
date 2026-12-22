/* ---------- Fiado: deudas por cliente y cobros ---------- */
const deudas={clientes:[],medios:[],turno:null,ref:null,firma:''};
PANTALLAS.fiado={
  async cargar(){
    const [clientes,medios,turno]=await Promise.all([nube.clientes(),nube.mediosPago(),nube.turnoAbierto()]);
    return {clientes,medios,turno};
  },
  pintar(d,aviso,ok){
    Object.assign(deudas,d);
    const lista=[...d.clientes].sort((a,b)=>b.saldo-a.saldo);
    const total=lista.reduce((s,c)=>s+Math.max(c.saldo,0),0);
    $('#app').innerHTML=`<section class="card"><div class="cabecera"><div><h2>Fiado</h2><p class="hint">Te deben ${pesos(total)}</p></div></div>
      ${mensajes(aviso,ok)}
      ${lista.length?`<table>${lista.map(c=>`<tr><td><b>${esc(c.nombre)}</b><br><span class="hint">${c.saldo>0?'Debe':c.saldo<0?'A favor':'Al día'}</span></td><td class="n">${pesos(Math.abs(c.saldo))}<br>${c.saldo>0?`<button type="button" class="editar" data-act="fCobrar" data-v="${c.id}">Cobrar</button>`:''}</td></tr>`).join('')}</table>`:'<p class="hint">Todavía no hay clientes. Se agregan al registrar una venta fiada.</p>'}
      ${botonSalir}</section><dialog id="fDialogo" aria-labelledby="fTitulo"></dialog>`;
  }
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act="fCobrar"],[data-act="fCerrar"]'); if(!b) return;
  const d=$('#fDialogo');
  if(b.dataset.act==='fCerrar') return d.close();
  const c=deudas.clientes.find(x=>x.id===b.dataset.v);
  if(!deudas.turno) return renderProtegida('Abrí un turno para registrar cobros.');
  let movs=[];
  try{movs=await nube.movimientosCliente(c.id)}catch(err){}
  d.innerHTML=`<form id="fCobro" data-id="${c.id}" novalidate><h2 id="fTitulo">Cobrar a ${esc(c.nombre)}</h2>
    <p class="hint">Debe ${pesos(c.saldo)}. Puede pagar todo o una parte.</p>
    <div class="campos"><div><label for="fImporte">Importe ($)</label><input id="fImporte" type="text" inputmode="decimal" autocomplete="off" value="${numStr(c.saldo/100)}"></div>
    <div><label for="fMedio">¿Cómo paga?</label><select id="fMedio">${deudas.medios.filter(m=>!m.es_fiado).map(m=>`<option value="${m.id}">${esc(m.nombre)}</option>`).join('')}</select></div></div>
    <p class="bad" id="fError" role="alert"></p>
    <div class="botones"><button type="button" class="btn ghost" data-act="fCerrar">Cancelar</button><button class="btn" type="submit">Registrar cobro</button></div>
    ${movs.length?`<h3>Movimientos</h3><table>${movs.map(m=>`<tr><td>${new Date(m.fecha).toLocaleDateString('es-AR')} · ${m.medio_id?'Pago':m.importe>0?'Fiado':'Anulación'}</td><td class="n">${pesos(Math.abs(m.importe))}</td></tr>`).join('')}</table>`:''}</form>`;
  d.showModal();
});
document.addEventListener('submit',async e=>{
  const f=e.target; if(f.id!=='fCobro') return;
  e.preventDefault();
  const c=deudas.clientes.find(x=>x.id===f.dataset.id), plata=aCentavos(parseNum($('#fImporte').value)), medio=Number($('#fMedio').value);
  const error=$('#fError'), boton=f.querySelector('[type=submit]');
  if(!plata||plata>c.saldo){error.textContent='Ingresá un importe mayor a cero y que no supere la deuda.';return}
  // El mismo cobro reintentado conserva su referencia y no se duplica.
  const firma=JSON.stringify([c.id,plata,medio,deudas.turno.id]);
  if(deudas.firma!==firma) Object.assign(deudas,{firma,ref:crypto.randomUUID()});
  boton.disabled=true; error.textContent='';
  try{await nube.cobrarFiado({p_ref:deudas.ref,p_cliente:c.id,p_turno:deudas.turno.id,p_medio:medio,p_importe:plata})}
  catch(err){boton.disabled=false;error.textContent=textoError(err);return}
  deudas.firma='';
  renderProtegida('','Cobro registrado: '+pesos(plata));
});
