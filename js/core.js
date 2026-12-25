const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
/* Créditos y comunidad: cambia aquí el nombre cuando quieras */
const APP_AUTHOR='David',APP_COMMUNITY='DFCC',APP_COMMUNITY_NOTE='Nombre provisional de la comunidad',APP_VER='v34';
let A=new Audio(),B=new Audio();A.volume=.8;B.volume=.8;A.preload='auto';B.preload='auto';let volume=.8,muted=false,vidOn=false;
let chainIn=null,deckGains=new WeakMap(),xf={active:false,nextId:null,old:null,new:null,timer:0},xfToken=0,radioMode=false;
let tracks=[],by={},cur=null,ids=[],shuf=false,rep=0,view='songs',open=null,grp=null,sortM='add',lists={},favs=new Set(),meta={},eqv=[0,0,0,0,0],db,cov={},covInfo={},covLoad={},playToken=0,ctx,filt=[],an,fd,stopEnd=false,sleepT,raf=0,q='',from='Canciones',qT=0,seekHold=false,sleepSel='0';
let vsyncT=0,geomCache=null,lastSc='',lastB='',prevSpec=new Uint8Array(64),fluxSlow=0,fluxPeak=0,lastFrameT=0,bassPeak=0,midPeak=0,bpmEst=0,lastBeatIv=0;
let videos=[],vby={},vcur=null;
let lyPlain=[];
let smartCfg=[],fxTpl={},fxBypass=false,listen={},listenT=0,lastListenAt=0,vthumbCache={};
let appReady=false,pendingAudio=[],pendingVideo=[],dbQueue=[];
let readyResolve;const appReadyPromise=new Promise(r=>{readyResolve=r});
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const clean=n=>n.replace(/\.[^.]+$/,'').replace(/_+/g,' ').trim();
const fmt=t=>{if(!isFinite(t))return'0:00';const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=String(Math.floor(t%60)).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s};
function contrastInk(h){const s=String(h||'').replace('#','');if(s.length<6)return '#ffffff';const r=parseInt(s.slice(0,2),16),g=parseInt(s.slice(2,4),16),b=parseInt(s.slice(4,6),16);return (.299*r+.587*g+.114*b)/255>.62?'#0b0e16':'#ffffff'}
const nm=t=>(meta[t.id]||{}).n||t.name,hu=t=>(meta[t.id]||{}).h??hash(t.name),mm=t=>meta[t.id]||(meta[t.id]={});
/* URL perezosa: los blobs se quedan en IndexedDB y la URL se crea solo al usarlos */
function trackObj(o){const t={id:o.id,name:o.name,fn:o.fn};const blob=o.blob||null;let u=o.url||'';t.size=blob?blob.size:(o.size||0);if(blob)t._b=blob;Object.defineProperty(t,'url',{enumerable:true,get(){if(!u&&t._b)u=URL.createObjectURL(t._b);return u||''}});t._revoke=()=>{if(u){try{URL.revokeObjectURL(u)}catch(e){}u=''}};return t}
const videoObj=trackObj;
function covObj(blob,type){let u='';const c={type,_b:blob};Object.defineProperty(c,'url',{enumerable:true,get(){if(!u&&c._b)u=URL.createObjectURL(c._b);return u||''}});c._revoke=()=>{if(u){try{URL.revokeObjectURL(u)}catch(e){}u=''}};return c}
function revokeCov(id){const c=cov[id];if(c&&c._revoke){try{c._revoke()}catch(e){}}}
const covType=id=>cov[id]?cov[id].type:covInfo[id];
const hasCov=id=>!!(cov[id]||covInfo[id]);
function setCov(id,blob,type){revokeCov(id);cov[id]=covObj(blob,type);covInfo[id]=type;delete covLoad[id]}
function putCover(id,blob,type){const b=blob&&blob.slice?blob.slice(0,blob.size,blob.type||type||''):blob;setCov(id,b,type);put('c',{id,blob:b,type});put('ci',{id,type})}
function delCover(id){revokeCov(id);delete cov[id];delete covInfo[id];delete covLoad[id];del('c',id);del('ci',id)}
async function loadCov(id){if(cov[id])return cov[id];if(!covInfo[id])return null;if(covLoad[id])return covLoad[id];covLoad[id]=(async()=>{try{const r=await getRec('c',id);if(r&&r.blob){const type=r.type||covInfo[id];cov[id]=covObj(r.blob,type);covInfo[id]=type;return cov[id]}}catch(e){}return null})();return covLoad[id]}
async function loadTrackBlob(t){if(!t)return null;if(t._b)return t._b;const r=await getRec('t',t.id);if(r&&r.blob){t._b=r.blob;t.size=r.blob.size;return t._b}return null}
function putTrack(t,blob){const b=blob&&blob.slice?blob.slice(0,blob.size,blob.type||''):blob;put('t',{id:t.id,name:t.name,blob:b,fn:t.fn});put('i',{id:t.id,name:t.name,size:b.size,fn:t.fn||''})}
function delTrack(id){del('t',id);del('i',id)}
let saveWarned=0,metaDirty=false,metaT=0,quotaWarned=false,dbError=false;
function warnSave(msg){const n=Date.now();if(n-saveWarned<15000)return;saveWarned=n;toast(msg,7000)}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){warnSave('No se pudo guardar: el almacenamiento del navegador está lleno. Exporta una copia y libera espacio.');return false}}
function saveMetaNow(){if(!db){appReadyPromise.then(()=>{if(metaDirty)saveMetaNow()});return}metaDirty=false;clearTimeout(metaT);try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put({k:'meta',v:meta});tx.onerror=tx.onabort=()=>warnSave('No se pudo guardar la personalización: el almacenamiento está lleno. Exporta una copia y libera espacio.')}catch(e){warnSave('No se pudo guardar la personalización.')}}
function saveMeta(){metaDirty=true;clearTimeout(metaT);metaT=setTimeout(saveMetaNow,250)}
function saveListenNow(){clearTimeout(listenT);try{localStorage.setItem('mm-listen',JSON.stringify(listen))}catch(e){}}
function saveListen(){clearTimeout(listenT);listenT=setTimeout(saveListenNow,2500)}
const sv=()=>{const okP=lsSet('mm-prefs',JSON.stringify({favs:[...favs],favT,lists:Object.fromEntries(Object.entries(lists).filter(([k])=>k[0]!=='◆')),lic,tags,tpl,plays,rec,fade,eq:eqv,sort:sortM,spd:gspd,shuffle:shuf,repeat:rep,radio:radioMode,smart:smartCfg,fxt:fxTpl,theme:document.documentElement.dataset.theme||''}));const okQ=lsSet('mm-queue',JSON.stringify(ids));saveMeta();return okP&&okQ};
async function checkQuota(){try{if(!navigator.storage||!navigator.storage.estimate)return;const {usage,quota}=await navigator.storage.estimate();if(quota&&usage/quota>.85&&!quotaWarned){quotaWarned=true;toast('Queda poco espacio ('+Math.round(usage/quota*100)+'% usado). Exporta una copia y borra canciones que no uses.',8000)}}catch(e){}}
function showStorageError(){dbError=true;const b=$('#bkb');if(b){$('#bkt').textContent='Aviso: no se pudo abrir el almacenamiento del navegador. Puedes escuchar música, pero las canciones y ajustes nuevos no se guardarán al cerrar la app. Revisa el espacio libre o si estás en modo privado.';const e=$('#bke'),x=$('#bkx');if(e)e.hidden=true;if(x){x.textContent='Entendido';x.onclick=()=>{b.hidden=true}}b.hidden=false}toast('Almacenamiento no disponible: los cambios no se guardarán.',9000)}

/* Almacenamiento (IndexedDB): t = canciones, c = portadas, i = índice de canciones, ci = índice de portadas, kv = personalización y letras */
const idb=()=>new Promise(r=>{try{const o=indexedDB.open('mi-musica',5);o.onupgradeneeded=()=>{const d=o.result;['t','c','i','ci','v'].forEach(n=>d.objectStoreNames.contains(n)||d.createObjectStore(n,{keyPath:'id'}));d.objectStoreNames.contains('kv')||d.createObjectStore('kv',{keyPath:'k'})};o.onsuccess=()=>{db=o.result;db.onversionchange=()=>{try{db.close()}catch(e){}};flushDbQueue();r(true)};o.onerror=()=>{dbError=true;r(false)};o.onblocked=()=>{toast('Cierra otras pestañas de la app para actualizar el almacenamiento.',6000)}}catch(e){dbError=true;r(false)}});
const os=(s,m)=>db.transaction(s,m||'readonly').objectStore(s);
const all=s=>new Promise(r=>{try{const g=os(s).getAll();g.onsuccess=()=>r(g.result||[]);g.onerror=()=>r([])}catch(e){r([])}});
const kvGet=k=>new Promise(r=>{try{const q=os('kv').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}});
const getRec=(st,id)=>new Promise(r=>{try{const q=os(st).get(id);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}});
function _put(s,o){const st=os(s,'readwrite');st.put(o);st.transaction.onerror=st.transaction.onabort=()=>warnSave('No se pudo guardar en el dispositivo: puede que falte espacio. Exporta una copia y libera espacio.')}
function _del(s,id){os(s,'readwrite').delete(id)}
const put=(s,o)=>{if(!db){dbQueue.push(['put',s,o]);return}try{_put(s,o)}catch(e){warnSave('No se pudo guardar en el dispositivo.')}};
const del=(s,id)=>{if(!db){dbQueue.push(['del',s,id]);return}try{_del(s,id)}catch(e){}};
function flushDbQueue(){while(db&&dbQueue.length){const[m,s,o]=dbQueue.shift();try{if(m==='put')_put(s,o);else _del(s,o)}catch(e){warnSave('No se pudo guardar en el dispositivo.')}}}
addEventListener('pagehide',()=>{if(metaDirty)saveMetaNow();saveListenNow()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(metaDirty)saveMetaNow();saveListenNow()}});
