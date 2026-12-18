const CACHE='mi-musica-v22';
const FILES=['./','./index.html','./styles.css','./app.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // Red primero para que cualquier cambio se vea al primer intento; si no hay red, caché.
  e.respondWith(fetch(req).then(r=>{
    if(r&&r.status===200){const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
    return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('./index.html').then(h=>h||caches.match('./')):null)).then(hit=>hit||new Response('Sin conexión',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}}))));
});
