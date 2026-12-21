const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseNum(v){
  let s=String(v??'').replace(/[\s$]/g,'');
  if(!s) return NaN;
  if(s.includes(',')) s=s.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(s)) s=s.replace(/\./g,'');
  const n=Number(s);
  return Number.isFinite(n)?n:NaN;
}
const numStr=n=>String(n).replace('.',',');
const money=(n,d=0)=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',minimumFractionDigits:d,maximumFractionDigits:d}).format(n);
const pc=(n,d=1)=>new Intl.NumberFormat('es-AR',{maximumFractionDigits:d}).format(n)+'%';
const activos=()=>cfg.medios.filter(m=>m.on);
const diasTxt=d=>d===0?'al instante':(d===1?'1 día':d+' días');
const fmtP=(g,u)=>g>=1000?numStr(+(g/1000).toFixed(3))+(u==='l'?' l':' kg'):numStr(+(+g).toFixed(2))+(u==='l'?' ml':' g');
