/* ---------- Lector de códigos con la cámara ----------
   Solo en navegadores con BarcodeDetector (Chrome en Android) y con la app servida por https.
   Un lector USB no necesita nada de esto: escribe el código en el buscador y manda Enter. */
const hayCamara=()=>FEATURES.codigoBarras&&'BarcodeDetector' in window&&window.isSecureContext&&!!navigator.mediaDevices;
const botonEscanear=destino=>hayCamara()?`<button type="button" class="btn ghost small" data-act="escanear" data-v="${destino}">Escanear</button>`:'';
async function escanear(destino){
  let camara;
  try{camara=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}
  catch(e){return alert('No se pudo abrir la cámara. Revisá el permiso del navegador.')}
  const d=document.createElement('dialog');
  d.innerHTML='<video playsinline muted style="width:100%;border-radius:12px"></video><p class="hint">Apuntá al código de barras.</p><button type="button" class="btn ghost full">Cancelar</button>';
  document.body.append(d);
  const video=d.querySelector('video'), detector=new BarcodeDetector();
  let abierto=true;
  const cerrar=()=>{abierto=false;camara.getTracks().forEach(t=>t.stop());d.remove()};
  d.querySelector('button').onclick=cerrar; d.addEventListener('close',cerrar);
  video.srcObject=camara; d.showModal(); await video.play().catch(()=>{});
  while(abierto){
    const [codigo]=await detector.detect(video).catch(()=>[]);
    if(codigo&&abierto){
      cerrar();
      const campo=document.getElementById(destino); if(!campo) return;
      campo.value=codigo.rawValue; campo.dispatchEvent(new Event('input',{bubbles:true}));
      if(destino==='vBuscar') campo.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      return;
    }
    await new Promise(r=>setTimeout(r,200));
  }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="escanear"]'); if(b) escanear(b.dataset.v)});
