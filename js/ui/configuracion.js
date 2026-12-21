/* ---------- Configuración ---------- */
let uid=0;
const nf=(label,path,val,suf='',cls='')=>{const id='f'+(++uid);return `<div class="f ${cls}"><label for="${id}">${label}</label><div class="inwrap"><input id="${id}" type="text" inputmode="decimal" data-cfg="${path}" data-t="n" value="${esc(numStr(val))}">${suf?`<span class="suf">${suf}</span>`:''}</div></div>`};
const tf=(label,path,val,cls='')=>{const id='f'+(++uid);return `<div class="f ${cls}"><label for="${id}">${label}</label><input id="${id}" type="text" data-cfg="${path}" data-t="s" value="${esc(val)}"></div>`};
const cb=(label,path,val)=>{const id='f'+(++uid);return `<label class="chk" for="${id}"><input id="${id}" type="checkbox" data-cfg="${path}" data-t="b"${val?' checked':''}>${label}</label>`};
const sg=(act,opts,cur)=>`<div class="seg" role="group">${opts.map(([v,l])=>`<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div>`;

function renderConfig(){
  if(cfg.pin&&!ui.unlocked){
    $('#app').innerHTML=`<section class="card"><h2>Configuración protegida</h2><label for="pinIn">Clave</label><input id="pinIn" type="text" inputmode="numeric" autocomplete="off"><p class="bad" id="pinErr"></p><button class="btn" type="button" data-act="unlock">Entrar</button></section>`;return;
  }
  const open=ui.open||{};
  const sec=(k,t,body)=>`<details data-sec="${k}"${open[k]?' open':''}><summary>${t}</summary><div class="body">${body}</div></details>`;
  const refOpts=cfg.medios.map(m=>`<option value="${esc(m.id)}"${m.id===cfg.refMedio?' selected':''}>${esc(m.n)}</option>`).join('');
  const asist=`<h3>Calcular el % de traslado</h3><p class="hint">Completá los datos de un viaje típico. El resultado es el costo del viaje como porcentaje de lo que comprás.</p>
    <div class="row">
      <div class="f"><label for="a_km">Kilómetros ida y vuelta</label><input id="a_km" type="text" inputmode="decimal" data-as="1"></div>
      <div class="f"><label for="a_cons">Litros cada 100 km</label><input id="a_cons" type="text" inputmode="decimal" data-as="1"></div>
      <div class="f"><label for="a_lt">Precio del litro ($)</label><input id="a_lt" type="text" inputmode="decimal" data-as="1"></div>
      <div class="f"><label for="a_otros">Otros gastos del viaje ($)</label><input id="a_otros" type="text" inputmode="decimal" data-as="1"></div>
      <div class="f"><label for="a_compra">Compra típica por viaje ($)</label><input id="a_compra" type="text" inputmode="decimal" data-as="1"></div>
    </div>
    <p id="a_res" class="hint">Completá los datos para ver el resultado.</p>
    <button class="btn ghost small" type="button" data-act="usarFlete" id="a_usar" hidden>Usar este porcentaje</button>`;
  $('#app').innerHTML=`
  ${sec('cond','1. Negocio y condición ante ARCA',`<div class="row" style="border-top:0;padding-top:0">${tf('Nombre del negocio','nombre',cfg.nombre,'wide')}</div><p class="hint">Si no estás seguro, preguntale a tu contador. Cambia cómo se tratan el IVA y la comisión.</p>
    ${sg('cond',[['mono','Monotributista'],['ri','Responsable Inscripto'],['ns','No estoy seguro']],cfg.cond)}`)}
  ${sec('rubros','2. Rubros: IVA y ganancia',`<p class="hint">Valores de ejemplo: ajustá la ganancia de cada rubro. IVA: 21% general, 10,5% reducido, 0% exento.</p>
    ${cfg.rubros.map((r,k)=>`<div class="row">${tf('Rubro',`rubros.${k}.n`,r.n,'wide')}${nf('IVA',`rubros.${k}.iva`,r.iva,'%')}${nf('Ganancia',`rubros.${k}.g`,r.g,'%')}<button class="btn danger small" type="button" data-act="delRubro" data-v="${k}">Quitar</button></div>`).join('')}
    <button class="btn ghost small" type="button" data-act="addRubro">Agregar rubro</button>`)}
  ${sec('imp','3. Impuestos y gastos',`
    <div class="lbl">Ingresos Brutos (Salta)</div>
    ${sg('iibbModo',[['porc','Porcentaje de las ventas'],['fijo','Cuota fija mensual']],cfg.iibb.modo)}
    ${cfg.iibb.modo==='porc'?`<div class="row">${nf('Alícuota',`iibb.pct`,cfg.iibb.pct,'%')}</div><p class="hint">Rentas Salta cita 3,6% como alícuota general; confirmá la de tu actividad.</p>`:`<p class="hint">Una cuota fija no se suma al precio de cada producto. Para cubrirla, incluila en “Gastos del negocio”.</p>`}
    <div class="row">${nf('Otras tasas sobre las ventas (por ejemplo, la municipal)','tasasPct',cfg.tasasPct,'%','wide')}${nf('Gastos del negocio, en % de las ventas (alquiler, sueldos, luz)','gastosPct',cfg.gastosPct,'%','wide')}</div>
    <div class="row">${cb('Contar el impuesto al cheque','cheque.on',cfg.cheque.on)}${nf('Porcentaje','cheque.pct',cfg.cheque.pct,'%')}</div>
    <p class="hint">Es 0,6% sobre cada crédito en tu cuenta bancaria. Consultá con tu contador cómo se computa en tu caso.</p>`)}
  ${sec('medios','4. Medios de pago',`
    <div class="row">${nf('IVA que se le suma a la comisión','ivaCom',cfg.ivaCom,'%')}${nf('Costo de esperar el cobro, por mes','costoDinero',cfg.costoDinero,'%')}</div>
    <p class="hint">El costo de esperar representa lo que pierde la plata (inflación o interés) hasta que se acredita. Con 0 se ignoran los días.</p>
    ${cfg.medios.map((m,k)=>`<div class="row">${cb('Usar',`medios.${k}.on`,m.on)}${tf('Nombre',`medios.${k}.n`,m.n,'wide')}${nf('Comisión',`medios.${k}.com`,m.com,'%')}${nf('Días hasta cobrar',`medios.${k}.dias`,m.dias)}${cb('Entra al banco',`medios.${k}.banco`,m.banco)}<button class="btn danger small" type="button" data-act="delMedio" data-v="${k}">Quitar</button></div>`).join('')}
    <button class="btn ghost small" type="button" data-act="addMedio">Agregar medio de pago</button>
    <p class="hint">Las comisiones de Mercado Pago cambian según tu cuenta y plan. Revisalas en tu app.</p>`)}
  ${sec('flete','5. Transporte',`<div class="row">${nf('Traslado, en % del costo de lo que comprás','flete.pct',cfg.flete.pct,'%','wide')}</div>${asist}`)}
  ${sec('precio','6. Cómo se arma el precio',`
    <div class="lbl">La ganancia se cuenta</div>
    ${sg('margenTipo',[['recargo','Sobre el costo (recargo)'],['margen','Sobre el precio (margen)']],cfg.margenTipo)}
    <div class="lbl">Precio</div>
    ${sg('precioModo',[['medio','Uno distinto por cada medio de pago'],['unico','Un precio único para todos']],cfg.precioModo)}
    ${cfg.precioModo==='unico'?`<label for="refSel">Calcular el precio único con este medio</label><select id="refSel" data-cfg="refMedio" data-t="s">${refOpts}</select>`:''}
    <label for="redSel">Redondear el precio hacia arriba</label>
    <select id="redSel" data-cfg="redondeo" data-t="n">${[[0,'No redondear'],[10,'A múltiplos de $10'],[50,'A múltiplos de $50'],[100,'A múltiplos de $100']].map(([v,l])=>`<option value="${v}"${cfg.redondeo===v?' selected':''}>${l}</option>`).join('')}</select>`)}
  ${sec('resp','7. Clave y copia de seguridad',`
    <div class="row">${tf('Clave para entrar a Configuración (opcional)','pin',cfg.pin)}</div>
    <p class="hint">Evita cambios por error. No es una protección fuerte.</p>
    <h3>Copia de seguridad</h3>
    <p class="hint">Los datos quedan en este navegador. Copiá este texto y guardalo para pasarlo a otro celular o computadora.</p>
    <label for="bk">Tu configuración</label><textarea id="bk">${esc(JSON.stringify(cfg))}</textarea>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
      <button class="btn small" type="button" data-act="copyCfg">Copiar</button>
      <button class="btn ghost small" type="button" data-act="importCfg">Cargar el texto de arriba</button>
      <button class="btn danger small" type="button" data-act="reset">Volver a los valores iniciales</button></div>
    <p class="hint" id="bkMsg"></p>`)}`;
}
function setPath(o,path,val){const p=path.split('.');let t=o;for(let k=0;k<p.length-1;k++)t=t[p[k]];t[p[p.length-1]]=val}
function usedOpen(){const o={};document.querySelectorAll('details[data-sec]').forEach(d=>{o[d.dataset.sec]=d.open});ui.open=o}
