const CACHE='mi-musica-v34';
const FILES=['./','./index.html','./styles.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./js/icons.js','./js/core.js','./js/library.js','./js/player.js','./js/visuals.js','./js/effects.js','./js/ui.js','./js/extras.js','./js/about.js','./js/init.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
const SHARE='mm-share';
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!==SHARE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function handleShare(req){try{const form=await req.formData(),files=[];for(const[,v]of form.entries()){if(v&&typeof v==='object'&&typeof v.size==='number'&&v.size>0&&v.name)files.push(v)}
  const cache=await caches.open(SHARE);for(const k of await cache.keys())await cache.delete(k);const meta=[];
  for(let i=0;i<files.length;i++){const f=files[i],key='./__share/'+i;meta.push({name:f.name,type:f.type||'',key});await cache.put(new Request(new URL(key,self.location.href)),new Response(f,{headers:{'Content-Type':f.type||'application/octet-stream'}}))}
  await cache.put(new Request(new URL('./__share/meta',self.location.href)),new Response(JSON.stringify(meta),{headers:{'Content-Type':'application/json'}}));
  return Response.redirect(new URL('./index.html?shared=1',self.location.href),303)}catch(e){return Response.redirect(new URL('./index.html',self.location.href),303)}}
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method==='POST'&&url.origin===self.location.origin&&url.pathname.endsWith('/share-target')){e.respondWith(handleShare(req));return}
  if(req.method!=='GET')return;
  if(url.origin!==self.location.origin)return;
  // Red primero para que cualquier cambio se vea al primer intento; si no hay red, caché.
  e.respondWith(fetch(req).then(r=>{
    if(r&&r.status===200){const copy=r.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
    return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('./index.html').then(h=>h||caches.match('./')):null)).then(hit=>hit||new Response('Sin conexión',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}}))));
});
