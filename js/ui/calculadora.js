/* ---------- Pantalla Calcular ---------- */
function renderCalc(){
  const i=ui.inp;
  if(!activos().find(m=>m.id===i.medio)&&activos()[0]) i.medio=activos()[0].id;
  if(i.rubro>=cfg.rubros.length) i.rubro=0;
  const r=cfg.rubros[i.rubro];
  const peso=i.modo==='peso', uL=i.u==='l'?'litro':'kg', gU=i.u==='l'?'ml':'gramos';
  const ivaSeg=`<div class="lbl">Ese precio, ¿ya trae el IVA?</div>
      <div class="seg" role="group" aria-label="IVA en el costo">
        <button type="button" data-act="iva" data-v="1" aria-pressed="${i.incluyeIva}">Sí, ya incluye IVA</button>
        <button type="button" data-act="iva" data-v="0" aria-pressed="${!i.incluyeIva}">No, se suma aparte</button>
      </div>`;
  const aviso=cfg.cond==='ns'?`<div class="note">Todavía no indicaste tu condición ante ARCA. Mientras tanto se calcula como Monotributista.<br><button class="btn ghost small" type="button" data-act="tab" data-v="config">Indicarla en Configuración</button></div>`:'';
  const gl=cfg.margenTipo==='recargo'?'Ganancia que querés sobre el costo (%)':'Margen que querés sobre el precio sin IVA (%)';
  const costoLbl=peso?(i.base==='pieza'?'Pagás la pieza':'Te cuesta el '+uL):'Te cuesta';
  $('#app').innerHTML=`${aviso}
  <div class="cols"><div>
    <section class="hero" id="hero" aria-label="Precio de venta" aria-live="polite"></section>
    <div class="duo">
      <div class="tile big"><label for="costo">${costoLbl} ($)</label>
        <input id="costo" type="text" inputmode="decimal" value="${esc(i.costo)}" autocomplete="off"></div>
      <div class="tile gan"><label for="gan">${cfg.margenTipo==='recargo'?'Ganancia':'Margen'} (%)</label>
        <div class="step">
          <button type="button" data-act="ganStep" data-v="-5" aria-label="Bajar 5 puntos">−</button>
          <span class="g"><input id="gan" type="text" inputmode="decimal" value="${esc(numStr(i.ganPct??r.g))}" autocomplete="off">%</span>
          <button type="button" data-act="ganStep" data-v="5" aria-label="Subir 5 puntos">+</button>
        </div></div>
    </div>
    <section class="card"><h2>¿Cómo paga?</h2>
      <div class="medios" role="group" aria-label="Medio de pago">
        ${activos().map(m=>`<button type="button" class="opt" data-act="medio" data-v="${esc(m.id)}" aria-pressed="${m.id===i.medio}">${esc(m.n)}<b data-precio="${esc(m.id)}">—</b><small>${m.com?'comisión '+pc(m.com,2):'sin comisión'} · ${diasTxt(m.dias)}</small></button>`).join('')}
      </div>
    </section>
  </div><div>
    <section class="card"><h2>El producto</h2>
      <div class="seg" role="group" aria-label="Tipo de venta">
        <button type="button" data-act="modo" data-v="unidad" aria-pressed="${!peso}">Por unidad</button>
        <button type="button" data-act="modo" data-v="peso" aria-pressed="${peso}">Por peso o litro</button>
      </div>
      <label for="rubro">Rubro</label>
      <select id="rubro">${cfg.rubros.map((x,k)=>`<option value="${k}"${k===i.rubro?' selected':''}>${esc(x.n)} (IVA ${pc(x.iva)})</option>`).join('')}</select>
      <label for="nombre">Nombre (opcional)</label>
      <input id="nombre" type="text" value="${esc(i.nombre)}" autocomplete="off">
      ${peso?`<div class="lbl">¿Qué medida usa el proveedor?</div>
      <div class="seg" role="group" aria-label="Medida">
        <button type="button" data-act="um" data-v="kg" aria-pressed="${i.u!=='l'}">Kilos</button>
        <button type="button" data-act="um" data-v="l" aria-pressed="${i.u==='l'}">Litros</button>
      </div>
      <div class="lbl">El proveedor te cobra</div>
      <div class="seg" role="group" aria-label="Cómo cobra el proveedor">
        <button type="button" data-act="base" data-v="kg" aria-pressed="${i.base!=='pieza'}">Por ${uL}</button>
        <button type="button" data-act="base" data-v="pieza" aria-pressed="${i.base==='pieza'}">Por pieza o bulto entero</button>
      </div>
      ${ivaSeg}
      <label for="peso">${i.base==='pieza'?'Cuánto pesa la pieza ('+uL+')':'Cuánto pesa la pieza entera, en '+uL+' (opcional)'}</label>
      <div class="inwrap"><input id="peso" type="text" inputmode="decimal" value="${esc(i.peso)}" autocomplete="off"><span class="suf">${uL}</span></div>
      <p class="hint">${i.base==='pieza'?'Con esto se calcula cuánto te cuesta cada '+uL+'.':'Sirve para ver cuánto te costó la pieza entera.'}</p>
      <label for="merma">Lo que se pierde al limpiar y cortar (%)</label>
      <div class="inwrap"><input id="merma" type="text" inputmode="decimal" value="${esc(i.merma)}" autocomplete="off"><span class="suf">%</span></div>
      <p class="hint">Cáscara, grasa, recortes, secado o lo que queda sin vender. Si no sabés, dejá 0 y fijate cuánto pierde una pieza entera.</p>
      <div class="lbl">¿Por cuánto fijás el precio?</div>
      <div class="seg chips" role="group" aria-label="Porción">
        ${[50,100,250,500,1000].map(g=>`<button type="button" data-act="porcion" data-v="${g}" aria-pressed="${parseNum(i.gramos)===g}">${fmtP(g,i.u)}</button>`).join('')}
      </div>
      <label for="gramos">Otra porción (${gU})</label>
      <input id="gramos" type="text" inputmode="decimal" value="${esc(i.gramos)}" autocomplete="off">`
      :`${ivaSeg}
      <label for="unidades">Unidades que trae el bulto</label>
      <input id="unidades" type="text" inputmode="numeric" value="${esc(i.unidades)}" autocomplete="off">`}
    </section>
    <section class="card"><h2>Traslado</h2>
      <div class="seg" role="group" aria-label="Traslado">
        <button type="button" data-act="flete" data-v="1" aria-pressed="${i.fleteOn}">Sí, sumarlo</button>
        <button type="button" data-act="flete" data-v="0" aria-pressed="${!i.fleteOn}">No sumar</button>
      </div>
      ${i.fleteOn?`<label for="fletePct">Traslado, en % del costo</label>
      <div class="inwrap"><input id="fletePct" type="text" inputmode="decimal" value="${esc(numStr(i.fletePct??cfg.flete.pct))}"><span class="suf">%</span></div>`:''}
    </section>
    ${peso?`<section class="card"><h2>¿Cuánto cobro por una pesada?</h2>
      <label for="pesada">Lo que pide el cliente (${gU})</label>
      <input id="pesada" type="text" inputmode="decimal" value="${esc(i.pesada)}" autocomplete="off">
      <p id="pesadaOut" style="font-size:1.3rem;margin:.7rem 0 0" aria-live="polite"></p>
    </section>`:''}
    <div id="resultado"></div>
  </div></div>`;
  updateResult();
}
function readInp(){
  const i=ui.inp;
  i.nombre=$('#nombre').value; i.costo=$('#costo').value;
  for(const k of ['unidades','peso','merma','gramos','pesada']){const e=$('#'+k);if(e)i[k]=e.value}
  const fp=$('#fletePct'); if(fp){const v=parseNum(fp.value); i.fletePct=Number.isNaN(v)?null:v}
  const g=parseNum($('#gan').value); i.ganPct=Number.isNaN(g)?null:g;
}
function compute(){
  const i=ui.inp, costo=parseNum(i.costo);
  if(!(costo>0)) return {vacio:true};
  let costoIn=costo, w=null;
  if(i.modo==='peso'){
    w={base:i.base,precio:costo,peso:parseNum(i.peso),merma:parseNum(i.merma)||0,gramos:parseNum(i.gramos),u:i.u};
    if(i.base==='pieza'&&!(w.peso>0)) return {vacio:true,msg:'Escribí cuánto pesa la pieza.'};
    if(!(w.gramos>0)) return {vacio:true,msg:'Escribí la porción en '+(i.u==='l'?'ml':'gramos')+'.'};
    if(!(w.merma>=0&&w.merma<100)) return {vacio:true,msg:'La pérdida tiene que estar entre 0 y 99%.'};
    costoIn=costoPorcion(w);
  }
  const b=prep(cfg,{costo:costoIn,incluyeIva:i.incluyeIva,rubro:i.rubro,fleteOn:i.fleteOn,fletePct:i.fletePct,ganPct:i.ganPct});
  const sel=activos().find(m=>m.id===i.medio)||activos()[0];
  const ref=cfg.medios.find(m=>m.id===cfg.refMedio)||cfg.medios[0];
  const unico=cfg.precioModo==='unico';
  const filas=activos().map(m=>{
    const P=priceFor(b,cfg,unico?ref:m);
    return P==null?{m,P:null}:{m,P,d:breakdown(b,cfg,m,P)};
  });
  const fila=filas.find(f=>f.m.id===sel.id);
  return {b,sel,ref,unico,filas,fila,w,costoIn,unidades:w?1:Math.max(1,Math.floor(parseNum(i.unidades))||1)};
}
function setPesada(c){
  const po=$('#pesadaOut'); if(!po) return;
  const g=parseNum(ui.inp.pesada), u=ui.inp.u;
  if(!(g>0)){po.textContent='Escribí cuántos '+(u==='l'?'ml':'gramos')+' pide el cliente.';return}
  if(c.vacio||!c.fila||c.fila.P==null){po.textContent='—';return}
  po.innerHTML='Cobrás <b>'+money(escalar(c.fila.P,c.w.gramos,g,cfg.redondeo),cfg.redondeo>0?0:2)+'</b> por '+fmtP(g,u)+'.';
}
function updateResult(){
  const el=$('#resultado'), hero=$('#hero'); if(!el) return;
  const c=compute();
  setPesada(c);
  document.querySelectorAll('[data-precio]').forEach(x=>{const f=c.vacio?null:c.filas.find(f=>f.m.id===x.dataset.precio);x.textContent=f&&f.P!=null?money(f.P,cfg.redondeo>0?0:2):'—'});
  if(c.vacio){hero.className='hero';hero.innerHTML=`<div class="k">Vendelo a</div><div class="price">$ —</div><div>${esc(c.msg||'Escribí el costo para ver el precio.')}</div>`;el.innerHTML='';return}
  if(!c.fila||c.fila.P==null){
    hero.className='hero err';hero.innerHTML=`<div class="price">No alcanza</div><div>Con los impuestos y comisiones cargados no se logra esa ganancia con este medio de pago. Bajala o revisá Configuración.</div>`;el.innerHTML='';return}
  const {fila,b}=c, d=fila.d, dec=cfg.redondeo>0?0:2;
  const w=c.w, uL=ui.inp.u==='l'?'litro':'kg';
  const kgPrecio=w?(w.base==='pieza'?w.precio/w.peso:w.precio):0, util=w?1-w.merma/100:1;
  const rows=[
    [(w?'Costo de la porción de '+fmtP(w.gramos,ui.inp.u):'Costo del producto')+(cfg.cond==='ri'?' (sin IVA)':' (con IVA)'),b.costoBase],
    ['Traslado',b.flete]
  ];
  const rows2=[
    [cfg.cond==='ri'?'IVA de la venta (va a ARCA)':null,d.ivaVenta],
    ['Comisión del medio de pago'+(cfg.cond==='ri'?'':' (con su IVA)'),d.comision],
    ['Ingresos Brutos',d.iibb],['Otras tasas',d.tasas],['Gastos del negocio',d.gastos],
    ['Impuesto al cheque',d.cheque],['Costo de esperar el cobro ('+diasTxt(c.sel.dias)+')',d.espera]
  ];
  const tr=(l,v,cl='')=>`<tr class="${cl}"><td>${l}</td><td class="n">${money(v,2)}</td></tr>`;
  let perUnit=c.unidades>1?`<div>Cada unidad: <b>${money(fila.P/c.unidades,2)}</b> (${c.unidades} por bulto)</div>`:'';
  let porciones='';
  if(w){
    const info=[];
    if(w.base==='pieza') info.push(`Te sale ${money(kgPrecio,2)} por ${uL}.`);
    else if(w.peso>0) info.push(`La pieza de ${numStr(w.peso)} ${uL} te sale ${money(w.precio*w.peso,0)} al precio del proveedor.`);
    if(w.merma>0&&w.peso>0) info.push(`Después de la pérdida, vendés unos ${numStr(+(w.peso*util).toFixed(3))} ${uL}.`);
    perUnit=info.map(t=>`<div class="hint">${t}</div>`).join('');
    const gs=[...new Set([100,250,500,1000,w.gramos])].sort((x,y)=>x-y);
    porciones=`<h3>Otras porciones</h3><div class="scroll"><table>${gs.map(g=>`<tr class="${g===w.gramos?'sel':''}"><td>${fmtP(g,ui.inp.u)}</td><td class="n">${money(escalar(fila.P,w.gramos,g,cfg.redondeo),dec)}</td></tr>`).join('')}</table></div>`;
  }
  const neg=d.ganancia<0;
  const tabla=`<div class="scroll"><table><tr><th>Medio</th><th class="n">${c.unico?'Cobrás':'Precio'}</th><th class="n">Te queda</th></tr>
    ${c.filas.map(f=>f.P==null?`<tr><td>${esc(f.m.n)}</td><td class="n" colspan="2">no alcanza</td></tr>`:`<tr class="${f.m.id===c.sel.id?'sel':''}"><td>${esc(f.m.n)}<br><span class="hint">${diasTxt(f.m.dias)}</span></td><td class="n">${money(f.P,dec)}</td><td class="n${f.d.ganancia<0?' bad':''}">${money(f.d.ganancia,0)}</td></tr>`).join('')}
    </table></div>`;
  hero.className='hero'+(neg?' neg':'');
  hero.innerHTML=`<div class="k">Vendelo a${w?' ('+fmtP(w.gramos,ui.inp.u)+')':''} · ${esc(c.sel.n)}</div>
    <div class="price">${money(fila.P,dec)}</div>
    <div>Ganás <b>${money(d.ganancia,0)}</b> (${pc(d.sobreCosto*100,0)} sobre lo que gastaste)</div>${perUnit}
    ${c.unico?`<div class="hint">Precio único calculado con: ${esc(c.ref.n)}.</div>`:''}`;
  el.innerHTML=`<div class="savebar"><button class="btn full" type="button" data-act="guardar">Guardar en mi lista</button></div>
  <div class="result">${porciones}<h3>Lo que te queda según cómo pague</h3>${tabla}</div>
  <section class="card">
    <details><summary>¿Cómo se calculó?</summary><div class="body scroll"><table>
      ${w?tr('Precio por '+uL+' que pagás',kgPrecio)+(w.merma>0?tr('Cada '+uL+' que vendés (con '+pc(w.merma)+' de pérdida)',kgPrecio/util):''):''}
      ${rows.map(r=>tr(r[0],r[1])).join('')}${tr('Costo total',b.costoTotal,'tot')}
      <tr><td colspan="2" class="hint">De lo que cobrás se descuenta:</td></tr>
      ${rows2.filter(r=>r[0]&&r[1]>0.005).map(r=>tr(r[0],r[1])).join('')}
      ${tr('Ganancia que queda',d.ganancia,'tot')}
    </table></div></details>
  </section>`;
}
