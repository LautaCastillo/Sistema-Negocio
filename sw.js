// Primero la red (para recibir los cambios); si no hay, lo guardado. Los datos de Supabase no pasan por acá.
const CACHE='kiosco-v1';
const ARCHIVOS=['./', 'index.html', 'manifest.webmanifest', 'img/logo.svg', 'img/icono-192.png', 'css/base.css', 'css/componentes.css', 'css/calculadora.css', 'css/ventas.css', 'css/inicio.css', 'js/config/features.js', 'js/config/valores.js', 'js/config/supabase.js', 'js/core/calculo.js', 'js/core/formato.js', 'js/core/turno.js', 'js/core/venta.js', 'js/core/stock.js', 'js/core/inicio.js', 'js/core/caja.js', 'js/core/extras.js', 'js/core/cola.js', 'js/datos/almacenamiento.js', 'js/datos/nube.js', 'js/ui/estado.js', 'js/ui/calculadora.js', 'js/ui/lista.js', 'js/ui/configuracion.js', 'js/ui/sesion.js', 'js/ui/venta.js', 'js/ui/caja.js', 'js/ui/stock.js', 'js/ui/panel.js', 'js/ui/inicio.js', 'js/ui/historial.js', 'js/ui/fiado.js', 'js/ui/escaner.js', 'js/pwa.js', 'js/app.js', 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ARCHIVOS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||(u.origin!==location.origin&&u.hostname!=='cdn.jsdelivr.net')) return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copia=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copia))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
