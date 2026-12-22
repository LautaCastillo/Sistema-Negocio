/* ---------- Historial de cierres y arqueos (solo dueño) ---------- */
PANTALLAS.cierres={
  cargar:u=>u.rol==='dueno'?nube.historial():null,
  pintar(turnos){
    if(!turnos){$('#app').innerHTML=`<div class="card angosta"><h2>Cierres</h2><p>Solo el dueño puede ver el historial.</p>${botonSalir}</div>`;return}
    const cuando=f=>new Date(f).toLocaleString('es-AR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
    const resumen=t=>{
      if(t.automatico) return '<span class="alerta">Se cerró solo</span>';
      const dif=t.medios.reduce((s,m)=>s+(m.diferencia||0),0);
      return `<span class="${dif?'bad':'ok'}">${conSigno(dif)}</span>`;
    };
    $('#app').innerHTML=`<h2>Cierres de turno</h2>${turnos.length?turnos.map(t=>`<details>
      <summary><span class="cierre"><span>${esc(cuando(t.abierto_en))}<small>${esc(t.abierto_por)} · ${t.ventas} ${t.ventas===1?'venta':'ventas'} · ${pesos(t.total)}</small></span>${resumen(t)}</span></summary>
      <div class="body"><p class="hint">Cerrado el ${esc(cuando(t.cerrado_en))}${t.cerrado_por?' por '+esc(t.cerrado_por):''}. Fondo inicial ${pesos(t.fondo_inicial)}.</p>
        <table><tr><th>Medio</th><th class="n">Esperado</th><th class="n">Contado</th></tr>${t.medios.map(m=>`<tr><td>${esc(m.nombre)}${m.diferencia?`<br><span class="hint">${conSigno(m.diferencia)}</span>`:''}</td><td class="n">${pesos(m.esperado)}</td><td class="n">${m.contado==null?'—':pesos(m.contado)}</td></tr>`).join('')}</table>
        ${t.salidas.length?`<h3>Salidas</h3><table>${t.salidas.map(s=>`<tr><td>${esc(s.motivo)}</td><td class="n">${pesos(s.importe)}</td></tr>`).join('')}</table>`:''}</div></details>`).join(''):'<p class="hint">Todavía no hay turnos cerrados.</p>'}${botonSalir}`;
  }
};
