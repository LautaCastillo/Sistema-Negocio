// Sube en orden las ventas guardadas sin conexión. Las que la base rechaza (P0001) quedan con su motivo;
// ante una falla de red se corta y se reintenta más tarde. Reintentar no duplica: el id no cambia.
async function sincronizar(cola,enviar){
  const quedan=[]; let subidas=0;
  for(let k=0;k<cola.length;k++){
    try{await enviar(cola[k]);subidas++}
    catch(e){
      if(e.code!=='P0001'){quedan.push(...cola.slice(k));break}
      quedan.push({...cola[k],error:e.message});
    }
  }
  return {cola:quedan,subidas};
}
if(typeof module!=='undefined') module.exports={sincronizar};
