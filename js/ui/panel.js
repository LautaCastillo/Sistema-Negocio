/* ---------- Panel de ventas (solo dueño) ---------- */
const panelVentas={dias:7};

PANTALLAS.panel={
  cargar:u=>u.rol==='dueno'?nube.panel(panelVentas.dias):null,
  pintar(d){
    if(!d){$('#app').innerHTML=`<div class="card angosta"><h2>Panel</h2><p>Solo el dueño puede ver el panel.</p>${botonSalir}</div>`;return}
    const ganancia=d.vendido_con_costo-d.costo-d.comisiones;
    const barras=(filas,max)=>filas.map(([nombre,valor])=>`<div class="barra"><span>${esc(nombre)}</span><span class="pista"><i style="width:${max?valor/max*100:0}%"></i></span><span class="val">${money(valor/100,0)}</span></div>`).join('');
    const dia=f=>f.slice(8,10)+'/'+f.slice(5,7);
    const vacio='<p class="hint">Sin datos en este período.</p>';
    $('#app').innerHTML=`<div class="seg periodo" role="group" aria-label="Período">${[[1,'Hoy'],[7,'7 días'],[30,'30 días']].map(([n,t])=>`<button type="button" data-act="pDias" data-v="${n}" aria-pressed="${panelVentas.dias===n}">${t}</button>`).join('')}</div>
    <div class="kpis">
      <div class="card"><p class="hint">Vendido</p><div class="total">${pesos(d.total)}</div></div>
      <div class="card"><p class="hint">Ventas</p><div class="total">${d.cantidad}</div><p class="hint">${d.cantidad?'Promedio '+pesos(d.total/d.cantidad):''}</p></div>
      <div class="card"><p class="hint">Ganancia estimada</p><div class="total">${pesos(ganancia)}</div><p class="hint">Venta menos costo y comisiones, sin impuestos.${d.sin_costo?' No incluye '+d.sin_costo+' renglones vendidos sin costo cargado.':''}</p></div>
    </div>
    <div class="paneles">
      ${panelVentas.dias>1?`<section class="card ancho"><h2>Ventas por día</h2>${barras(d.por_dia.map(x=>[dia(x.dia),x.total]),Math.max(...d.por_dia.map(x=>x.total)))}</section>`:''}
      <section class="card"><h2>Por medio de pago</h2>${d.por_medio.length?barras(d.por_medio.map(x=>[x.nombre,x.total]),d.total):vacio}</section>
      <section class="card"><h2>Más vendidos</h2>${d.productos.length?`<table><tr><th>Producto</th><th class="n">Cantidad</th><th class="n">Vendido</th></tr>${d.productos.map(x=>`<tr><td>${esc(x.nombre)}</td><td class="n">${cant(x.cantidad,x.unidad)}</td><td class="n">${pesos(x.total)}</td></tr>`).join('')}</table>`:vacio}</section>
      <section class="card"><h2>Stock bajo</h2>${d.stock_bajo.length?`<table>${d.stock_bajo.map(x=>`<tr><td>${esc(x.nombre)}</td><td class="n"><span class="alerta">${cant(x.stock,x.unidad)}</span></td></tr>`).join('')}</table>`:'<p class="hint">Nada por reponer.</p>'}</section>
    </div>${botonSalir}`;
  }
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="pDias"]'); if(!b) return;
  panelVentas.dias=Number(b.dataset.v); renderProtegida();
});
