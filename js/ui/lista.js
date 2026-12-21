/* ---------- Mi lista ---------- */
function renderLista(){
  const csv=()=>['Fecha;Producto;Rubro;Medio de pago;Costo;Precio de venta;Ganancia'].concat(lista.map(x=>[x.f,x.n,x.r,x.m,numStr(x.c),numStr(x.p),numStr(Math.round(x.g))].map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';'))).join('\n');
  $('#app').innerHTML=`<section class="card"><h2>Productos guardados</h2>
  ${lista.length?`<div class="scroll"><table><tr><th>Producto</th><th class="n">Precio</th><th class="n">Ganancia</th><th></th></tr>
  ${lista.map((x,k)=>`<tr><td>${esc(x.n||'Sin nombre')}<br><span class="hint">${esc(x.r)} · ${esc(x.m)} · ${esc(x.f)}</span></td><td class="n">${money(x.p,0)}</td><td class="n">${money(x.g,0)}</td><td class="n"><button class="btn danger small" type="button" data-act="delItem" data-v="${k}">Borrar</button></td></tr>`).join('')}</table></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
    <button class="btn" type="button" data-act="copyCsv">Copiar para Excel</button>
    <button class="btn danger" type="button" data-act="clearLista">Borrar toda la lista</button></div>
  <p class="hint" id="copyMsg"></p>
  <label for="csvTxt">Texto de la lista (separado por punto y coma)</label><textarea id="csvTxt" readonly>${esc(csv())}</textarea>`
  :`<p>Todavía no guardaste productos. Calculá un precio y tocá “Guardar en mi lista”.</p>`}
  <p class="hint">La lista queda guardada solo en este navegador y este dispositivo.</p></section>`;
}
