const CACHE='mi-musica-v20';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  // El documento principal va primero a la red: así la versión nueva se ve al primer intento.
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(r=>{
      if(r&&r.status===200){const copy=r.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy))}
      return r;
    }).catch(()=>caches.match('./index.html').then(hit=>hit||caches.match('./')).then(hit=>hit||new Response('Sin conexión',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}}))));
    return;
  }
  // Iconos y manifiesto: caché inmediata y actualización en segundo plano.
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>{
    const net=fetch(req).then(r=>{
      if(r&&r.status===200){const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
      return r;
    }).catch(()=>hit);
    return hit||net;
  }));
});
