// Único archivo que toca localStorage. Al pasar a una base de datos se reemplaza este.
const KEY='calc_precios_cfg_v1', LKEY='calc_precios_lista_v1';
const mem={};
function sget(k){try{return localStorage.getItem(k)}catch(e){return mem[k]??null}}
function sset(k,v){try{localStorage.setItem(k,v)}catch(e){mem[k]=v}}
function merge(d,s){
  if(Array.isArray(d)) return Array.isArray(s)&&s.length?s:d;
  if(d&&typeof d==='object'){const o={};for(const k in d)o[k]=merge(d[k],s&&s[k]);return o}
  return s===undefined||s===null?d:s;
}
function loadCfg(){try{return merge(DEFAULTS,JSON.parse(sget(KEY)||'null'))}catch(e){return merge(DEFAULTS,null)}}
function loadLista(){try{const l=JSON.parse(sget(LKEY)||'[]');return Array.isArray(l)?l:[]}catch(e){return[]}}
let cfg=loadCfg(), lista=loadLista();
const saveCfg=()=>sset(KEY,JSON.stringify(cfg));
const saveLista=()=>sset(LKEY,JSON.stringify(lista));
// Copia de lo último que se cargó, para vender sin conexión, y ventas pendientes de subir.
function leerCopia(clave){try{return JSON.parse(sget('kg_'+clave)||'null')}catch(e){return null}}
function guardarCopia(clave,valor){sset('kg_'+clave,JSON.stringify(valor))}
const leerCola=()=>leerCopia('cola')||[];
const guardarCola=c=>guardarCopia('cola',c);
