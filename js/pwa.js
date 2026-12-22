// Instalable y con los archivos guardados para abrir sin internet. Solo funciona publicada por https (no con doble clic).
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
