const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
let A=new Audio(),B=new Audio();A.volume=.8;B.volume=.8;A.preload='auto';B.preload='auto';let volume=.8,muted=false;
let chainIn=null,deckGains=new WeakMap(),xf={active:false,nextId:null,old:null,new:null,timer:0},xfToken=0,radioMode=false;
let tracks=[],by={},cur=null,ids=[],shuf=false,rep=0,view='songs',open=null,grp=null,sortM='add',lists={},favs=new Set(),meta={},eqv=[0,0,0,0,0],db,cov={},covInfo={},covLoad={},playToken=0,ctx,filt=[],an,fd,stopEnd=false,sleepT,raf=0,q='',from='Canciones',qT=0,seekHold=false,sleepSel='0';
let vsyncT=0,geomCache=null,lastSc='',lastB='',prevSpec=new Uint8Array(64),fluxSlow=0,fluxPeak=0,lastFrameT=0,bassPeak=0,midPeak=0,bpmEst=0,lastBeatIv=0;
let videos=[],vby={},vcur=null;
let lyPlain=[];
let smartCfg=[],fxTpl={},fxBypass=false,listen={},listenT=0,lastListenAt=0,vthumbCache={};
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const clean=n=>n.replace(/\.[^.]+$/,'').replace(/_+/g,' ').trim();
const fmt=t=>{if(!isFinite(t))return'0:00';const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=String(Math.floor(t%60)).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s};
const nm=t=>(meta[t.id]||{}).n||t.name,hu=t=>(meta[t.id]||{}).h??hash(t.name),mm=t=>meta[t.id]||(meta[t.id]={});
/* URL perezosa: los blobs se quedan en IndexedDB y la URL se crea solo al usarlos */
function trackObj(o){const t={id:o.id,name:o.name,fn:o.fn};const blob=o.blob||null;let u=o.url||'';t.size=blob?blob.size:(o.size||0);if(blob)t._b=blob;Object.defineProperty(t,'url',{enumerable:true,get(){if(!u&&t._b)u=URL.createObjectURL(t._b);return u||''}});t._revoke=()=>{if(u){try{URL.revokeObjectURL(u)}catch(e){}u=''}};return t}
const videoObj=trackObj;
function covObj(blob,type){let u='';const c={type,_b:blob};Object.defineProperty(c,'url',{enumerable:true,get(){if(!u&&c._b)u=URL.createObjectURL(c._b);return u||''}});c._revoke=()=>{if(u){try{URL.revokeObjectURL(u)}catch(e){}u=''}};return c}
function revokeCov(id){const c=cov[id];if(c&&c._revoke){try{c._revoke()}catch(e){}}}
const covType=id=>cov[id]?cov[id].type:covInfo[id];
const hasCov=id=>!!(cov[id]||covInfo[id]);
function setCov(id,blob,type){revokeCov(id);cov[id]=covObj(blob,type);covInfo[id]=type;delete covLoad[id]}
function putCover(id,blob,type){setCov(id,blob,type);put('c',{id,blob,type});put('ci',{id,type})}
function delCover(id){revokeCov(id);delete cov[id];delete covInfo[id];delete covLoad[id];del('c',id);del('ci',id)}
async function loadCov(id){if(cov[id])return cov[id];if(!covInfo[id])return null;if(covLoad[id])return covLoad[id];covLoad[id]=(async()=>{try{const r=await getRec('c',id);if(r&&r.blob){const type=r.type||covInfo[id];cov[id]=covObj(r.blob,type);covInfo[id]=type;return cov[id]}}catch(e){}return null})();return covLoad[id]}
async function loadTrackBlob(t){if(!t)return null;if(t._b)return t._b;const r=await getRec('t',t.id);if(r&&r.blob){t._b=r.blob;t.size=r.blob.size;return t._b}return null}
function putTrack(t,blob){put('t',{id:t.id,name:t.name,blob,fn:t.fn});put('i',{id:t.id,name:t.name,size:blob.size,fn:t.fn||''})}
function delTrack(id){del('t',id);del('i',id)}
let saveWarned=0,metaDirty=false,metaT=0,quotaWarned=false,dbError=false;
function warnSave(msg){const n=Date.now();if(n-saveWarned<15000)return;saveWarned=n;toast(msg,7000)}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){warnSave('No se pudo guardar: el almacenamiento del navegador está lleno. Exporta una copia y libera espacio.');return false}}
function saveMetaNow(){if(!db)return;metaDirty=false;clearTimeout(metaT);try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put({k:'meta',v:meta});tx.onerror=tx.onabort=()=>warnSave('No se pudo guardar la personalización: el almacenamiento está lleno. Exporta una copia y libera espacio.')}catch(e){warnSave('No se pudo guardar la personalización.')}}
function saveMeta(){metaDirty=true;clearTimeout(metaT);metaT=setTimeout(saveMetaNow,250)}
function saveListenNow(){clearTimeout(listenT);try{localStorage.setItem('mm-listen',JSON.stringify(listen))}catch(e){}}
function saveListen(){clearTimeout(listenT);listenT=setTimeout(saveListenNow,2500)}
const sv=()=>{const okP=lsSet('mm-prefs',JSON.stringify({favs:[...favs],favT,lists:Object.fromEntries(Object.entries(lists).filter(([k])=>k[0]!=='◆')),lic,tags,tpl,plays,rec,fade,eq:eqv,sort:sortM,spd:gspd,shuffle:shuf,repeat:rep,radio:radioMode,smart:smartCfg,fxt:fxTpl,theme:document.documentElement.dataset.theme||''}));const okQ=lsSet('mm-queue',JSON.stringify(ids));saveMeta();return okP&&okQ};
async function checkQuota(){try{if(!navigator.storage||!navigator.storage.estimate)return;const {usage,quota}=await navigator.storage.estimate();if(quota&&usage/quota>.85&&!quotaWarned){quotaWarned=true;toast('Queda poco espacio ('+Math.round(usage/quota*100)+'% usado). Exporta una copia y borra canciones que no uses.',8000)}}catch(e){}}
function showStorageError(){dbError=true;const b=$('#bkb');if(b){$('#bkt').textContent='⚠ No se pudo abrir el almacenamiento del navegador. Puedes escuchar música, pero las canciones y ajustes nuevos no se guardarán al cerrar la app. Revisa el espacio libre o si estás en modo privado.';const e=$('#bke'),x=$('#bkx');if(e)e.hidden=true;if(x){x.textContent='Entendido';x.onclick=()=>{b.hidden=true}}b.hidden=false}toast('Almacenamiento no disponible: los cambios no se guardarán.',9000)}

/* Almacenamiento (IndexedDB): t = canciones, c = portadas, i = índice de canciones, ci = índice de portadas, kv = personalización y letras */
const idb=()=>new Promise(r=>{try{const o=indexedDB.open('mi-musica',5);o.onupgradeneeded=()=>{const d=o.result;['t','c','i','ci','v'].forEach(n=>d.objectStoreNames.contains(n)||d.createObjectStore(n,{keyPath:'id'}));d.objectStoreNames.contains('kv')||d.createObjectStore('kv',{keyPath:'k'})};o.onsuccess=()=>{db=o.result;db.onversionchange=()=>{try{db.close()}catch(e){}};r(true)};o.onerror=()=>{dbError=true;r(false)};o.onblocked=()=>{toast('Cierra otras pestañas de la app para actualizar el almacenamiento.',6000)}}catch(e){dbError=true;r(false)}});
const os=(s,m)=>db.transaction(s,m||'readonly').objectStore(s);
const all=s=>new Promise(r=>{try{const g=os(s).getAll();g.onsuccess=()=>r(g.result||[]);g.onerror=()=>r([])}catch(e){r([])}});
const kvGet=k=>new Promise(r=>{try{const q=os('kv').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}});
const getRec=(st,id)=>new Promise(r=>{try{const q=os(st).get(id);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)}catch(e){r(null)}});
const put=(s,o)=>{try{const st=os(s,'readwrite');st.put(o);st.transaction.onerror=st.transaction.onabort=()=>warnSave('No se pudo guardar en el dispositivo: puede que falte espacio. Exporta una copia y libera espacio.')}catch(e){warnSave('No se pudo guardar en el dispositivo.')}};
const del=(s,id)=>{try{os(s,'readwrite').delete(id)}catch(e){}};
addEventListener('pagehide',()=>{if(metaDirty)saveMetaNow();saveListenNow()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(metaDirty)saveMetaNow();saveListenNow()}});

/* Elementos visuales */
function media(t,small){return mk(cov[t.id],small)}
function mk(c,small){if(!c)return null;if(c.type==='video'&&small)return null;const v=c.type==='video',e=document.createElement(v?'video':'img');e.src=c.url+(v&&small?'#t=0.1':'');if(v){e.muted=true;e.defaultMuted=true;e.loop=true;e.playsInline=true;e.setAttribute('muted','');e.setAttribute('loop','');e.setAttribute('playsinline','');e.setAttribute('webkit-playsinline','');if(small)e.preload='metadata';else{e.autoplay=true;e.preload='auto';e.controls=false;e.disablePictureInPicture=true}const re=()=>{clearTimeout(vsyncT);vsyncT=setTimeout(vsync,120)};['pause','stalled','suspend','ended','loadeddata','canplay'].forEach(ev=>e.addEventListener(ev,re))}else{e.alt='';e.decoding='async';e.draggable=false}return e}
function art(t){const d=el('div','art');d.style.setProperty('--h',hu(t));const tid=t.id,th='th-'+tid,mt=covType(tid),tt=covType(th),cid=mt==='image'?tid:tt==='image'?th:null;if(!cid){d.textContent='♪';return d}
  const c=cov[cid];if(!c){d.classList.add('ld');d.textContent='♪';loadCov(cid).then(x=>{if(x)onCovLoaded(cid)});return d}
  const m=mk(c,true);if(m){if(m.tagName==='IMG')m.loading='lazy';d.appendChild(m)}else d.textContent='♪';return d}
function onCovLoaded(id){const isBg=id.startsWith('bg-'),isTh=id.startsWith('th-');const tid=(isBg||isTh)?id.slice(3):id;if(!by[tid])return;updateCard(tid);if(cur===tid){if(isBg){if((meta[tid]||{}).b==='media')skin(false)}else skin(true);mini()}}
function prefetchCovs(id){['','bg-','th-'].forEach(p=>{const k=p+id;if(covInfo[k]&&!cov[k])loadCov(k).then(c=>{if(c)onCovLoaded(k)})})}
const grpVal=(kind,t)=>{const m=meta[t.id]||{};if(kind==='albums')return m.al||'Sin álbum';if(m.ar)return m.ar;const p=splitName(t);return p?p[1].trim():'Sin artista'};
function groupMap(kind){const mp=new Map;tracks.forEach(t=>{const k=grpVal(kind,t);if(!mp.has(k))mp.set(k,[]);mp.get(k).push(t)});return [...mp.entries()].sort((a,b)=>a[0].localeCompare(b[0],'es'))}
const shown=()=>tracks.filter(t=>(view==='favs'?favs.has(t.id):view==='lists'&&open?(lists[open]||[]).includes(t.id):(view==='albums'||view==='artists')?(!grp||grpVal(view,t)===grp):true)&&(!q||hay(t,q))&&(!dupOnly||dupIds.has(t.id))&&(!tagF.size||((meta[t.id]||{}).tg||[]).some(x=>tagF.has(x))));
const cmp={top:(a,b)=>(plays[b.id]||0)-(plays[a.id]||0),rec:(a,b)=>(rec[b.id]||0)-(rec[a.id]||0),add:(a,b)=>parseInt(a.id)-parseInt(b.id),az:(a,b)=>nm(a).localeCompare(nm(b),'es'),za:(a,b)=>nm(b).localeCompare(nm(a),'es')};

function card(t){const c=el('div','card'+(t.id===cur?' cur':'')+(selS.has(t.id)?' sl':''));c.dataset.id=t.id;{const a=art(t);a.appendChild(el('span','eqb','<i></i><i></i><i></i>'));c.appendChild(a)}if(dupIds.has(t.id))c.appendChild(el('span','bdg','Duplicada'));const n=el('div','cn');n.textContent=nm(t)+((meta[t.id]||{}).ar?' · '+meta[t.id].ar:'');{const tg=(meta[t.id]||{}).tg||[];if(tg.length){const d=el('span','tgd');tg.slice(0,4).forEach(x=>{const i=el('i');i.style.background=tags[x]||'#888';d.appendChild(i)});n.appendChild(d)}}c.appendChild(n);
  const f=favs.has(t.id);c.appendChild(el('div','cb',"<button class='fv"+(f?' on':'')+"' aria-label='Favorita'>"+HEART+"</button><button class='pl' aria-label='Más opciones'>"+MORE+"</button>"));
  c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label',n.textContent);c.onkeydown=e=>{if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();c.click()}};
  c.onclick=e=>{if(c.dataset.sw)return;if(sel){selS.has(t.id)?selS.delete(t.id):selS.add(t.id);c.classList.toggle('sl',selS.has(t.id));selCount();return}const x=e.target.closest('button');if(!x)return play(t.id,shown().map(s=>s.id),true);
    if(x.classList.contains('fv')){toggleFav(t.id,x)}
    else if(x.classList.contains('pl'))menu(t.id,x);
    else if(view==='lists'&&open){lists[open]=lists[open].filter(i=>i!==t.id);sv();drawGrid()}
    else if(confirm('¿Quitar esta canción de tu biblioteca?'))rm(t)};
  return c}
function rm(t){delTrack(t.id);['','bg-','th-'].forEach(p=>delCover(p+t.id));favs.delete(t.id);delete meta[t.id];for(const k in lists)lists[k]=lists[k].filter(x=>x!==t.id);
  tracks=tracks.filter(x=>x!==t);delete by[t.id];ids=ids.filter(x=>x!==t.id);if(cur===t.id){pauseAll();A.removeAttribute('src');cur=null;skin(true)}if(t._revoke)t._revoke();sv();drawGrid();mini();badges()}
function drawGrid(){const g=$('#grid');if(!g)return;calcDups();sortT();g.innerHTML='';const l=shown();if(view==='lists'&&open)return listRows(g,l);if(view==='favs')l.sort(favCmp);if(dupOnly)l.sort((x,y)=>nk(x.name).localeCompare(nk(y.name)));
  if(!l.length){g.className='';g.innerHTML=tracks.length?(view==='favs'?"<div class='empty'><div class='bigh'>"+HEART+"</div><b>Aún no tienes favoritas</b>Toca el corazón de una canción para guardarla aquí.</div>":"<div class='empty'>Nada por aquí todavía.</div>"):"<div class='empty'><b>Tu biblioteca está vacía</b>Pulsa “+ Añadir” y elige varias canciones de tu celular a la vez.</div>";return}
  g.className=vmode==='list'?'rows':'grid';chunkFill(g,l,0);const c=$('#cnt');if(c)c.textContent=l.length+' canciones'}
const sortT=()=>tracks.sort(cmp[sortM]||cmp.add);

function groupCard(kind,name,ts){const c=el('div','gcard');c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label',name+', '+ts.length+(ts.length===1?' canción':' canciones'));
  const g=el('div','gart');ts.slice(0,4).forEach(t=>{const a=art(t);a.appendChild(el('span','eqb','<i></i><i></i><i></i>'));g.appendChild(a)});c.appendChild(g);
  const n=el('div','gname');n.textContent=name;const s=el('div','gsub');s.textContent=ts.length+(ts.length===1?' canción':' canciones')+(kind==='albums'?' · '+grpVal('artists',ts[0]):'');c.append(n,s);
  const go=()=>{grp=name;q='';render()};c.onclick=go;c.onkeydown=e=>{if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go()}};return c}
function render(){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.v===view));badges();const m=$('#main');m.innerHTML='';m.classList.toggle('sel',sel);
  if(view==='set')return settings(m);
  if(view==='videos')return renderVideos(m);
  if((view==='albums'||view==='artists')&&!grp){const gs=groupMap(view);const h=el('h3','',view==='albums'?'Álbumes':'Artistas');m.appendChild(h);if(!gs.length){m.appendChild(el('div','empty',"<b>Tu biblioteca está vacía</b>Añade canciones para verlas por "+(view==='albums'?'álbum':'artista')+"."));return}const w=el('div','gwrap');gs.forEach(([name,ts])=>w.appendChild(groupCard(view,name,ts)));m.appendChild(w);return}
  if(view==='lists'&&!open){const b=el('div','bar',"<input class='in' id='nl' placeholder='Nueva lista' aria-label='Nombre de la lista'><button class='btn m' id='mk'>Crear</button>");m.appendChild(b);
    b.querySelector('#mk').onclick=()=>{const n=$('#nl').value.trim();if(n&&!lists[n]){lists[n]=[];sv();render()}};
    const im3u=el('button','btn','Importar M3U'),nw=el('button','btn','Lista inteligente');b.append(im3u,nw);const fi=el('input');fi.type='file';fi.id='m3uFile';fi.accept='.m3u,.m3u8,audio/x-mpegurl';fi.hidden=true;im3u.onclick=()=>fi.click();fi.onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)importM3U(f)};m.appendChild(fi);
    const sf=el('div','smart-form');sf.id='smartForm';sf.hidden=true;
    const sName=el('input','in');sName.id='smName';sName.placeholder='Nombre de la lista inteligente';sName.setAttribute('aria-label','Nombre de la lista inteligente');
    const sRate=el('select','sel',"<option value='0'>Cualquier valoración</option><option value='4'>4★ o más</option><option value='5'>Solo 5★</option>");sRate.id='smRate';
    const sTag=el('select','sel',"<option value=''>Cualquier etiqueta</option>"+Object.keys(tags).map(t=>"<option value='"+esc(t)+"'>"+esc(t)+"</option>").join(''));sTag.id='smTag';
    const sArt=el('input','in');sArt.id='smArtist';sArt.placeholder='Artista contiene';const sAlb=el('input','in');sAlb.id='smAlbum';sAlb.placeholder='Álbum contiene';
    const sPlays=el('select','sel',"<option value='0'>Cualquier reproducciones</option><option value='1'>Al menos 1</option><option value='5'>Al menos 5</option><option value='10'>Al menos 10</option>");sPlays.id='smPlays';
    const sFav=el('label','',"<input type='checkbox' id='smFav'> Solo favoritas");const sBtn=el('button','btn m','Crear lista inteligente');
    sBtn.onclick=()=>{const n=sName.value.trim();if(!n)return toast('Escribe un nombre');smartCfg.push({id:Date.now().toString(36),name:n,rate:+sRate.value||0,tag:sTag.value,artist:sArt.value.trim(),album:sAlb.value.trim(),minPlays:+sPlays.value||0,fav:sFav.querySelector('input').checked});sv();render()};
    sf.append(sName,sRate,sTag,sArt,sAlb,sPlays,sFav,sBtn);m.appendChild(sf);nw.onclick=()=>{sf.hidden=!sf.hidden};
    const ks=ulists();if(!ks.length)m.appendChild(el('div','empty',"<b>Sin listas</b>Crea una y añade canciones con el botón ＋ de cada tarjeta."));
    smartSection(m);if(ks.length)m.appendChild(el('h3','','Tus listas'));ks.forEach(n=>m.appendChild(listCard(n)));return}
  const b=el('div','bar');if(view==='favs')m.appendChild(favHero());
  if(view==='lists'){const bk=el('button','btn','← Listas');bk.onclick=()=>{open=null;q='';render()};const t=el('b');t.textContent=open;const d=el('button','btn','Borrar lista');d.onclick=()=>{if(confirm('¿Borrar esta lista?')){delete lists[open];open=null;sv();render()}};const mx=el('button','btn','Exportar M3U');mx.onclick=()=>exportM3U(open);b.append(bk,t,d,mx);m.appendChild(b);}
  if((view==='albums'||view==='artists')&&grp){const bk=el('button','btn','← '+(view==='albums'?'Álbumes':'Artistas'));bk.onclick=()=>{grp=null;q='';render()};const t=el('b');t.textContent=grp;b.append(bk,t);m.appendChild(b);}
  const b2=el('div','bar',"<input class='in' id='sq' type='search' placeholder='Buscar' aria-label='Buscar'><span id='cnt'></span>");b2.firstChild.value=q;b2.firstChild.oninput=e=>{q=e.target.value.toLowerCase();clearTimeout(qT);qT=setTimeout(drawGrid,120)};
  if(view==='songs'){const s=el('select','sel',"<option value='add'>Añadidas</option><option value='az'>A–Z</option><option value='za'>Z–A</option><option value='top'>Más escuchadas</option><option value='rec'>Recientes</option>");s.value=sortM;s.onchange=e=>{sortM=e.target.value;sv();drawGrid()};b2.appendChild(s)}
  const sb=el('button','btn',sel?'Cancelar':'Seleccionar');sb.onclick=()=>{sel=!sel;selS.clear();render()};b2.appendChild(sb);b2.appendChild(pAll());if(view!=='lists')b2.appendChild(vtog());calcDups();if(dupIds.size||dupOnly){const db=el('button','btn',dupOnly?'Ver todas':'Duplicadas ('+dupIds.size+')');db.onclick=()=>{dupOnly=!dupOnly;render()};b2.appendChild(db)}m.appendChild(b2);if(sel)m.appendChild(selBar());if(view!=='lists'&&Object.keys(tags).length)m.appendChild(tagBar());m.appendChild(el('div','','')).id='grid';drawGrid()}

function fmtSpan(sec){sec=Math.round(sec||0);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60);return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s'}
function renderStats(){const box=$('#statsBox');if(!box)return;const total=Object.values(listen).reduce((a,b)=>a+(+b||0),0),playsTotal=Object.values(plays).reduce((a,b)=>a+(+b||0),0);const heard=tracks.filter(t=>(listen[t.id]||0)>0||plays[t.id]).length;const topT=tracks.map(t=>({t,s:listen[t.id]||0})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,5);const art={},alb={};tracks.forEach(t=>{const s=listen[t.id]||0;if(!s)return;const a=grpVal('artists',t),b=grpVal('albums',t);art[a]=(art[a]||0)+s;alb[b]=(alb[b]||0)+s});const topA=Object.entries(art).sort((a,b)=>b[1]-a[1]).slice(0,5),topAl=Object.entries(alb).sort((a,b)=>b[1]-a[1]).slice(0,5);
  let html="<div class='stat-cards'><div class='stat-card'><b>"+esc(fmtSpan(total))+"</b><span>Tiempo escuchado</span></div><div class='stat-card'><b>"+playsTotal+"</b><span>Reproducciones</span></div><div class='stat-card'><b>"+heard+"</b><span>Canciones escuchadas</span></div><div class='stat-card'><b>"+tracks.length+"</b><span>En biblioteca</span></div></div>";
  const row=(a,b)=>'<div class="stat-row"><span>'+esc(a)+'</span><b>'+esc(b)+'</b></div>';
  if(topT.length)html+='<h4>Más escuchadas</h4>'+topT.map(x=>row(nm(x.t),fmtSpan(x.s))).join('');
  if(topA.length)html+='<h4>Artistas</h4>'+topA.map(([a,s])=>row(a,fmtSpan(s))).join('');
  if(topAl.length)html+='<h4>Álbumes</h4>'+topAl.map(([a,s])=>row(a,fmtSpan(s))).join('');
  if(!tracks.length)html+="<p style='color:var(--mu)'>Añade canciones para ver estadísticas.</p>";
  html+='<div class="bar"><button class="btn" id="statsClear">Borrar tiempo escuchado</button></div>';box.innerHTML=html;
  const b=box.querySelector('#statsClear');if(b)b.onclick=()=>{if(confirm('¿Borrar el tiempo escuchado y los rankings?')){listen={};saveListenNow();renderStats();toast('Estadísticas borradas')}}
}
function settings(m){
  m.innerHTML="<h3>Modo simple</h3><label style='display:block;margin:8px 0'><input type='checkbox' id='simp'> <b>Modo simple (bajo rendimiento)</b></label><p style='color:var(--mu);margin:0 0 8px'>Apaga los efectos de pantalla, filtros, texturas, videos y animaciones. Úsalo si el celular se calienta, se traba o gasta mucha batería.</p><h3>Accesibilidad y tema</h3><div class='bar'><label>Tamaño de la interfaz <select class='sel' id='uis'><option value='.9'>Pequeño</option><option value='1'>Normal</option><option value='1.15'>Grande</option><option value='1.3'>Muy grande</option></select></label><label>Tema de color <select class='sel' id='ths'></select></label></div><label style='display:block;margin:8px 0'><input type='checkbox' id='rmo'> Reducir movimiento</label><label style='display:block;margin:8px 0'><input type='checkbox' id='nfl'> Evitar parpadeos fuertes (estroboscopio, inversión y destello)</label><h3>Apariencia</h3><div class='bar'><button class='btn' id='th'>Cambiar claro / oscuro</button><button class='btn m' id='inst' hidden>Instalar app</button></div><h3>Reproducción</h3><div class='bar'><label>Velocidad <select class='sel' id='spd'><option value='0.75'>0.75x</option><option value='1'>1x</option><option value='1.25'>1.25x</option><option value='1.5'>1.5x</option><option value='2'>2x</option></select></label><label>Apagar en <select class='sel' id='sl'><option value='0'>No</option><option value='15'>15 min</option><option value='30'>30 min</option><option value='45'>45 min</option><option value='60'>60 min</option><option value='end'>Al terminar la canción</option></select></label><label>Crossfade <select class='sel' id='fd'><option value='0'>No</option><option value='2'>2 s</option><option value='4'>4 s</option><option value='6'>6 s</option></select></label></div><label style='display:block;margin:8px 0'><input type='checkbox' id='radio'> Radio infinita: al terminar la cola, seguir con canciones parecidas</label><h3>Rendimiento</h3><div class='bar'><select class='sel' id='pf'><option value='auto'>Automático (recomendado)</option><option value='high'>Calidad máxima</option><option value='low'>Ahorro de batería</option><option value='simple'>Modo simple (bajo rendimiento)</option></select></div><p style='color:var(--mu)'>Automático baja los efectos solo si el celular se atasca.</p><h3>Ecualizador</h3><select class='sel' id='pre'></select><div id='eqb'></div><h3>Estilo</h3><div class='bar'><label>Transición entre canciones <select class='sel' id='trs'><option value=''>Deslizar</option><option value='fade'>Desvanecer</option><option value='zoom'>Zoom</option><option value='none'>Ninguna</option></select></label></div><label style='display:block;margin:8px 0'><input type='checkbox' id='tilt'> Inclinar el celular mueve el fondo</label><label style='display:block;margin:8px 0'><input type='checkbox' id='hap'> Vibrar con el ritmo (si el celular lo permite)</label><h3>Efectos de audio</h3><div class='bar'><select class='sel' id='gfx'></select><button class='btn' id='gfa'>Aplicar a todas</button></div><label style='display:block;margin:8px 0'><input type='checkbox' id='nm'> Igualar volumen entre canciones (compresor)</label><h3>Organizar</h3><div class='bar'><button class='btn' id='rd'>Quitar copias exactas</button><button class='btn' id='rtTags'>Leer portadas y datos de los archivos</button><button class='btn' id='aa'>Estilo automático para todas</button><button class='btn' id='sa'>Sorpresa para todas</button><button class='btn' id='impFolder'>Importar carpeta</button><input type='file' id='folder' webkitdirectory multiple hidden></div><label style='display:block;margin:8px 0'><input type='checkbox' id='ac'> Aplicar Auto cuando pongo una portada</label><p id='dupInfo' style='color:var(--mu)'></p><h3>Estadísticas</h3><div id='statsBox' class='stats-box'></div><h3>Enviar música a otro dispositivo</h3><p style='color:var(--mu);margin:0 0 8px'>Pasa canciones, portadas y estilos directo entre tus dispositivos, sin cables ni cuentas. Usa un servidor público de Google para conectarse; funciona mejor con los dos en el mismo Wi-Fi.</p><div class='bar'><button class='btn m' id='xsSend'>Enviar</button><button class='btn' id='xr'>Recibir</button></div><div id='xp'></div><h3>Copia de seguridad</h3><div class='bar'><button class='btn' id='ex'>Exportar copia</button><button class='btn' id='im'>Importar copia</button><select class='sel' id='ipol'><option value='mine'>Si ya existe: conservar la mía</option><option value='copy'>Si ya existe: usar la de la copia</option><option value='both'>Si ya existe: conservar las dos</option></select></div><p id='bk' style='color:var(--mu)'>Guarda canciones, portadas, listas y estilos en un solo archivo. Con muchas canciones puede tardar y pesar bastante.</p><input type='file' id='imf' hidden><h3>Fuentes legales de música</h3><p style='color:var(--mu);margin:0 0 8px'>Descarga música gratis y legal desde estas webs (respeta las licencias de cada artista):</p><div class='bar legal'><a class='btn' href='https://jamendo.com' target='_blank' rel='noopener'>Jamendo</a><a class='btn' href='https://freemusicarchive.org' target='_blank' rel='noopener'>Free Music Archive</a><a class='btn' href='https://archive.org/details/audio' target='_blank' rel='noopener'>Internet Archive</a><a class='btn' href='https://pixabay.com/music/' target='_blank' rel='noopener'>Pixabay Music</a><a class='btn' href='https://ccmixter.org' target='_blank' rel='noopener'>ccMixter</a><a class='btn' href='https://bandcamp.com' target='_blank' rel='noopener'>Bandcamp</a></div><h3>Ayuda</h3><p style='color:var(--mu)'>Tus canciones, portadas y ajustes se guardan en este dispositivo y funcionan sin conexión. No borres los datos del sitio desde los ajustes del celular o perderás la biblioteca.</p>";
  $('#th').onclick=()=>{const d=document.documentElement,dk=d.dataset.theme?d.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;d.dataset.theme=dk?'light':'dark';sv();tc()};
  const ib=$('#inst');if(ib){ib.hidden=!installEvt;ib.onclick=async()=>{if(!installEvt)return;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;ib.hidden=true}};
  $('#fd').value=String(fade);$('#fd').onchange=e=>{fade=+e.target.value;sv()};$('#radio').checked=radioMode;$('#radio').onchange=e=>{radioMode=e.target.checked;sv()};calcDups();$('#dupInfo').textContent=dupIds.size?dupIds.size+' canciones con nombre repetido: míralas en Canciones → Duplicadas.':'No hay nombres repetidos.';$('#gfx').innerHTML=$('#cx').innerHTML;$('#gfa').onclick=()=>{const v=$('#gfx').value;if(!tracks.length||!confirm('¿Aplicar este efecto de audio a todas las canciones?'))return;tracks.forEach(t=>{const m=mm(t);if(v)m.fx=v;else delete m.fx});sv();applyFx();toast('Efecto aplicado a '+tracks.length+' canciones')};$('#nm').checked=localStorage.getItem('mm-norm')==='1';$('#nm').onchange=e=>{try{localStorage.setItem('mm-norm',e.target.checked?'1':'0')}catch(x){}applyFx()};$('#ipol').value=localStorage.getItem('mm-ipol')||'mine';$('#ipol').onchange=e=>{try{localStorage.setItem('mm-ipol',e.target.value)}catch(x){}};$('#ac').checked=localStorage.getItem('mm-ac')==='1';$('#ac').onchange=e=>{try{localStorage.setItem('mm-ac',e.target.checked?'1':'0')}catch(x){}};$('#rd').onclick=rmDups;$('#rtTags').onclick=scanTags;$('#impFolder').onclick=()=>$('#folder').click();$('#folder').onchange=e=>{add(e.target.files);e.target.value='';toast('Importando carpeta…')};renderStats();accHandlers();xferHandlers();$('#aa').onclick=()=>allStyle(autoStyle);$('#sa').onclick=()=>allStyle(surprise);$('#ex').onclick=exportAll;$('#im').onclick=()=>$('#imf').click();$('#imf').onchange=e=>{importAll(e.target.files[0]);e.target.value=''};$('#spd').value=String(gspd);$('#spd').onchange=e=>{gspd=+e.target.value;applyFx();sv()};
  $('#pf').value=perfM;$('#pf').onchange=e=>setPerf(e.target.value);$('#simp').checked=perfM==='simple';$('#simp').onchange=e=>setPerf(e.target.checked?'simple':(localStorage.getItem('mm-perf-prev')||'auto'));$('#trs').value=localStorage.getItem('mm-tr')||'';$('#trs').onchange=e=>{try{localStorage.setItem('mm-tr',e.target.value)}catch(x){}document.documentElement.dataset.tr=e.target.value};$('#tilt').checked=tiltOn;$('#tilt').onchange=e=>setTilt(e.target.checked);$('#hap').checked=hapt;$('#hap').onchange=e=>{hapt=e.target.checked;try{localStorage.setItem('mm-hapt',hapt?'1':'0')}catch(x){}if(hapt&&navigator.vibrate)navigator.vibrate(40)};
  $('#sl').value=sleepSel;$('#sl').onchange=e=>{clearTimeout(sleepT);stopEnd=false;sleepSel=e.target.value;const v=e.target.value;if(v==='end')stopEnd=true;else if(+v>0)sleepT=setTimeout(()=>{pauseAll();sleepSel='0';stopEnd=false;if($('#sl'))$('#sl').value='0'},+v*6e4)};
  const N=['60 Hz','230','910','3.6k','14k'];
  const pre=$('#pre');pre.innerHTML='<option value="">Personalizado</option>'+Object.keys(PRE).map(k=>'<option>'+k+'</option>').join('');pre.value=Object.keys(PRE).find(k=>PRE[k].join()===eqv.join())||'';
  N.forEach((n,i)=>{const l=el('label','',"<input type='range' min='-12' max='12' aria-label='"+n+"'><span>"+n+'</span>'),r=l.firstChild;r.value=eqv[i];r.oninput=()=>{eqv[i]=+r.value;if(filt[i])filt[i].gain.value=eqv[i];pre.value='';sv()};$('#eqb').appendChild(l)});
  pre.onchange=e=>{const p=PRE[e.target.value];if(!p)return;eqv=[...p];filt.forEach((f,i)=>f.gain.value=eqv[i]);document.querySelectorAll('#eqb input').forEach((r,i)=>r.value=eqv[i]);sv()}}

/* Videos */
function videoThumb(v){if(v._thumb)return Promise.resolve(v._thumb);return new Promise(res=>{let done=false;const vid=document.createElement('video');vid.muted=true;vid.playsInline=true;vid.preload='metadata';const fin=u=>{if(done)return;done=true;try{vid.removeAttribute('src');vid.load()}catch(e){}if(u)v._thumb=u;res(u)};const grab=()=>{try{const c=document.createElement('canvas'),w=320,r=(vid.videoWidth||16)/(vid.videoHeight||9)||16/9;c.width=w;c.height=Math.max(1,Math.round(w/r));c.getContext('2d').drawImage(vid,0,0,c.width,c.height);fin(c.toDataURL('image/jpeg',.8))}catch(e){fin(null)}};vid.onloadeddata=()=>{try{const t=Math.min(1,(vid.duration||1)*.12);vid.currentTime=t>0?t:.1;setTimeout(()=>{if(!done&&vid.readyState>=2)grab()},1200)}catch(e){grab()}};vid.onseeked=grab;vid.onerror=()=>fin(null);setTimeout(()=>fin(null),4000);vid.src=v.url})}
function videoCard(v){const c=el('div','vcard');c.dataset.id=v.id;c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label','Reproducir '+v.name);const th=el('div','vthumb'),n=el('div','vname'),s=el('div','vsub');
  if(vthumbCache[v.id]){th.style.backgroundImage='url('+vthumbCache[v.id]+')';th.classList.add('has')}else{th.textContent='▶';videoThumb(v).then(u=>{if(!u)return;vthumbCache[v.id]=u;const elc=document.querySelector('.vcard[data-id="'+v.id+'"] .vthumb');if(elc){elc.style.backgroundImage='url('+u+')';elc.classList.add('has');elc.textContent=''}})}
  n.textContent=v.name;s.textContent=v.size?Math.max(1,Math.round(v.size/1048576))+' MB':'Video';const del=el('button','vdel','✕');del.setAttribute('aria-label','Quitar video');del.onclick=e=>{e.stopPropagation();if(confirm('¿Quitar este video?'))rmVideo(v)};c.append(th,n,s,del);const go=()=>playVideo(v.id);c.onclick=e=>{if(e.target.closest('button'))return;go()};c.onkeydown=e=>{if(e.target===c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go()}};return c}
function renderVideos(m){const b=el('div','bar');const h=el('h3','','Mis videos');h.style.margin='0';const add=el('button','btn m','+ Añadir video');add.onclick=()=>$('#vfile').click();b.append(h,add);m.appendChild(b);m.appendChild(el('p','vnote','Tus videos se guardan en este dispositivo y se reproducen aquí con controles.'));
  if(!videos.length){m.appendChild(el('div','empty',"<b>Sin videos</b>Añade videos musicales o clips y reprodúcelos aquí."));return}
  const g=el('div','vgrid');videos.forEach(v=>g.appendChild(videoCard(v)));m.appendChild(g)}
async function addVideos(files){let n=0;for(const f of files){if(!(f.type.startsWith('video/')||/\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name)))continue;const id=Date.now()+'-'+Math.random().toString(36).slice(2,7),v=videoObj({id,name:clean(f.name),blob:f,fn:f.name});videos.push(v);vby[id]=v;put('v',{id,name:v.name,blob:f,fn:v.fn});n++}
  if(n){toast(n+(n===1?' video añadido':' videos añadidos'));badges();if(view==='videos')render();setTimeout(checkQuota,1200)}}
function playVideo(id){const v=vby[id];if(!v)return;pauseAll();vsync();vcur=id;const p=$('#vplay');$('#vptitle').textContent=v.name;p.src=v.url;try{p.currentTime=0}catch(e){}const vp=$('#vplayer');vp.hidden=false;p.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir el video.')})}
function closeVideo(){const p=$('#vplay');try{p.pause();p.removeAttribute('src');p.load()}catch(e){}vcur=null;$('#vplayer').hidden=true}
function rmVideo(v){const i=videos.indexOf(v);if(i<0)return;if(vcur===v.id)closeVideo();videos.splice(i,1);delete vby[v.id];del('v',v.id);if(v._revoke)v._revoke();sv();badges();render()}

/* Menú ＋ listas */
function menu(id,btn){const m=$('#menu'),ks=ulists();m.innerHTML='';[['Reproducir siguiente',()=>{ids=ids.filter(x=>x!==id);ids.splice(ids.indexOf(cur)+1,0,id)}],['Añadir a la cola',()=>{ids=ids.filter(x=>x!==id);ids.push(id)}],['Descargar archivo',()=>dl(by[id])],['Crear tarjeta para compartir',()=>shareCard(id)],['Buscar portada en Google',()=>openSearch('img',id)],['Buscar en YouTube',()=>openSearch('youtube',id)],['Quitar de la biblioteca',()=>{if(confirm('¿Quitar esta canción de tu biblioteca?'))rm(by[id])}]].forEach(([n,f])=>{const b=el('button');b.textContent=n;b.onclick=()=>{f();m.hidden=true};m.appendChild(b)});if(!ks.length){const p=el('p','','Crea una lista en la pestaña Listas para guardar canciones');p.style.cssText='padding:8px;margin:0';m.appendChild(p)}
  ks.forEach(n=>{const b=el('button');b.textContent=n;b.onclick=()=>{if(!lists[n].includes(id))lists[n].push(id);sv();m.hidden=true};m.appendChild(b)});
  const r=btn.getBoundingClientRect();m.style.top=r.bottom+scrollY+'px';m.style.left=Math.max(8,r.right+scrollX-180)+'px';m.hidden=false}
document.addEventListener('click',e=>{if(!e.target.closest('#menu,.pl'))$('#menu').hidden=true});

/* Reproducción */
async function play(id,list,openFull){const t=by[id];if(!t)return;cancelXF();xfToken++;if(list)ids=list;from=view==='favs'?'Favoritas':view==='lists'&&open?open:(view==='albums'||view==='artists')&&grp?grp:'Canciones';loopA=loopB=null;$('#la').textContent='Inicio';$('#lb').textContent='Fin';const tk=++playToken;const b=await loadTrackBlob(t);if(tk!==playToken)return;if(!b){toast('No se pudo cargar esta canción.');return}plays[id]=(plays[id]||0)+1;rec[id]=Date.now();sv();cur=id;if(fxBypass)setFxBypass(false,true);prevSpec.fill(0);fluxSlow=fluxPeak=0;lastFrameT=0;bassPeak=midPeak=0;bpmEst=lastBeatIv=0;lastBeat=0;lastSc=lastB='';try{localStorage.setItem('mm-last',id)}catch(e){}A.src=t.url;skin(true);if($('#qs').classList.contains('open'))drawQ();A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca ▶ para intentar de nuevo.')});if(openFull)$('#full').classList.add('open');
  document.querySelectorAll('.card').forEach(c=>c.classList.toggle('cur',c.dataset.id===id))}
function nx(auto){const n=nextQueueId(auto);if(!n){if(auto)A.pause();return}play(n)}
function pv(){if(xf.active)cancelXF();if(A.currentTime>3)A.currentTime=0;else{const k=ids.indexOf(cur);play(ids[k<=0?ids.length-1:k-1])}}
function tg(){if(xf.active)cancelXF();if(!cur){const l=shown();if(l.length)play(l[0].id,l.map(x=>x.id));return}if(!A.src&&by[cur]){const id=cur,t=by[cur];loadTrackBlob(t).then(b=>{if(b&&cur===id){A.src=t.url;A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca ▶ para intentar de nuevo.')})}});return}A.paused?A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca ▶ para intentar de nuevo.')}):A.pause()}

function skin(rebuild){const t=by[cur],r=document.documentElement,d=$('#disc');r.style.removeProperty('--ac');r.style.removeProperty('--ai');
  if(rebuild)$('#cv').innerHTML='';
  if(!t){r.style.setProperty('--hue',225);r.style.setProperty('--c1','#7aa2ff');d.classList.remove('hascv');$('#ft').textContent='Nada sonando';$('#fs').textContent='';document.title='Mi música';mini();return}
  prefetchCovs(t.id);const m=meta[t.id]||{};r.style.setProperty('--hue',hu(t));d.dataset.s=m.s||'vinyl';d.dataset.sh=m.sh||'circle';{const dd=RING[m.sh||'circle'];$('#rt').setAttribute('d',dd);$('#rp').setAttribute('d',dd)}const k=cols(t);r.style.setProperty('--c1',k[0]);r.style.setProperty('--c2',k[1]);r.style.setProperty('--c3',k[2]);d.dataset.mo=m.mo||'spin';d.style.animationDuration=(m.sp||8)+'s';d.style.background=m.s==='custom'?grad(m,k):'';bgSkin(t,m,k);bgFx(m);coverFx(m);{const L=parseLyAny(m.ly||'');ly=L.timed;lyPlain=L.plain}li=-2;$('#lyr').textContent='';syncLyOffset();applyFx();skinX(t,m,k,rebuild);
  if(rebuild){const md=media(t,false);if(md)$('#cv').appendChild(md);d.classList.toggle('hascv',!!md);fill(t)}
  if(m.a){r.style.setProperty('--ac',k[0]);r.style.setProperty('--ai','#fff')}
  $('#ft').textContent=nm(t);titleFx(t);$('#fs').textContent=((meta[t.id]||{}).ar?meta[t.id].ar+' · ':'')+(ids.indexOf(cur)+1)+' / '+ids.length;$('#from').textContent=from;document.title=nm(t)+' · Mi música';
  favUI();mini();vsync();clearTimeout(msT);msT=setTimeout(()=>setMS(t),350);}
function mini(){const t=by[cur],m=$('#mini');m.hidden=!t;if(!t)return;$('#mart').replaceChildren(art(t));$('#mn').textContent=nm(t);favUI()}
function favUI(){const f=favs.has(cur);for(const id of['fav','mfv']){const e=$('#'+id);if(e)e.classList.toggle('on',f)}}
function vsync(){const go=!A.paused&&!document.hidden&&$('#full').classList.contains('open')&&perfM!=='simple'&&!!cur;document.querySelectorAll('#cv video,#bgm video').forEach(v=>{if(go){if(v.paused)v.play().catch(()=>{});if(v.playbackRate!==1){try{v.playbackRate=1}catch(e){}}}else if(!v.paused)v.pause()})}
setInterval(()=>{if(!A.paused&&!document.hidden&&$('#full').classList.contains('open'))vsync()},2000);
function ui(){const on=!A.paused&&!!A.src;$('#pp').innerHTML=$('#mpp').innerHTML=on?PAUSE:PLAY;$('#disc').classList.toggle('on',on);vsync();if(on&&!raf)raf=requestAnimationFrame(tick)}

/* Audio: ecualizador + análisis de graves */
function ensureDeck(el){if(!ctx)return;if(deckGains.has(el))return deckGains.get(el);const src=ctx.createMediaElementSource(el),g=ctx.createGain();g.gain.value=1;src.connect(g);g.connect(chainIn);deckGains.set(el,g);return g}
function setDeckGain(el,v,smooth){if(!ctx||!el)return;const g=deckGains.get(el);if(!g)return;try{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);if(smooth>0)g.gain.linearRampToValueAtTime(v,t+smooth);else g.gain.setValueAtTime(v,t)}catch(e){try{g.gain.value=v}catch(x){}}}
function ensureCtx(){if(ctx)return;try{ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:"playback"});chainIn=ctx.createGain();let n=chainIn;[60,230,910,3600,14000].forEach((f,i)=>{const b=ctx.createBiquadFilter();b.type=i?i==4?'highshelf':'peaking':'lowshelf';b.frequency.value=f;b.gain.value=eqv[i];filt.push(b);n.connect(b);n=b});an=ctx.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.45;fd=new Uint8Array(512);out=ctx.createGain();conv=ctx.createConvolver();conv.buffer=impulse(ctx);wet=ctx.createGain();wet.gain.value=0;sh=ctx.createWaveShaper();sh.oversample='2x';pan=ctx.createStereoPanner();hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=10;lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=22000;lfo=ctx.createOscillator();lfo.frequency.value=.13;lg=ctx.createGain();lg.gain.value=0;lfo.connect(lg);lg.connect(pan.pan);lfo.start();dly=ctx.createDelay(1.5);dly.delayTime.value=.34;fbk=ctx.createGain();fbk.gain.value=.42;dg=ctx.createGain();dg.gain.value=0;dly.connect(fbk);fbk.connect(dly);dly.connect(dg);dg.connect(an);comp=ctx.createDynamicsCompressor();n.connect(sh);sh.connect(pan);pan.connect(hp);hp.connect(lp);lp.connect(comp);comp.connect(an);lastN=lp;conv.connect(wet);wet.connect(an);an.connect(out);out.connect(ctx.destination);ensureDeck(A);ensureDeck(B);applyFx()}catch(e){ctx=null}}
function tick(now){raf=0;if(perfM==='simple'){clr();return}const st=$('#stage');
  if(!an||A.paused||!cur||document.hidden||!$('#full').classList.contains('open')){if(lastSc!==''){st.style.transform='';lastSc=''}if(lastB!==''){st.style.setProperty('--b','0');$('#full').style.setProperty('--b','0');lastB=''}const gl=$('#glow');if(gl)gl.style.opacity=0;clr();return}
  const ft=now-lastF,iv=1000/FPS();if(ft<iv-3){raf=requestAnimationFrame(tick);return}lastF=now;
  if(perfM==='auto'&&ft<250){ema=ema*.95+ft*.05;if(ema>iv*1.45){if(++slow>60&&Q>0){Q--;slow=0;ema=16;try{localStorage.setItem('mm-q',Q)}catch(e){}}}else slow=0}
  an.getByteFrequencyData(fd);let s=0;for(let i=1;i<=6;i++)s+=fd[i];let md=0;for(let i=7;i<=90;i++)md+=fd[i];const low=s/6/255,mid=md/84/255;
  const dt=Math.min(.1,Math.max(.008,(now-(lastFrameT||now))/1000));lastFrameT=now;
  bassPeak=Math.max(low,bassPeak*Math.exp(-dt*.9));midPeak=Math.max(mid,midPeak*Math.exp(-dt*.7));
  const bn=Math.min(1,low/Math.max(.16,bassPeak*.82)),mn=Math.min(1,mid/Math.max(.18,midPeak*.82));
  viz(bn,mn);scr(bn,mn);beatCheck(low,mid,now,dt);
  const k=[0,.1,.22][(meta[cur]||{}).r??1],sc=(1+bn*bn*k*1.6).toFixed(3),bb=bn.toFixed(2);
  if(sc!==lastSc){st.style.transform='scale('+sc+')';lastSc=sc}
  if(bb!==lastB){st.style.setProperty('--b',bb);$('#full').style.setProperty('--b',bb);lastB=bb;const gl=$('#glow');if(gl)gl.style.opacity=(.12+bn*.7).toFixed(2)}
  raf=requestAnimationFrame(tick)}

function rateFor(t){const m=meta[t.id]||{},p=FX[m.fx||'']||FX[''],I=(m.fi||100)/100;return (1+((p.r||1)-1)*I)*gspd}
function nextQueueId(auto){if(!ids.length)return null;if(auto&&rep===2)return cur;if(shuf&&ids.length>1){let n;do{n=ids[Math.random()*ids.length|0]}while(n===cur);return n}let k=ids.indexOf(cur)+1;if(k>=ids.length){if(rep===1||!auto)k=0;else if(auto&&radioMode){const r=radioPick(cur);if(r){if(!ids.includes(r))ids.push(r);return r}return null}else return null}return ids[k]}
function cancelXF(){xfToken++;if(!xf.active)return;clearTimeout(xf.timer);const nw=xf.new;try{nw.pause();nw.removeAttribute('src');nw.load()}catch(e){}setDeckGain(xf.old,1,0);setDeckGain(nw,0,0);xf.active=false;xf.nextId=null;xf.old=xf.new=null}
async function maybeCrossfade(){if(xf.active||stopEnd||fade<=0||!cur||A.paused||!A.duration||!isFinite(A.duration))return;const rem=A.duration-A.currentTime;if(rem>fade+.2||rem<=.08)return;const nid=nextQueueId(true);if(!nid||nid===cur||!by[nid])return;const t=by[nid],id0=cur,tk=++xfToken;const b=await loadTrackBlob(t);if(tk!==xfToken||xf.active||cur!==id0||A.paused||!b)return;ensureCtx();if(!ctx)return;const nw=B;try{nw.pause();nw.src=t.url;nw.currentTime=0;nw.volume=volume;nw.muted=muted;const pRate=rateFor(t);nw.defaultPlaybackRate=pRate;nw.playbackRate=pRate;const keep=!(FX[(meta[t.id]||{}).fx||'']||{}).r;nw.preservesPitch=keep;nw.mozPreservesPitch=keep;nw.webkitPreservesPitch=keep}catch(e){return}const dur=Math.max(.25,Math.min(fade,rem));xf.active=true;xf.nextId=nid;xf.old=A;xf.new=nw;setDeckGain(A,1,0);setDeckGain(nw,0,0);setDeckGain(A,0,dur);setDeckGain(nw,1,dur);nw.play().catch(()=>{if(xf.new===nw)cancelXF()});xf.timer=setTimeout(()=>{if(xf.active&&xf.new===nw)commitXF()},rem*1000+250)}
function commitXF(){if(!xf.active)return;clearTimeout(xf.timer);const old=xf.old,nw=xf.new,nid=xf.nextId;xf.active=false;xf.nextId=null;xf.old=xf.new=null;setDeckGain(old,0,0);setDeckGain(nw,1,0);A=nw;B=old;try{old.pause();old.removeAttribute('src');old.load()}catch(e){}cur=nid;delete pos[cur];plays[nid]=(plays[nid]||0)+1;rec[nid]=Date.now();try{localStorage.setItem('mm-last',nid)}catch(e){}sv();prevSpec.fill(0);fluxSlow=fluxPeak=0;lastFrameT=0;bassPeak=midPeak=0;bpmEst=lastBeatIv=0;lastBeat=0;lastSc=lastB='';loopA=loopB=null;$('#la').textContent='Inicio';$('#lb').textContent='Fin';if($('#qs').classList.contains('open'))drawQ();document.querySelectorAll('.card').forEach(c=>c.classList.toggle('cur',c.dataset.id===nid));skin(true);applyFx();noteDur();$('#du').textContent=fmt(A.duration);$('#cu').textContent=fmt(A.currentTime);document.body.classList.toggle('playing',!A.paused);ui();if(!raf)raf=requestAnimationFrame(tick)}
function pauseAll(){cancelXF();A.pause()}
function bindAudio(el){
  el.onplay=()=>{if(el!==A)return;ensureCtx();if(ctx&&ctx.state==='suspended')ctx.resume();ui()};
  el.onpause=()=>{if(el!==A)return;savePos(true);ui()};
  el.onended=()=>{if(el!==A)return;if(xf.active){commitXF();return}delete pos[cur];if(stopEnd){stopEnd=false;sleepSel='0';if($('#sl'))$('#sl').value='0';return}nx(true)};
  el.addEventListener('error',()=>{if(el===A&&cur&&A.src)toast('No se pudo cargar esta canción. Prueba con otro archivo.');else if(xf.active&&el===xf.new)cancelXF()});
  el.onloadedmetadata=()=>{if(el!==A)return;noteDur();$('#du').textContent=fmt(A.duration);const p=pos[cur];if(p&&A.duration>600&&p<A.duration-10)A.currentTime=p};
  el.ontimeupdate=()=>{if(el!==A)return;const now=performance.now();if(!A.paused&&cur){const dt=(now-lastListenAt)/1000;if(dt>0&&dt<2)listen[cur]=(listen[cur]||0)+dt;saveListen()}lastListenAt=now;savePos();tick2();$('#cu').textContent=fmt(A.currentTime);if(A.duration&&!seekHold){$('#seek').value=A.currentTime/A.duration*1000;$('#rp').style.strokeDashoffset=100-A.currentTime/A.duration*100}};
}
bindAudio(A);bindAudio(B);
const seekEnd=()=>{seekHold=false};$('#seek').addEventListener('pointerdown',()=>{seekHold=true});addEventListener('pointerup',seekEnd);addEventListener('pointercancel',seekEnd);
$('#seek').oninput=e=>{if(xf.active)cancelXF();if(A.duration){A.currentTime=e.target.value/1000*A.duration;$('#rp').style.strokeDashoffset=100-e.target.value/10;$('#cu').textContent=fmt(A.currentTime)}};
$('#vol').oninput=e=>{volume=e.target.value/100;A.volume=B.volume=volume;try{localStorage.setItem('mm-vol',volume)}catch(x){}};
$('#pp').onclick=$('#mpp').onclick=e=>{e.stopPropagation();tg()};$('#next').onclick=$('#mnx').onclick=e=>{e.stopPropagation();nx(false)};$('#prev').onclick=pv;
$('#shuf').onclick=e=>{shuf=!shuf;e.currentTarget.classList.toggle('on',shuf);sv()};
$('#rep').onclick=e=>{rep=(rep+1)%3;e.currentTarget.classList.toggle('on',rep>0);e.currentTarget.textContent=rep===2?'↻1':'↻';sv()};
$('#fav').onclick=e=>{if(cur)toggleFav(cur,e.currentTarget)};
$('#mini').onclick=()=>{$('#full').classList.add('open');if(!raf)raf=requestAnimationFrame(tick)};
$('#fclose').onclick=()=>{$('#full').classList.remove('open');$('#cust').classList.remove('open')};
$('#fmore').onclick=()=>$('#cust').classList.toggle('open');
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{view=b.dataset.v;open=null;grp=null;q='';sel=false;dupOnly=false;selS.clear();render()});
if('mediaSession' in navigator){try{const s=navigator.mediaSession;s.setActionHandler('play',tg);s.setActionHandler('pause',tg);s.setActionHandler('nexttrack',()=>nx(false));s.setActionHandler('previoustrack',pv)}catch(e){}}

/* Colores, fondo y efecto visual */
let P=[];const sm=new Float32Array(96),dpr=Math.min(devicePixelRatio||1,2);
const hex=(h,s,l)=>{h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
const colsCache=new Map();
const cols=t=>{const m=meta[t.id]||{},key=t.id+'|'+(m.k?m.k.join(','):'')+'|'+hu(t);let c=colsCache.get(key);if(!c){c=m.k||[hex(hu(t),85,62),hex(hu(t)+60,85,60),hex(hu(t)+120,80,55)];if(colsCache.size>120)colsCache.clear();colsCache.set(key,c)}return c};
const sprites=new Map();
function sprite(col){let s=sprites.get(col);if(!s){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,col);g.addColorStop(1,col+'00');x.fillStyle=g;x.fillRect(0,0,64,64);s=c;if(sprites.size>120)sprites.clear();sprites.set(col,s)}return s}
function geom(){if(geomCache)return geomCache;const sr=$('#stage').getBoundingClientRect(),fr=$('#full').getBoundingClientRect();return geomCache={S:sr.width,x:sr.left-fr.left+sr.width/2,y:sr.top-fr.top+sr.height/2,W:innerWidth,H:innerHeight}}
addEventListener('resize',()=>{geomCache=null});if(window.ResizeObserver){try{const ro=new ResizeObserver(()=>{geomCache=null});ro.observe($('#stage'));ro.observe($('#full'))}catch(e){}}
function grad(m,k){const g=m.g||'linear';return g==='solid'?k[0]:g==='radial'?'radial-gradient(circle,'+k.join(',')+')':g==='conic'?'conic-gradient(from 30deg,'+k.join(',')+','+k[0]+')':'linear-gradient(135deg,'+k.join(',')+')'}
function bgSkin(t,m,k){const b=$('#bgm'),mode=m.b||'auto',c=cov['bg-'+t.id],sig=mode+(mode==='media'&&c?c.url:'')+(mode==='grad'?k.join()+(m.g||''):'');
  if(b.dataset.s===sig)return;b.dataset.s=sig;b.innerHTML='';b.style.background='';b.classList.remove('anim');
  if(mode==='black')b.style.background='#000';else if(mode==='grad'){b.style.background='linear-gradient(160deg,'+k.join(',')+','+k[0]+')';b.classList.add('anim')}
  else if(mode==='media'){const e=mk(c,false);if(e)b.appendChild(e)}vsync()}
function viz(bass,mid){if(perfM==='simple')return;const c=$('#viz'),G=geom(),S=G.S;if(!S||!cur)return;const W=innerWidth,H=innerHeight,dq=DQ();if(c.width!==Math.round(W*dq)||c.height!==Math.round(H*dq)){c.width=Math.round(W*dq);c.height=Math.round(H*dq)}const cx=G.x,cy=G.y;
  const g=c.getContext('2d'),mode=(meta[cur]||{}).z||'wave',k=cols(by[cur]),r0=S*.53,sh0=(meta[cur]||{}).sh||'circle';
  const rf=a=>{const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));if(sh0==='squircle')return 1/Math.pow(Math.pow(c,4)+Math.pow(s,4),.25);if(sh0==='diamond')return 1/(c+s);if(sh0==='hexagon'){const q=((a%1.0472)+1.0472)%1.0472;return .866/Math.cos(q-.5236)}return 1};
  g.setTransform(DQ(),0,0,DQ(),0,0);g.clearRect(0,0,W,H);g.shadowBlur=0;if(mode==='off')return;
  if(mode!==vm){P=[];vm=mode}
  if(mode==='ripple'||mode==='rays'||mode==='orbit'){const t=performance.now()/1000,now=performance.now();g.globalCompositeOperation='lighter';
    if(mode==='ripple'){if(bass>vz.a*1.15&&bass>.25&&now-vz.t>260){vz.t=now;P.push({r:r0*.9,l:1,c:P.length%2})}vz.a=vz.a*.94+bass*.06;P=P.filter(p=>p.l>0);
      for(const p of P){p.r+=S*(.008+bass*.012);p.l-=.013;g.lineWidth=1+4*p.l;g.strokeStyle=k[p.c];g.globalAlpha=Math.max(0,p.l)*.8;g.beginPath();for(let i=0;i<=72;i++){const a=i/72*6.283,r=p.r*rf(a);i?g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.stroke()}}
    else if(mode==='rays'){g.lineCap='round';const n=56;for(let i=0;i<n;i++){const a=i/n*6.283+t*.15,v=fd[2+(i*7)%70]/255,l=S*(.06+v*.55)*(.6+bass*.8),R=r0*rf(a);g.strokeStyle=i%2?k[1]:k[0];g.globalAlpha=.25+v*.6;g.lineWidth=2+v*5;g.beginPath();g.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.lineTo(cx+Math.cos(a)*(R+l),cy+Math.sin(a)*(R+l));g.stroke()}}
    else{while(P.length<26)P.push({a:Math.random()*6.283,s:.004+Math.random()*.012,o:Math.random()*.25,c:P.length%3});for(const p of P){p.a+=p.s*(1+bass*5);const r=r0*rf(p.a)*(1.1+p.o)+mid*S*.1,x=cx+Math.cos(p.a)*r,y=cy+Math.sin(p.a)*r;g.fillStyle=k[p.c];g.globalAlpha=.9;g.beginPath();g.arc(x,y,2.5+mid*7+p.o*8,0,6.283);g.fill();g.globalAlpha=.25;g.beginPath();g.arc(x,y,8+mid*16,0,6.283);g.fill()}}
    g.globalAlpha=1;g.globalCompositeOperation='source-over';return}
  if(mode==='sparks'||mode==='snow'){const sp=mode==='sparks';g.globalCompositeOperation=sp?'lighter':'source-over';const n=sp?Math.floor((bass*7+mid*3)*PAm()):(Math.random()<.5*PAm()?1:0);
    for(let i=0;i<n&&P.length<160*CAP()*PAm();i++){if(sp){const a=Math.random()*6.283,v=2+bass*7;P.push({x:cx+Math.cos(a)*r0,y:cy+Math.sin(a)*r0,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:1.5+Math.random()*2,l:1,c:pcM()?pcol(k):Math.random()<.6?k[0]:'#ffffff',d:.03})}else P.push({x:Math.random()*W,y:-5,vx:(Math.random()-.5)*.6,vy:.8+Math.random()*1.5,r:1.5+Math.random()*2.5,l:1,c:pcM()?pcol(k):'#ffffff',d:.004})}
    P=P.filter(p=>p.l>0&&p.y<H+10);for(const p of P){p.x+=p.vx;p.y+=p.vy;p.l-=p.d;g.globalAlpha=Math.max(0,p.l)*(sp?1:.8);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.fill()}
    g.globalAlpha=1;g.globalCompositeOperation='source-over';return}
  if(mode==='vapor'){g.globalCompositeOperation='lighter';const n=Math.floor((bass*5+mid*4+(Math.random()<.4?1:0))*PAm());
    for(let i=0;i<n&&P.length<140*CAP()*PAm();i++){const a=Math.random()*6.283,v=.4+mid*2.5;P.push({x:cx+Math.cos(a)*r0*.9,y:cy+Math.sin(a)*r0*.9,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.15,r:S*(.05+bass*.1),l:1,c:pcM()?pcol(k):Math.random()<.5?k[0]:k[1]})}
    P=P.filter(p=>p.l>0);for(const p of P){p.x+=p.vx;p.y+=p.vy;p.vx+=(Math.random()-.5)*.15;p.vy+=(Math.random()-.5)*.15-.01;p.r*=1.012;p.l-=.012;
      const spr=sprite(p.c);g.globalAlpha=Math.max(0,p.l)*.3;g.drawImage(spr,p.x-p.r,p.y-p.r,p.r*2,p.r*2)}
    g.globalAlpha=1;g.globalCompositeOperation='source-over';return}
  const N=mode==='wave'?96:72;for(let i=0;i<N;i++){const kk=Math.abs(i-N/2)/(N/2);sm[i]=sm[i]*.55+fd[2+Math.floor(kk*70)]/255*.45}
  if(mode==='bars'){g.lineCap='round';g.lineWidth=3.5;for(let i=0;i<N;i++){const a=i/N*6.283-1.5708,R=r0*rf(a),l=S*.03+sm[i]*S*.26;g.strokeStyle=i%2?k[1]:k[0];g.beginPath();g.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.lineTo(cx+Math.cos(a)*(R+l),cy+Math.sin(a)*(R+l));g.stroke()}return}
  [[k[0],1,3],[k[1],.55,2]].forEach(([col,amp,w])=>{const pts=[];for(let i=0;i<N;i++){const a=i/N*6.283-1.5708,r=r0*rf(a)+sm[i]*S*.26*amp;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
    g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo((pts[N-1][0]+pts[0][0])/2,(pts[N-1][1]+pts[0][1])/2);
    for(let i=0;i<N;i++){const p=pts[i],q=pts[(i+1)%N];g.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}g.closePath();g.globalAlpha=.22;g.lineWidth=w*4;g.stroke();g.globalAlpha=1;g.lineWidth=w;g.stroke()})}

/* Personalización por canción */
function fill(t){const m=meta[t.id]||{};$('#cn').value=m.n||t.name;$('#car').value=m.ar||'';$('#cal').value=m.al||'';$('#ch').value=hu(t);$('#cs').value=m.s||'vinyl';$('#csh').value=m.sh||'circle';$('#cr').value=String(m.r??1);$('#cac').checked=!!m.a;const k=cols(t);$('#k0').value=k[0];$('#k1').value=k[1];$('#k2').value=k[2];$('#cg').value=m.g||'linear';$('#cm').value=m.mo||'spin';$('#cp').value=String(m.sp||8);$('#cz').value=m.z||'wave';$('#cb').value=m.b||'auto';$('#cx').value=m.fx||'';$('#cfi').value=m.fi||100;['pl','fr','cf','bf','tx','wv','tf','ta','xs'].forEach(i=>$('#'+i).value=m[i]===undefined?'':String(m[i]));$('#xt').value=m.xt||'';renderTagChips();$('#cq').value=m.q||'';$('#ce').value=m.be||'';$('#z2').value=m.z2||'';$('#pc').value=m.pc||'';$('#pcc').value=m.pcc||'#ffffff';$('#pa').value=m.pa||'';$('#bz').value=(m.bz||1)*100;$('#bo').value=(m.bo??1)*100;$('#dm').value=(m.dm??.8)*100;$('#bl').value=m.bl||0;syncFxUI();coverFx(m);syncLyOffset();renderRateStars()}
function updateCard(id){const t=by[id],old=document.querySelector('#grid .card[data-id="'+id+'"]');if(!t||!old)return;const nw=card(t);old.replaceWith(nw)}
function setM(k,v){const t=by[cur];if(!t)return;const m=mm(t);if(v==='')delete m[k];else m[k]=v;sv();skin(false);if(k==='n'||k==='h'||k==='ar')updateCard(t.id)}
$('#cn').oninput=e=>setM('n',e.target.value.trim());$('#car').oninput=e=>setM('ar',e.target.value.trim());$('#cal').oninput=e=>setM('al',e.target.value.trim());$('#ch').oninput=e=>setM('h',+e.target.value);
$('#cs').onchange=e=>setM('s',e.target.value==='vinyl'?'':e.target.value);$('#csh').onchange=e=>setM('sh',e.target.value==='circle'?'':e.target.value);
$('#cr').onchange=e=>setM('r',+e.target.value);$('#cac').onchange=e=>setM('a',e.target.checked?1:'');
$('#cimg').onclick=()=>{if(cur)$('#cfile').click()};
$('#cfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const type=f.type.startsWith('video')?'video':'image';if(type==='video'&&f.size>25e6)alert('Este video pesa mucho y puede trabar el celular. Para ir fluido usa 720p y 30 fps (menos de ~25 MB).');putCover(cur,f,type);const mmc=mm(by[cur]);delete mmc.cx;delete mmc.cy;delete mmc.cz;if(type==='video'){if(!mmc.mo)mmc.mo='none';sv()}skin(true);drawGrid();mini()};
$('#cdel').onclick=()=>{if(!cur)return;delCover(cur);skin(true);drawGrid();mini()};
$('#crst').onclick=()=>{const t=by[cur];if(!t)return;delete meta[t.id];['','bg-','th-'].forEach(p=>delCover(p+cur));sv();skin(true);drawGrid();mini()};

/* Colores, movimiento, efecto y fondo */
['k0','k1','k2'].forEach(i=>$('#'+i).oninput=()=>{const t=by[cur];if(!t)return;const m=mm(t);m.k=[$('#k0').value,$('#k1').value,$('#k2').value];if(m.s!=='custom'){m.s='custom';$('#cs').value='custom'}sv();skin(false)});
$('#cg').onchange=e=>setM('g',e.target.value==='linear'?'':e.target.value);
$('#cm').onchange=e=>setM('mo',e.target.value==='spin'?'':e.target.value);
$('#cp').onchange=e=>setM('sp',e.target.value==='8'?'':+e.target.value);
$('#cz').onchange=e=>setM('z',e.target.value==='wave'?'':e.target.value);
$('#cb').onchange=e=>setM('b',e.target.value==='auto'?'':e.target.value);
$('#bimg').onclick=()=>{if(cur)$('#bfile').click()};
$('#bfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const key='bg-'+cur;const type=f.type.startsWith('video')?'video':'image';if(type==='video'&&f.size>25e6)alert('Este video pesa mucho y puede trabar el celular. Para ir fluido usa 720p y 30 fps (menos de ~25 MB).');putCover(key,f,type);mm(by[cur]).b='media';sv();$('#cb').value='media';skin(false)};
$('#bdel').onclick=()=>{if(!cur)return;const key='bg-'+cur;delCover(key);delete mm(by[cur]).b;sv();$('#cb').value='auto';skin(false)};

/* Añadir canciones (varias a la vez) */
$('#add').onclick=()=>$('#file').click();
$('#file').onchange=e=>{add(e.target.files);e.target.value=''};
$('#vfile').onchange=e=>{addVideos(e.target.files);e.target.value=''};$('#vpclose').onclick=closeVideo;
{const pb=$('#vppip'),vp=$('#vplay');if(pb){const can=!!(document.pictureInPictureEnabled&&vp.requestPictureInPicture);pb.hidden=!can;pb.onclick=async()=>{try{if(document.pictureInPictureElement)await document.exitPictureInPicture();else{await vp.play();await vp.requestPictureInPicture()}}catch(e){toast('PiP no disponible en este navegador')}}}}
document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>{e.preventDefault();add(e.dataTransfer.files)});
function add(files){let first=null;for(const f of files){if(!(f.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg|opus|flac|wma)$/i.test(f.name)))continue;
  const id=Date.now()+'-'+Math.random().toString(36).slice(2,7),t=trackObj({id,name:clean(f.name),blob:f,fn:f.name});tracks.push(t);by[id]=t;putTrack(t,f);applyTags(t,f).then(c=>{if(c){sv();drawGrid();mini()}});first=first||t}
  if(view!=='songs'){view='songs';open=null}render();
  if(!cur&&first){ids=tracks.map(x=>x.id);cur=first.id;A.volume=B.volume=volume;A.src=first.url;skin(true)}setTimeout(checkQuota,1200)}

/* Posición guardada y copia de seguridad */
let pos={},lastSave=0;
function savePos(f){if(!cur||!A.duration||A.duration<600||A.currentTime<5)return;if(!f&&Date.now()-lastSave<5000)return;lastSave=Date.now();pos[cur]=A.currentTime;try{localStorage.setItem('mm-pos',JSON.stringify(pos))}catch(e){}}
const bk=t=>{const e=$('#bk');if(e)e.textContent=t;toast(t)};
const putP=(st,o)=>new Promise(r=>{try{const t=db.transaction(st,'readwrite');t.objectStore(st).put(o);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>{warnSave('No se pudo guardar durante la importación: puede que falte espacio.');r(false)}}catch(e){r(false)}});
async function exportAll(){try{bk('Preparando copia…');const items=[],parts=[],tr=await all('t'),cv=await all('c'),vd=await all('v');
  tr.forEach(o=>{items.push({s:'t',id:o.id,name:o.name,fn:o.fn,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  cv.forEach(o=>{items.push({s:'c',id:o.id,ct:o.type,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  vd.forEach(o=>{items.push({s:'v',id:o.id,name:o.name,fn:o.fn,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  const enc=new TextEncoder(),head=enc.encode(JSON.stringify({v:1,items,prefs:localStorage.getItem('mm-prefs'),meta:JSON.stringify(meta),pos:localStorage.getItem('mm-pos')})),len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,head.length);
  const blob=new Blob([enc.encode('MMBK1'),len,head,...parts]),a=el('a');a.href=URL.createObjectURL(blob);a.download='mi-musica-respaldo.mmbk';document.body.appendChild(a);a.click();a.remove();
  try{localStorage.setItem('mm-lastbk',Date.now())}catch(e){}bk('Copia lista: '+tr.length+' canciones. Guarda el archivo en un lugar seguro.')}catch(e){bk('No se pudo crear la copia (poca memoria o espacio).')}}
async function importAll(f){if(!f)return;try{
  if(f.size<20||await f.slice(0,5).text()!=='MMBK1')throw new Error('Ese archivo no es una copia válida.');
  const hl=new DataView(await f.slice(5,9).arrayBuffer()).getUint32(0);
  if(hl<2||hl>2e7||9+hl>f.size)throw new Error('El archivo de copia está dañado o incompleto.');
  let h;try{h=JSON.parse(await f.slice(9,9+hl).text())}catch(e){throw new Error('El encabezado de la copia está dañado.')}
  if(!h||!Array.isArray(h.items))throw new Error('Formato de copia no reconocido.');
  let total=9+hl;for(const it of h.items){if(!it||typeof it.size!=='number'||it.size<0||!it.id)throw new Error('El archivo de copia está dañado.');total+=it.size}
  if(total>f.size)throw new Error('El archivo de copia está incompleto (faltan datos).');
  const pol=localStorage.getItem('mm-ipol')||'mine',
    ip=JSON.parse(h.prefs||'{}'),im=JSON.parse(h.meta||'{}'),ipos=JSON.parse(h.pos||'{}'),byK={},map={},had={};tracks.forEach(t=>byK[nk(t.name)+'|'+t.size]=t);let nw=0,ex=0,n=0,off=9+hl;
  for(const it of h.items){if(it.s!=='t')continue;const e=by[it.id]||byK[nk(it.name)+'|'+it.size];
    if(e&&pol!=='both'){map[it.id]=e.id;had[it.id]=1;ex++}else{map[it.id]=e?Date.now()+'-'+Math.random().toString(36).slice(2,7):it.id;nw++}}
  for(const it of h.items){const o=off;off+=it.size;bk('Importando '+(++n)+' de '+h.items.length+'…');
    if(it.s==='t'){if(had[it.id])continue;const iid=map[it.id],blob=f.slice(o,o+it.size,it.mime||'');await putP('t',{id:iid,name:it.name,fn:it.fn,blob});await putP('i',{id:iid,name:it.name,size:blob.size,fn:it.fn||''})}
    else if(it.s==='v'){if(videos.find(v=>v.name===it.name&&v.size===it.size))continue;const vid=vby[it.id]?Date.now()+'-'+Math.random().toString(36).slice(2,7):it.id;await putP('v',{id:vid,name:it.name,fn:it.fn,blob:f.slice(o,o+it.size,it.mime||'')})}
    else{const pre=it.id.startsWith('bg-')?'bg-':it.id.startsWith('th-')?'th-':'',tid=it.id.slice(pre.length),id=map[tid];if(!id)continue;const fid=pre+id;
      if(had[tid]&&pol==='mine'&&hasCov(fid))continue;const blob=f.slice(o,o+it.size,it.mime||'');await putP('c',{id:fid,type:it.ct,blob});await putP('ci',{id:fid,type:it.ct})}}
  for(const k in im){const id=map[k];if(!id)continue;if(had[k]){if(pol==='copy')meta[id]=im[k];else if(!meta[id]||!Object.keys(meta[id]).length)meta[id]=im[k]}else meta[id]=im[k]}
  for(const nme in(ip.lists||{})){const mp=ip.lists[nme].map(i=>map[i]).filter(Boolean);lists[nme]=[...new Set([...(lists[nme]||[]),...mp])]}
  (ip.favs||[]).forEach(i=>map[i]&&favs.add(map[i]));
  for(const k in(ip.tpl||{}))if(!tpl[k]||pol==='copy')tpl[k]=ip.tpl[k];
  for(const k in(ip.lic||{}))if(!lic[k]||pol==='copy')lic[k]=ip.lic[k];for(const k in(ip.tags||{}))if(!tags[k])tags[k]=ip.tags[k];
  for(const k in(ip.plays||{})){const id=map[k];if(id)plays[id]=Math.max(plays[id]||0,ip.plays[k])}
  for(const k in(ip.rec||{})){const id=map[k];if(id)rec[id]=Math.max(rec[id]||0,ip.rec[k])}
  for(const k in ipos){const id=map[k];if(id&&!pos[id])pos[id]=ipos[k]}
  try{localStorage.setItem('mm-pos',JSON.stringify(pos))}catch(e){}sv();saveMetaNow();
  bk('Listo: '+nw+' canciones nuevas, '+ex+' ya existían ('+(pol==='mine'?'conservé las tuyas':pol==='copy'?'usé las de la copia':'conservé las dos')+'). Recargando…');setTimeout(()=>location.reload(),1600)}catch(e){bk(e&&e.message&&/copia|dañado|incompleto|reconocido|válida/i.test(e.message)?e.message:'No se pudo importar la copia.')}}

/* Iconos, forma del anillo, miniaturas de video y color de la barra del sistema */
const svg=(p,z)=>"<svg width='"+z+"' height='"+z+"' viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'>"+p+"</svg>";
const PLAY=svg("<path d='M8 5v14l11-7z'/>",30),PAUSE=svg("<path d='M6 5h4v14H6zM14 5h4v14h-4z'/>",30);
$('#fclose').innerHTML="<svg width='26' height='26' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M6 9l6 6 6-6'/></svg>";
$('#fmore').innerHTML=svg("<circle cx='12' cy='5' r='2'/><circle cx='12' cy='12' r='2'/><circle cx='12' cy='19' r='2'/>",24);
const RING={circle:'M50 2A48 48 0 0 1 50 98A48 48 0 0 1 50 2',squircle:'M50 3H71A26 26 0 0 1 97 29V71A26 26 0 0 1 71 97H29A26 26 0 0 1 3 71V29A26 26 0 0 1 29 3Z',hexagon:'M50 6L73 6L98 50L73 94L27 94L2 50L27 6Z',diamond:'M50 2L98 50L50 98L2 50Z'};
function tc(){const m=document.querySelector('meta[name=theme-color]');if(m)m.content=$('#full').classList.contains('open')?'#0a0d15':(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#0e121c')}
new MutationObserver(()=>{geomCache=null;tc();vsync();titleFx()}).observe($('#full'),{attributes:true,attributeFilter:['class']});

/* Efectos de audio, ritmo, plantillas, selección, cola y letras */
let gspd=1,tpl={},plays={},rec={},fade=0,sel=false,selS=new Set(),loopA=null,loopB=null,avgB=0,lastBeat=0,vm='',ly=[],li=-2,out,conv,wet;
const PRE={'Plano':[0,0,0,0,0],'Más graves':[7,4,0,0,0],'Voces':[-2,0,4,3,0],'Más agudos':[0,0,0,4,7],'Rock':[5,3,-2,3,5],'Pop':[-1,3,4,2,-1]};
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function impulse(c){const r=c.sampleRate,l=r*2.6|0,b=c.createBuffer(2,l,r);for(let h=0;h<2;h++){const d=b.getChannelData(h);for(let i=0;i<l;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/l,2.6)}return b}
function applyFx(){const m=meta[cur]||{},f=fxBypass?'':(m.fx||''),p=FX[f]||FX[''],I=(m.fi||100)/100,r=(1+((p.r||1)-1)*I)*gspd,keep=!p.r;A.defaultPlaybackRate=A.playbackRate=r;A.preservesPitch=keep;A.mozPreservesPitch=keep;A.webkitPreservesPitch=keep;
  const qs=$('#qfx');if(qs&&qs.value!==f)qs.value=f;if(!wet||!sh)return;
  const rv=(p.rev||0)*I,nd=rv>0;wet.gain.value=rv;if(nd!==revOn){revOn=nd;try{nd?lastN.connect(conv):lastN.disconnect(conv)}catch(e){}}
  const ec=(p.echo||0)*I,ne=ec>0;dg.gain.value=ec;if(ne!==echoOn){echoOn=ne;try{ne?lastN.connect(dly):lastN.disconnect(dly)}catch(e){}}
  sh.curve=p.drv?dcurve(p.drv*I):null;lg.gain.value=p.pan?Math.min(1,I):0;hp.frequency.value=p.hp||10;lp.frequency.value=p.lp||22000;
  const on=localStorage.getItem('mm-norm')==='1';comp.threshold.value=on?-28:0;comp.ratio.value=on?10:1;comp.knee.value=on?18:0;comp.attack.value=.005;comp.release.value=.25;
  const g=PRE[m.q]||eqv,e=p.eq||[0,0,0,0,0];filt.forEach((x,i)=>x.gain.value=Math.max(-12,Math.min(15,g[i]+e[i]*I)))}
function tick2(){const t=A.currentTime,d=A.duration;{const e=document.querySelector('#mpr i');if(e&&d)e.style.width=(t/d*100)+'%'}posState();drawWf(d?t/d:0);
  if(loopA!=null&&loopB!=null&&t>=loopB)A.currentTime=loopA;lyr(t);maybeCrossfade()}
function beatCheck(low,mid,now,dt){if(perfM==='simple')return;
  let flux=0;for(let i=1;i<=30;i++){const v=fd[i];if(v>prevSpec[i])flux+=v-prevSpec[i];prevSpec[i]=v}flux/=30*255;
  fluxSlow+=(flux-fluxSlow)*Math.min(1,dt*3.2);fluxPeak=Math.max(flux,fluxPeak*Math.exp(-dt*2.2));
  const b=(meta[cur]||{}).be;if(!b&&!hapt)return;
  const minIv=bpmEst?Math.max(155,60000/bpmEst*.55):180,th=Math.max(.011,fluxSlow*1.22+.007);
  if(flux>th&&flux>fluxPeak*.48&&low>.04&&now-lastBeat>minIv){
    if(lastBeat){const iv2=now-lastBeat;if(iv2>240&&iv2<1300){lastBeatIv=lastBeatIv?lastBeatIv*.8+iv2*.2:iv2;const bpm=60000/lastBeatIv;bpmEst=bpmEst?bpmEst*.8+bpm*.2:bpm}}
    lastBeat=now;if(hapt&&navigator.vibrate)navigator.vibrate(14);
    if(!b||document.documentElement.dataset.rm||(noFlash&&(b==='strobe'||b==='invert'||b==='flash')))return;const st=$('#stage');
    if(b==='flash'){const f=$('#fl');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
    else if(b==='invert'){const f=$('#full');f.style.filter='invert(.9) hue-rotate(180deg)';setTimeout(()=>f.style.filter='',90)}
    else if(b==='strobe'){const f=$('#fl');for(const d of[0,110])setTimeout(()=>{f.classList.remove('on');void f.offsetWidth;f.classList.add('on')},d)}
    else{const c={shake:'bs',zoom:'bz',tilt:'bt'}[b]||'bg2';st.classList.remove('bs','bg2','bz','bt');void st.offsetWidth;st.classList.add(c);setTimeout(()=>st.classList.remove(c),260)}}}
const parseLy=x=>x.split(/\r?\n/).map(l=>{const m=l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);return m?[+m[1]*60+ +m[2],m[3].trim()]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]);
function parseLyAny(x){const timed=parseLy(x||'');return timed.length?{timed,plain:[]}:{timed:[],plain:String(x||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)}}
function lyoOff(){return cur?((meta[cur]||{}).lyo||0):0}
function syncLyOffset(){const o=lyoOff(),el=$('#lyoVal');if(el)el.textContent=(o>0?'+':'')+o.toFixed(1)+'s';const x=$('#lyrSheet');if(x&&x.classList.contains('open')&&ly.length)renderLyricsSheet()}
function lyr(t){const el=$('#lyr');if(!el)return;if(ly.length){const tt=t-lyoOff();let i=-1;for(let k=0;k<ly.length;k++){if(ly[k][0]<=tt)i=k;else break}if(i!==li){const old=li;li=i;el.textContent=i>=0?ly[i][1]:'';syncLySheet(i,old)}}else if(lyPlain.length){if(li!==-3){li=-3;el.textContent='Letra sin sincronizar · toca para ver'}}}
function openLyrics(){if(!cur||(!ly.length&&!lyPlain.length))return toast('Esta canción no tiene letra');$('#qs').classList.remove('open');$('#cust').classList.remove('open');$('#lyrSheet').classList.remove('full');const ex=$('#lyrExpand');if(ex)ex.textContent='Pantalla completa';$('#lyrSheet').classList.add('open');renderLyricsSheet()}
function renderLyricsSheet(){const box=$('#lyrList');if(!box)return;box.innerHTML='';if(ly.length){const off=lyoOff();ly.forEach(([time,text],i)=>{const b=el('button','lrow');b.textContent=text||'♪';b.onclick=()=>{if(xf.active)cancelXF();A.currentTime=Math.max(0,time+off);if(!raf)raf=requestAnimationFrame(tick);li=-2;lyr(A.currentTime);A.play().catch(()=>{})};box.appendChild(b)});syncLySheet(li,-1)}else{lyPlain.forEach(line=>{const d=el('div','lrow plain');d.textContent=line;box.appendChild(d)})}}
function syncLySheet(i,prev){const box=$('#lyrList');if(!box||!ly.length)return;const rows=box.children;if(prev!=null&&rows[prev])rows[prev].classList.remove('on');if(i>=0&&rows[i]){rows[i].classList.add('on');if($('#lyrSheet').classList.contains('open')){const r=rows[i],top=r.offsetTop-box.clientHeight/2+r.offsetHeight/2;try{box.scrollTo({top:Math.max(0,top),behavior:'smooth'})}catch(e){box.scrollTop=Math.max(0,top)}}}}
$('#fq').innerHTML=svg("<path d='M3 6h13v2H3zM3 11h13v2H3zM3 16h8v2H3zM18 12v6.5a2.5 2.5 0 1 1-2-2.4V12z'/>",24);
$('#cq').innerHTML='<option value="">General</option>'+Object.keys(PRE).map(k=>'<option>'+k+'</option>').join('');
$('#cx').onchange=e=>{if(fxBypass)setFxBypass(false,true);setM('fx',e.target.value);syncFxUI()};$('#cq').onchange=e=>setM('q',e.target.value);$('#ce').onchange=e=>{setM('be',e.target.value);if(e.target.value==='strobe'||e.target.value==='invert')toast('Aviso: este efecto parpadea fuerte. Evítalo si eres sensible a las luces.')};
$('#la').onclick=()=>{loopA=A.currentTime;$('#la').textContent='Inicio '+fmt(loopA)};
$('#lb').onclick=()=>{if(loopA==null||A.currentTime<=loopA)return;loopB=A.currentTime;$('#lb').textContent='Fin '+fmt(loopB)};
$('#lx').onclick=()=>{loopA=loopB=null;$('#la').textContent='Inicio';$('#lb').textContent='Fin'};
$('#lbtn').onclick=()=>{if(cur)$('#lfile').click()};
$('#lfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const x=await f.text();mm(by[cur]).ly=x;sv();const L=parseLyAny(x);ly=L.timed;lyPlain=L.plain;li=-2;if(ly.length)lyr(A.currentTime);else{$('#lyr').textContent=lyPlain.length?'Letra sin sincronizar · toca para ver':'';if(!lyPlain.length)toast('El archivo no tiene texto de letra')}if($('#lyrSheet').classList.contains('open'))renderLyricsSheet()};
$('#ldel').onclick=()=>{if(!cur)return;delete mm(by[cur]).ly;sv();ly=[];lyPlain=[];li=-2;$('#lyr').textContent='';if($('#lyrSheet').classList.contains('open'))renderLyricsSheet()};
const setLyOff=d=>{if(!cur)return;const m=mm(by[cur]);const v=Math.max(-10,Math.min(10,Math.round(((m.lyo||0)+d)*10)/10));if(v) m.lyo=v;else delete m.lyo;sv();syncLyOffset();li=-2;lyr(A.currentTime)};
$('#lyoDown').onclick=()=>setLyOff(-.5);$('#lyoUp').onclick=()=>setLyOff(.5);$('#lyrClose').onclick=()=>{$('#lyrSheet').classList.remove('open','full');const ex=$('#lyrExpand');if(ex)ex.textContent='Pantalla completa'};$('#lyrExpand').onclick=e=>{e.stopPropagation();const s=$('#lyrSheet'),on=s.classList.toggle('full');e.currentTarget.textContent=on?'Salir de pantalla completa':'Pantalla completa';if(on&&li>=0)syncLySheet(li,-1)};
$('#lyr').onclick=openLyrics;$('#lyr').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLyrics()}};
$('#timg').onclick=()=>{if(cur)$('#tfile').click()};
$('#tfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const key='th-'+cur;putCover(key,f,'image');drawGrid();mini()};
$('#tdel').onclick=()=>{if(!cur)return;const key='th-'+cur;delCover(key);drawGrid();mini()};
$('#imm').onclick=e=>{e.stopPropagation();$('#cust').classList.remove('open');$('#full').classList.add('imm')};
$('#full').addEventListener('click',()=>$('#full').classList.remove('imm'));
/* Plantillas */
const KEYS=['s','sh','h','k','g','mo','sp','z','r','a','be','fx','fi','q','z2','pc','pcc','pa','bo','dm','bl','pl','cf','bf','tf','ta','tx','fr','wv','xt','xs'];
function fillTpl(){$('#tsel').innerHTML=Object.keys(tpl).map(n=>'<option>'+esc(n)+'</option>').join('')}
const tpick=m=>{const o={};KEYS.forEach(k=>{if(m[k]!==undefined)o[k]=m[k]});if(m.b&&m.b!=='media')o.b=m.b;return o};
function applyTpl(id,n){const t=by[id];if(!t||!tpl[n])return;const m=mm(t);KEYS.forEach(k=>delete m[k]);Object.assign(m,JSON.parse(JSON.stringify(tpl[n])))}
$('#tsv').onclick=()=>{const n=$('#tn').value.trim(),t=by[cur];if(!n||!t)return;tpl[n]=tpick(meta[t.id]||{});$('#tn').value='';sv();fillTpl();$('#tsel').value=n};
$('#tap').onclick=()=>{const n=$('#tsel').value;if(!n||!cur)return;applyTpl(cur,n);sv();skin(true);drawGrid()};
$('#tall').onclick=()=>{const n=$('#tsel').value;if(!n||!tracks.length||!confirm('¿Aplicar este estilo a todas las canciones?'))return;tracks.forEach(t=>applyTpl(t.id,n));sv();skin(true);drawGrid()};
$('#tdl').onclick=()=>{const n=$('#tsel').value;if(!n)return;delete tpl[n];sv();fillTpl()};
/* Selección múltiple */
const selCount=()=>{const e=$('#sn');if(e)e.textContent=selS.size+' seleccionadas'};
function endSel(){sel=false;selS.clear();render()}
function selBar(){const d=el('div','bar'),i=el('span');i.id='sn';d.appendChild(i);const bt=(t,f)=>{const b=el('button','btn',t);b.onclick=f;d.appendChild(b)};
  bt('Todas',()=>{shown().forEach(t=>selS.add(t.id));drawGrid();selCount()});
  bt('♥ Favoritas',()=>{selS.forEach(x=>{if(!favs.has(x))favT[x]=Date.now();favs.add(x)});sv();endSel()});
  const ls=el('select','sel');ls.innerHTML=ulists().map(n=>'<option>'+esc(n)+'</option>').join('')||'<option value="">(sin listas)</option>';d.appendChild(ls);
  bt('A la lista',()=>{const n=ls.value;if(n){selS.forEach(x=>{if(!lists[n].includes(x))lists[n].push(x)});sv();endSel()}});
  const ts=el('select','sel');ts.innerHTML=Object.keys(tpl).map(n=>'<option>'+esc(n)+'</option>').join('')||'<option value="">(sin plantillas)</option>';d.appendChild(ts);
  bt('Aplicar estilo',()=>{if(tpl[ts.value]){selS.forEach(x=>applyTpl(x,ts.value));sv();endSel()}});
  bt('Borrar',()=>{if(selS.size&&confirm('¿Quitar '+selS.size+' canciones de tu biblioteca?')){[...selS].forEach(x=>by[x]&&rm(by[x]));endSel()}});
  bt('Descargar',async()=>{for(const x of selS)if(by[x])await dl(by[x]);toast('Descargas iniciadas')});if(Object.keys(tags).length){const tsl=el('select','sel');tsl.innerHTML=Object.keys(tags).map(n=>'<option>'+esc(n)+'</option>').join('');d.appendChild(tsl);bt('Etiquetar',()=>{const g=tsl.value;if(!g)return;selS.forEach(x=>{const m=mm(by[x]),a=m.tg||[];if(!a.includes(g))m.tg=[...a,g]});sv();endSel()})}selCount();return d}
/* Cola */
function drawQ(){const l=$('#ql');l.innerHTML='';ids.forEach(id=>{const t=by[id];if(!t)return;const r=el('div','r drow'),h=el('span','hd2','☰'),n=el('span');r.dataset.id=id;n.textContent=(id===cur?'● ':'')+nm(t);n.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer';n.onclick=()=>play(id);const x=el('button','btn','✕');x.onclick=()=>{ids=ids.filter(i=>i!==id);drawQ()};r.append(h,n,x);l.appendChild(r)});if(!l._dd){l._dd=1;dragSort(l,o=>{ids=o;skin(false)})}}
$('#fq').onclick=()=>{$('#cust').classList.remove('open');$('#qs').classList.toggle('open');drawQ()};
$('#fmore').addEventListener('click',()=>$('#qs').classList.remove('open'));

/* Rendimiento, partículas de pantalla, fondo ajustable y pestañas */
let Q=+(localStorage.getItem('mm-q')||2),perfM=localStorage.getItem('mm-perf')||'auto',ema=16,lastF=0,slow=0,PS=[],fxm='',sf=new Float32Array(40),pk=0,lastN,revOn=false;
if(perfM==='high')Q=2;if(perfM==='low'||perfM==='simple')Q=0;
const DQ=()=>[.7,1,Math.min(devicePixelRatio||1,1.5)][Q],FPS=()=>[30,45,60][Q],CAP=()=>[.5,.8,1][Q],PAm=()=>({l:.5,h:1.6}[(meta[cur]||{}).pa]||1),pcM=()=>(meta[cur]||{}).pc;
function pcol(k,i){const m=meta[cur]||{},p=m.pc||'';return p==='x'?(m.pcc||'#ffffff'):p==='w'?'#ffffff':p==='rb'?hex(performance.now()/8+(i!=null?i*37:Math.random()*360),90,62):p.length===2&&p[0]==='k'?k[+p[1]]:k[i!=null?i%2:Math.random()*k.length|0]}
function clr(){for(const id of['viz','fxc']){const z=$('#'+id);if(z.width)z.getContext('2d').clearRect(0,0,z.width,z.height)}}
function scr(bass,mid){if(perfM==='simple')return;const c=$('#fxc'),m=meta[cur]||{},mode=m.z2||'',sc=DQ()*.75,W=innerWidth,H=innerHeight,R=Math.random;
  if(c.width!==Math.round(W*sc)){c.width=Math.round(W*sc);c.height=Math.round(H*sc)}
  const g=c.getContext('2d');g.setTransform(sc,0,0,sc,0,0);g.clearRect(0,0,W,H);if(!mode)return;
  const key=mode+(m.pc||'')+(m.pcc||'');if(key!==fxm){PS=[];fxm=key}
  const k=cols(by[cur]),pa=PAm(),cap=CAP()*pa;
  if(mode==='floor'){const N=32,bw=W/N;g.lineCap='round';g.lineWidth=bw*.55;g.globalAlpha=.6;for(let i=0;i<N;i++){const kk=Math.abs(i+.5-N/2)/(N/2);sf[i]=sf[i]*.6+fd[2+Math.floor(kk*60)]/255*.4;g.strokeStyle=pcol(k,i);g.beginPath();g.moveTo(bw*(i+.5),H);g.lineTo(bw*(i+.5),H-H*.03-sf[i]*H*.24);g.stroke()}g.globalAlpha=1;return}
  g.globalCompositeOperation='lighter';
  if(mode==='stars'){while(PS.length<70*cap)PS.push({x:R()*W,y:R()*H,r:.8+R()*1.8,p:R()*6.28,i:PS.length});const t=performance.now()/700;PS.forEach(s=>{g.globalAlpha=.25+.75*Math.abs(Math.sin(t+s.p));g.fillStyle=pcol(k,s.i);g.beginPath();g.arc(s.x,s.y,s.r*(1+mid*1.6),0,6.283);g.fill()})}
  else if(mode==='smoke'){const n=Math.floor((bass*4+mid*2+(R()<.25?1:0))*pa);for(let i=0;i<n&&PS.length<36*cap;i++){const q=R()*4|0;PS.push({x:q&1?W:0,y:q&2?H:0,vx:(q&1?-1:1)*(.3+R()*.6),vy:(q&2?-1:1)*(.3+R()*.6),r:70+bass*90,l:1,c:pcol(k)})}
    PS=PS.filter(p=>p.l>0);for(const p of PS){p.x+=p.vx;p.y+=p.vy;p.r*=1.008;p.l-=.007;const spr=sprite(p.c);g.globalAlpha=Math.max(0,p.l)*.28;g.drawImage(spr,p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}
  else if(mode==='embers'){const n=Math.floor(bass*5*pa)+(R()<.35*pa?1:0);for(let i=0;i<n&&PS.length<110*cap;i++)PS.push({x:R()*W,y:H+6,vy:-(1+R()*2+bass*3),r:1.3+R()*2.4,l:1,w:R()*6.28,c:pcol(k)});
    PS=PS.filter(p=>p.l>0&&p.y>-10);for(const p of PS){p.w+=.05;p.x+=Math.sin(p.w)*.7;p.y+=p.vy;p.l-=.0045;g.globalAlpha=Math.max(0,p.l);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.fill()}}
  else if(mode==='rain'){const n=Math.floor((1+bass*3)*pa);for(let i=0;i<n&&PS.length<120*cap;i++)PS.push({x:R()*W,y:-20,vy:9+R()*7+bass*6,h:14+R()*18,c:pcol(k)});
    PS=PS.filter(p=>p.y<H+30);g.lineWidth=1.6;g.lineCap='round';g.globalAlpha=.55;for(const p of PS){p.y+=p.vy;g.strokeStyle=p.c;g.beginPath();g.moveTo(p.x,p.y-p.h);g.lineTo(p.x,p.y);g.stroke()}}
  else if(mode==='fire'){while(PS.length<22*cap)PS.push({x:R()*W,y:R()*H,a:R()*6.28,p:R()*6.28,r:2+R()*2.5,c:pcol(k)});const t=performance.now()/500;
    for(const p of PS){p.a+=(R()-.5)*.15;p.x=(p.x+Math.cos(p.a)*.7+W)%W;p.y=(p.y+Math.sin(p.a)*.7+H)%H;const b=Math.min(1,.35+.65*Math.abs(Math.sin(t+p.p))+bass*.4);g.fillStyle=p.c;g.globalAlpha=b*.25;g.beginPath();g.arc(p.x,p.y,p.r*3,0,6.283);g.fill();g.globalAlpha=b;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.fill()}}
  scr2(mode,g,W,H,k,bass,mid,cap,pa);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
/* Fondo: zoom, posición, transparencia, oscurecer, desenfoque */
function bgFx(m){const b=$('#bgm');b.style.opacity=m.bo??1;b.style.setProperty('--dm',m.dm??.8);const e=b.querySelector('img,video');if(e){e.style.transform='translate('+(m.bx||0)+'%,'+(m.by||0)+'%) scale('+(m.bz||1)+')';e.style.filter=m.bl?'blur('+m.bl+'px)':''}}
function coverFx(m){const c=$('#cv');if(!c)return;c.style.setProperty('--cx',(m.cx||0)+'%');c.style.setProperty('--cy',(m.cy||0)+'%');c.style.setProperty('--cz',m.cz||1)}
const bs=(id,k,f)=>$('#'+id).oninput=e=>{const t=by[cur];if(!t)return;const m=mm(t);m[k]=f(+e.target.value);sv();bgFx(m)};
bs('bz','bz',v=>v/100);bs('bo','bo',v=>v/100);bs('dm','dm',v=>v/100);bs('bl','bl',v=>v);
$('#z2').onchange=e=>setM('z2',e.target.value);$('#pc').onchange=e=>setM('pc',e.target.value);$('#pa').onchange=e=>setM('pa',e.target.value);
$('#pcc').oninput=e=>{const t=by[cur];if(!t)return;const m=mm(t);m.pcc=e.target.value;m.pc='x';$('#pc').value='x';sv()};
let adjMode='bg';
$('#badjb').onclick=e=>{e.stopPropagation();if(!cur||!hasCov('bg-'+cur))return alert('Primero elige un fondo: imagen o video.');adjMode='bg';const m=mm(by[cur]);if(m.b!=='media'){m.b='media';$('#cb').value='media';skin(false)}$('#badjTxt').textContent='Arrastra para mover el fondo · pellizca para hacer zoom';$('#cust').classList.remove('open');$('#full').classList.add('badj')};
$('#cadjb').onclick=e=>{e.stopPropagation();if(!cur)return;if(!hasCov(cur)&&!hasCov('th-'+cur))return alert('Primero elige una portada: imagen o video.');adjMode='cover';$('#badjTxt').textContent='Arrastra para mover la portada · pellizca para hacer zoom';$('#cust').classList.remove('open');$('#full').classList.add('badj')};
$('#bdone').onclick=e=>{e.stopPropagation();$('#full').classList.remove('badj');$('#cust').classList.add('open')};
const resetCrop=mode=>{const t=by[cur];if(!t)return;const m=mm(t);if(mode==='bg'){delete m.bx;delete m.by;delete m.bz;$('#bz').value=100;bgFx(m)}else{delete m.cx;delete m.cy;delete m.cz;coverFx(m)}sv()};
$('#bcen').onclick=()=>resetCrop('bg');$('#ccen').onclick=()=>resetCrop('cover');
(()=>{const o=$('#badj'),Pt=new Map();let d0=0,z0=1;const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const apply=m=>{if(adjMode==='bg')bgFx(m);else coverFx(m)};
  o.onpointerdown=e=>{if(e.target.closest('button'))return;o.setPointerCapture(e.pointerId);Pt.set(e.pointerId,[e.clientX,e.clientY]);if(Pt.size===2){const[a,b]=[...Pt.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1])||1;const m=mm(by[cur]);z0=(adjMode==='bg'?m.bz:m.cz)||1}};
  o.onpointermove=e=>{const p=Pt.get(e.pointerId);if(!p||!cur)return;const m=mm(by[cur]),isBg=adjMode==='bg';
    if(Pt.size===1){const dx=(e.clientX-p[0])/innerWidth*100,dy=(e.clientY-p[1])/innerHeight*100;if(isBg){m.bx=cl((m.bx||0)+dx,-150,150);m.by=cl((m.by||0)+dy,-150,150)}else{m.cx=cl((m.cx||0)+dx,-80,80);m.cy=cl((m.cy||0)+dy,-80,80)}}
    Pt.set(e.pointerId,[e.clientX,e.clientY]);
    if(Pt.size===2){const[a,b]=[...Pt.values()],zk=isBg?'bz':'cz';m[zk]=cl(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/d0,isBg?.5:1,isBg?5:3)}apply(m)};
  o.onpointerup=o.onpointercancel=e=>{Pt.delete(e.pointerId);sv();const m=meta[cur]||{};if(adjMode==='bg')$('#bz').value=(m.bz||1)*100};
  o.onwheel=e=>{e.preventDefault();const m=mm(by[cur]),isBg=adjMode==='bg',zk=isBg?'bz':'cz';m[zk]=cl((m[zk]||1)*(e.deltaY<0?1.08:.93),isBg?.5:1,isBg?5:3);apply(m);sv()}})();
/* Pestañas del panel de personalizar */
let showCustTab=()=>{};
const GR={Looks:'lkg lka',Disco:'aut cn ch cs k0 cg cm cp csh cr cimg cadjb ccen pl fr cf',Efectos:'cz z2 pc pcc pa ce tx',Fondo:'cb bimg bz bo dm bl badjb bf',Texto:'tf ta xt xs wv',Audio:'cx cfi cq la lbtn',Más:'timg tn tsel imm cac card tgc tgn'};
(()=>{const map={};for(const g in GR)GR[g].split(' ').forEach(i=>map[i]=g);let last='Disco';const rows=[...document.querySelectorAll('#cust>.r')];
  rows.forEach(r=>{const x=[...r.querySelectorAll('[id]')].find(e=>map[e.id]);last=x?map[x.id]:last;r.dataset.g=last});
  const bar=$('#stabs'),show=g=>{bar.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.textContent===g));rows.forEach(r=>r.classList.toggle('hid',r.dataset.g!==g))};showCustTab=show;
  Object.keys(GR).forEach(g=>{const b=el('button');b.textContent=g;b.onclick=()=>show(g);bar.appendChild(b)});show('Looks')})();
$('#qfxBtn').onclick=e=>{e.stopPropagation();if(!cur)return toast('Primero reproduce una canción');$('#qs').classList.remove('open');showCustTab('Audio');$('#cust').classList.add('open')};
document.addEventListener('visibilitychange',()=>{vsync();if(!document.hidden&&!raf)raf=requestAnimationFrame(tick)});

/* Duplicadas, descargas, arrastrar, gestos, bloqueo, estilo automático */
let dupOnly=false,dupIds=new Set(),locked=false,tt;
const nk=x=>x.toLowerCase().replace(/[^a-z0-9\u00c0-\uffff]+/g,'');
function calcDups(){const m={};tracks.forEach(t=>{(m[nk(t.name)]=m[nk(t.name)]||[]).push(t)});dupIds=new Set();Object.values(m).forEach(g=>{if(g.length>1)g.forEach(t=>dupIds.add(t.id))})}
function rmDups(){const m={},ex=[];tracks.forEach(t=>{const k=nk(t.name)+'|'+(t.size||0);(m[k]=m[k]||[]).push(t)});Object.values(m).forEach(g=>{if(g.length>1&&g[0].size)g.sort(cmp.add).slice(1).forEach(t=>ex.push(t))});
  if(!ex.length)return toast('No hay copias exactas (mismo nombre y tamaño)');if(!confirm('Se quitarán '+ex.length+' copias exactas y se conserva la primera de cada una. ¿Seguir?'))return;ex.forEach(rm);toast(ex.length+' copias quitadas');render()}
function toast(m,ms){const e=$('#toast');e.textContent=m;e.classList.remove('act');e.onclick=null;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>{e.classList.remove('on')},ms||2600)}
let updateShown=false,installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;const b=$('#inst');if(b)b.hidden=false});
addEventListener('appinstalled',()=>{installEvt=null;const b=$('#inst');if(b)b.hidden=true;toast('App instalada')});
function showUpdate(){if(updateShown)return;updateShown=true;const e=$('#toast');e.textContent='Nueva versión lista. Toca aquí para recargar.';clearTimeout(tt);e.classList.add('on','act');e.onclick=()=>{e.classList.remove('on','act');e.onclick=null;location.reload()}}
const EXT={'audio/mpeg':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/aac':'aac','audio/wav':'wav','audio/x-wav':'wav','audio/ogg':'ogg','audio/flac':'flac','audio/opus':'opus'};
async function dl(t){if(!t)return;try{const b=await loadTrackBlob(t);if(!b)throw 0;const a=el('a');a.href=URL.createObjectURL(b);a.download=t.fn||(nm(t)+'.'+(EXT[b.type]||'mp3'));document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Descargando '+nm(t))}catch(e){toast('No se pudo descargar')}}
$('#exp').onclick=exportAll;
/* Arrastrar y soltar (táctil y mouse) */
function dragSort(box,onDrop){let d=null;
  box.addEventListener('pointerdown',e=>{const h=e.target.closest('.hd2');if(!h)return;const row=h.closest('.drow');d=row;row.classList.add('dragging');box.setPointerCapture(e.pointerId);e.preventDefault()});
  box.addEventListener('pointermove',e=>{if(!d)return;let before=null;for(const r of[...box.children]){if(r===d)continue;const b=r.getBoundingClientRect();if(e.clientY<b.top+b.height/2){before=r;break}}box.insertBefore(d,before)});
  const end=()=>{if(!d)return;d.classList.remove('dragging');const o=[...box.children].map(r=>r.dataset.id);d=null;onDrop(o)};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end)}
function listRows(g,l){const ord=(lists[open]||[]).map(i=>by[i]).filter(t=>t&&l.includes(t));g.className='';g.innerHTML='';
  if(!ord.length){g.innerHTML="<div class='empty'>Lista vacía. Añade canciones con ＋ o con Seleccionar.</div>";return}
  ord.forEach(t=>{const r=el('div','row drow'),h=el('span','hd2','☰'),a=art(t),n=el('span');r.dataset.id=t.id;r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-label',nm(t));h.setAttribute('aria-hidden','true');a.style.cssText='width:44px;flex:none;border-radius:10px;font-size:20px';n.textContent=nm(t);n.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    const x=el('button','btn','✕');x.setAttribute('aria-label','Quitar de la lista');x.onclick=e=>{e.stopPropagation();lists[open]=lists[open].filter(i=>i!==t.id);sv();drawGrid()};r.append(h,a,n,x);
    r.onclick=e=>{if(e.target.closest('.hd2,button'))return;play(t.id,ord.map(o=>o.id),true)};r.onkeydown=e=>{if(e.target===r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();r.click()}};g.appendChild(r)});
  if(!g._dd){g._dd=1;dragSort(g,o=>{const n=lists[open]||[];lists[open]=o.concat(n.filter(i=>!o.includes(i)));sv()})}
  const c=$('#cnt');if(c)c.textContent=ord.length+' canciones'}
/* Gestos en el reproductor: deslizar, tocar, doble toque */
(()=>{const st=$('#stage');let x0=null,y0=0,tap=0,t2;st.style.touchAction='none';
  st.addEventListener('pointerdown',e=>{if(!locked){x0=e.clientX;y0=e.clientY}});st.addEventListener('pointercancel',()=>x0=null);
  st.addEventListener('pointerup',e=>{if(locked||x0==null)return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;
    if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)){dx<0?nx(false):pv();return}
    if(dy>90&&dy>Math.abs(dx)){$('#fclose').click();return}
    if(Math.abs(dx)<12&&Math.abs(dy)<12&&!$('#full').classList.contains('imm')){const n=Date.now();
      if(n-tap<300){clearTimeout(t2);tap=0;if(cur){toggleFav(cur);if(favs.has(cur))bigHeart()}}else{tap=n;t2=setTimeout(()=>{tap=0;tg()},300)}}})})();
/* Bloqueo contra toques accidentales (mantén pulsado el candado para desbloquear) */
const sk=p=>"<svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>"+p+"</svg>";
const LOCK=sk("<rect x='5' y='11' width='14' height='9' rx='2'/><path d='M8 11V8a4 4 0 0 1 8 0v3'/>"),UNL=sk("<rect x='5' y='11' width='14' height='9' rx='2'/><path d='M8 11V8a4 4 0 0 1 7.4-2'/>");
{const b=$('#flk');let lt,ju=false;const set=v=>{locked=v;$('#full').classList.toggle('locked',v);b.innerHTML=v?LOCK:UNL;b.setAttribute('aria-label',v?'Desbloquear (mantén pulsado)':'Bloquear');toast(v?'Bloqueado. Mantén pulsado el candado para desbloquear':'Desbloqueado')};
  b.innerHTML=UNL;b.onpointerdown=()=>{if(locked)lt=setTimeout(()=>{set(false);ju=true},700)};b.onpointerup=b.onpointerleave=()=>clearTimeout(lt);b.onclick=()=>{if(ju){ju=false;return}if(!locked)set(true)}}
/* Estilo automático según la foto, y sorpresa */
const hsl=(r,g,b)=>{r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2,s=d?d/(1-Math.abs(2*l-1)):0;let h=d?(mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4)*60:0;if(h<0)h+=360;return[h,s,l]};
async function frames(c){if(!c)return[];if(c.type==='image'){const im=new Image();im.src=c.url;try{await im.decode()}catch(e){return[]}return[im]}
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=c.url;const out=[];
  try{await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=no;setTimeout(no,4000)});const d=v.duration||1;
    for(const f of[.15,.45,.75]){await new Promise(ok=>{v.onseeked=ok;v.currentTime=d*f;setTimeout(ok,1500)});const k=document.createElement('canvas');k.width=k.height=64;k.getContext('2d').drawImage(v,0,0,64,64);out.push(k)}}catch(e){}
  v.removeAttribute('src');v.load();return out}
function kmeans(px,K){const d2=(p,c)=>(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;let C=[px[px.length>>1]];
  while(C.length<K){let best=null,bd=-1;for(let i=0;i<px.length;i+=3){const d=Math.min(...C.map(c=>d2(px[i],c)));if(d>bd){bd=d;best=px[i]}}C.push(best)}
  const asg=new Array(px.length).fill(0);
  for(let it=0;it<6;it++){px.forEach((p,i)=>{let b=0,bd=1e9;C.forEach((c,j)=>{const d=d2(p,c);if(d<bd){bd=d;b=j}});asg[i]=b});
    C=C.map((c,j)=>{let n=0,r=0,g=0,b=0;px.forEach((p,i)=>{if(asg[i]===j){n++;r+=p[0];g+=p[1];b+=p[2]}});return n?[r/n,g/n,b/n,n]:[c[0],c[1],c[2],0]})}
  return C}
async function analyze(c){const fr=await frames(c);if(!fr.length)return null;const px=[];let ls=0,l2=0,ss=0,n=0,ed=0,ctr=0,cn=0,edg=0,en=0;
  for(const f of fr){const cv=document.createElement('canvas');cv.width=cv.height=48;const x=cv.getContext('2d');let d;try{x.drawImage(f,0,0,48,48);d=x.getImageData(0,0,48,48).data}catch(e){continue}let prev=0;
    for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],l=(.299*r+.587*g+.114*b)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),p=i>>2,X=p%48,Y=(p/48)|0;px.push([r,g,b]);ls+=l;l2+=l*l;ss+=mx?(mx-mn)/mx:0;n++;if(X&&Math.abs(l-prev)>.18)ed++;prev=l;if(X>12&&X<36&&Y>12&&Y<36){ctr+=l;cn++}else{edg+=l;en++}}}
  if(!n)return null;const lum=ls/n,K=kmeans(px,5).filter(o=>o[3]>0).map(o=>({share:o[3]/n,hsl:hsl(o[0],o[1],o[2])})),acc=[];
  K.map(o=>({...o,sc:o.hsl[1]*(.35+Math.sqrt(o.share))*(o.hsl[2]>.2&&o.hsl[2]<.9?1:.4)})).sort((a,b)=>b.sc-a.sc).forEach(o=>{if(acc.length<3&&o.hsl[1]>.18&&acc.every(a=>{const dh=Math.abs(a.hsl[0]-o.hsl[0]);return Math.min(dh,360-dh)>25}))acc.push(o)});
  return{lum,con:Math.sqrt(Math.max(0,l2/n-lum*lum)),sat:ss/n,edge:ed/n,focus:(cn?ctr/cn:lum)-(en?edg/en:lum),acc}}
async function autoStyle(id){const t=by[id];if(!t)return;const c=await loadCov(id);let A2=null;try{A2=await analyze(c)}catch(e){}
  A2=A2||{lum:.5,con:.4,sat:.5,edge:.1,focus:0,acc:[]};const m=mm(t),nz=t.name.toLowerCase(),hv=hash(t.name)%2,
    h=A2.acc.length?A2.acc[0].hsl[0]:hu(t),mono=A2.sat<.16||(!A2.acc.length&&c),dark=A2.lum<.33,bright=A2.lum>.62,vivid=A2.sat>.42,busy=A2.edge>.13,
    warm=h<50||h>=335,green=h>=75&&h<165,cold=h>=165&&h<265,pink=h>=265&&h<335;let R;
  if(mono)R={mood:'monocromo',s:'glass',g:'linear',z:busy?'ripple':'bars',z2:busy?'scan':'smoke',be:'zoom',mo:'sway',b:'black',pc:'w'};
  else if(green&&vivid)R={mood:'tóxico',s:'custom',g:'conic',z:'bars',z2:'matrix',be:'glitch',mo:'spin',b:'grad'};
  else if(warm&&(dark||vivid))R={mood:'fuego',s:'aurora',g:'conic',z:dark?'sparks':'rays',z2:'embers',be:'shake',mo:'spin',b:'grad'};
  else if(cold)R={mood:'hielo',s:'crystal',g:'radial',z:hv?'ripple':'wave',z2:dark?'stars':'aurora',be:'zoom',mo:'float',b:'grad'};
  else if(pink&&dark)R={mood:'neón',s:'neon',g:'linear',z:'wave',z2:hv?'rain':'lightning',be:'glitch',mo:'spin',b:'grad'};
  else if(bright)R={mood:'pastel',s:'custom',g:'radial',z:'orbit',z2:hv?'petals':'bubbles',be:'tilt',mo:'float',b:'grad'};
  else R={mood:'intenso',s:'galaxy',g:'conic',z:'vapor',z2:hv?'confetti':'fire',be:'strobe',mo:'spin',b:'grad'};
  if(/slowed|reverb|lofi|lo-fi|chill/.test(nz)){R.mo='float';m.sp=14;if(R.z2==='embers')R.z2='smoke'}
  if(/sped|nightcore|speed/.test(nz)){R.be='strobe';m.sp=4}
  if(/phonk|montagem|baile|bailo|funk|batida|ritmad|trav/.test(nz)&&R.be!=='glitch')R.be='shake';
  let k=mono?['#ffffff','#b8bdc9','#6b7283']:A2.acc.map(o=>hex(o.hsl[0],Math.max(65,Math.min(96,o.hsl[1]*100+15)),Math.max(52,Math.min(66,o.hsl[2]*100))));
  if(!k.length)k=cols(t);const fl=[hex(h+28,88,60),hex(h-28,88,60)];while(k.length<3)k.push(fl[k.length-1]);
  Object.assign(m,{md:R.mood,k:k.slice(0,3),s:R.s,g:R.g,z:R.z,z2:R.z2,be:R.be,mo:c&&c.type==='video'?'none':R.mo,b:R.b,r:vivid||dark?2:1});
  if(R.pc)m.pc=R.pc;else delete m.pc;if(busy)m.pa='l';else delete m.pa;return R.mood}
const pick=a=>a[Math.random()*a.length|0];
function surprise(id){const t=by[id];if(!t)return;const m=mm(t),h=Math.random()*360,sc=pick([[0,30,60],[0,120,240],[0,180,30],[0,40,-40]]),S=80+Math.random()*15,Lg=54+Math.random()*10;
  Object.assign(m,{h:Math.round(h),k:sc.map(d=>hex(h+d,S,Lg)),s:pick(['custom','custom','aurora','rings','glass','vinyl','neon','crystal','galaxy','holo','plasma','grid','metal','candy']),g:pick(['linear','radial','conic']),sh:pick(['','','squircle','hexagon','diamond']),mo:covType(id)==='video'?'none':pick(['','','sway','float']),sp:pick(['','',14,4]),z:pick(['wave','bars','vapor','sparks','snow','ripple','rays','orbit']),be:pick(['','shake','flash','glitch','zoom','tilt','strobe','invert']),r:pick([1,2]),b:pick(['grad','grad','auto','black']),a:pick([1,'']),z2:pick(['floor','smoke','stars','embers','rain','fire','aurora','matrix','bubbles','petals','confetti','lightning','scan','synth','snowfall','sparkles',''])});
  Object.keys(m).forEach(x=>{if(m[x]===''||m[x]===undefined)delete m[x]})}
const refresh=msg=>{sv();if(cur){skin(true);fill(by[cur])}drawGrid();toast(msg)};
$('#aut').onclick=async()=>{if(!cur)return toast('Primero reproduce una canción');const md=await autoStyle(cur);refresh('Auto: ambiente «'+md+'»')};
$('#sur').onclick=()=>{if(!cur)return toast('Primero reproduce una canción');surprise(cur);refresh('¡Sorpresa!')};
async function allStyle(f){if(!tracks.length||!confirm('Esto cambia el estilo de todas tus canciones. Podrás restablecer cada una después. ¿Seguir?'))return;for(const t of tracks)await f(t.id);refresh('Listo: '+tracks.length+' canciones')}

$('#cfile').addEventListener('change',e=>{const f=e.target.files[0];if(f&&cur&&localStorage.getItem('mm-ac')==='1'){const id=cur;setTimeout(async()=>{const md=await autoStyle(id);refresh('Auto: ambiente «'+md+'»')},700)}},true);
const vz={a:0,t:0};
function scr2(mode,g,W,H,k,bass,mid,cap,pa){const R=Math.random,t=performance.now()/1000;
  if(mode==='aurora'){g.lineCap='round';k.forEach((c,i)=>{const y0=H*(.22+i*.11);[80,46,20].forEach((w,j)=>{g.lineWidth=w;g.strokeStyle=c;g.globalAlpha=(.05+bass*.07)*(1+j*.5);g.beginPath();for(let x=0;x<=W;x+=20){const y=y0+Math.sin(x/W*5+t*.6+i*2)*H*.06+Math.sin(x/W*11-t*.9+i)*H*.025;x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()})})}
  else if(mode==='matrix'){const nc=Math.floor(W/18*Math.min(1,cap));while(PS.length<nc)PS.push({x:R()*W,y:R()*H,v:2+R()*4});g.font='14px monospace';const ch='01アイウエオカキクケコ';
    PS.forEach((p,i)=>{p.y+=p.v*(1+bass*2.5);if(p.y>H+120){p.y=-R()*H*.3;p.x=R()*W}g.fillStyle=pcol(k,i);for(let j=0;j<7;j++){g.globalAlpha=(1-j/7)*.7;g.fillText(ch[(i*3+j+(t*8|0))%ch.length],p.x,p.y-j*15)}})}
  else if(mode==='bubbles'){if(PS.length<40*cap&&R()<.3+bass)PS.push({x:R()*W,y:H+20,r:5+R()*18,vy:.6+R()*1.2,w:R()*6,c:pcol(k)});PS=PS.filter(p=>p.y>-30);g.lineWidth=1.6;
    PS.forEach(p=>{p.y-=p.vy*(1+bass);p.w+=.03;p.x+=Math.sin(p.w)*.6;g.globalAlpha=.5;g.strokeStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.stroke();g.globalAlpha=.2;g.fillStyle=p.c;g.beginPath();g.arc(p.x-p.r*.3,p.y-p.r*.3,p.r*.25,0,6.283);g.fill()})}
  else if(mode==='petals'||mode==='confetti'){const pe=mode==='petals';if(PS.length<(pe?45:90)*cap&&R()<.25+bass*(pe?.2:1))PS.push({x:R()*W,y:-12,vy:(pe?.8:2)+R()*1.5,w:R()*6,a:R()*6,s:pe?7+R()*7:5+R()*6,c:pe?pcol(k):'hsl('+(R()*360|0)+' 90% 62%)'});PS=PS.filter(p=>p.y<H+20);
    PS.forEach(p=>{p.y+=p.vy;p.w+=.04;p.a+=pe?.03:.12;p.x+=Math.sin(p.w)*(pe?1.1:.8);g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=.85;g.fillStyle=p.c;if(pe){g.beginPath();g.ellipse(0,0,p.s,p.s*.5,0,0,6.283);g.fill()}else g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore()})}
  else if(mode==='scan'){g.globalCompositeOperation='source-over';g.fillStyle='#000';g.globalAlpha=.16;for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1.5);const y2=(t*90)%(H+160)-80,gr=g.createLinearGradient(0,y2,0,y2+80);gr.addColorStop(0,'#fff0');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#fff0');g.globalAlpha=.05+bass*.06;g.fillStyle=gr;g.fillRect(0,y2,W,80);
    const v=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);v.addColorStop(0,'#0000');v.addColorStop(1,'#000');g.globalAlpha=.55;g.fillStyle=v;g.fillRect(0,0,W,H)}
  else if(mode==='synth'){g.globalCompositeOperation='source-over';const hz=H*.6,sky=g.createLinearGradient(0,hz-150,0,hz);sky.addColorStop(0,'#0000');sky.addColorStop(1,'#ff2e8833');g.fillStyle=sky;g.fillRect(0,hz-150,W,150);g.strokeStyle=k[1]||'#ff2e88';g.lineWidth=1;for(let i=0;i<=14;i++){const x=i/14*W;g.globalAlpha=.45;g.beginPath();g.moveTo(W/2+(x-W/2)*.12,hz);g.lineTo(x,H);g.stroke()}const tt=(t*.6)%1;for(let j=0;j<9;j++){const f=(j+tt)/9,y=hz+(H-hz)*f*f;g.globalAlpha=.2+f*.5;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.globalAlpha=1}
  else if(mode==='snowfall'){if(PS.length<95*cap&&R()<.4*pa)PS.push({x:R()*W,y:-10,vy:.5+R()*1.3,r:1+R()*2,w:R()*6,c:pcol(k)});PS=PS.filter(p=>p.y<H+10);PS.forEach(p=>{p.y+=p.vy;p.w+=.02;p.x+=Math.sin(p.w)*.5;g.globalAlpha=.7;g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r,0,6.283);g.fill()})}
  else if(mode==='sparkles'){const n=Math.floor(22*cap);while(PS.length<n)PS.push({x:R()*W,y:R()*H,r:1.6+R()*3,p:R()*6.28,i:PS.length});const tt=performance.now()/650;PS.forEach((p,i)=>{const a=Math.sin(tt+p.p);if(a<.2)return;g.globalAlpha=a*.8;g.strokeStyle=pcol(k,i);g.lineWidth=1.4;const r=p.r*(1+a*1.4);g.beginPath();g.moveTo(p.x-r,p.y);g.lineTo(p.x+r,p.y);g.moveTo(p.x,p.y-r);g.lineTo(p.x,p.y+r);g.stroke()})}
  else if(mode==='lightning'){if(bass>.55&&R()<.3&&PS.length<4){const pts=[];let x=R()*W,y=0;while(y<H*(.5+R()*.4)){pts.push([x,y]);x+=(R()-.5)*90;y+=25+R()*35}PS.push({pts,l:1,c:pcol(k)})}PS=PS.filter(p=>p.l>0);
    PS.forEach(p=>{p.l-=.09;g.globalAlpha=Math.max(0,p.l);g.strokeStyle='#ffffff';g.lineWidth=2.4;g.beginPath();p.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();g.strokeStyle=p.c;g.lineWidth=7;g.globalAlpha=Math.max(0,p.l)*.35;g.stroke()});
    if(PS.length&&PS[PS.length-1].l>.85){g.globalAlpha=.08;g.fillStyle=k[0];g.fillRect(0,0,W,H)}}}

let sh,pan,hp,lp,lfo,lg,dly,fbk,dg,comp,echoOn=false;
const FX={'':{},slow:{r:.85,rev:.55},ssl:{r:.72,rev:.7,lp:6000,eq:[4,2,0,-2,-3]},vapor:{r:.8,rev:.6,lp:9000},fast:{r:1.25},nc:{r:1.35,eq:[0,0,0,2,3]},rev:{rev:.55},bass:{eq:[12,6,0,0,0]},phonk:{drv:35,eq:[9,4,0,2,0],rev:.2},echo:{echo:.45},d8:{pan:1,rev:.15},radio:{hp:420,lp:3400},muff:{lp:700,eq:[6,2,0,0,0]},sat:{drv:80},lofi:{r:.93,lp:4200,rev:.22,eq:[2,1,0,-2,-4]},concert:{rev:.42,eq:[3,1,0,1,2]}};
const dcurve=a=>{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(1+a)*x/(1+a*Math.abs(x))}return c};
const FXMETA=[['','Normal','Sin cambios en la canción.','✦'],['slow','Slowed + reverb','Lento y con eco','🐢'],['ssl','Súper slowed','Muy lento y profundo','🌙'],['vapor','Vaporwave','Lento con filtro retro','🌴'],['fast','Sped up','Un poco más rápido','⚡'],['nc','Nightcore','Rápido y más agudo','✨'],['rev','Solo reverb','Eco suave','🌫️'],['bass','Bass boost','Más graves','🔊'],['phonk','Phonk','Graves + saturación','🔥'],['echo','Eco','Repetición','🔁'],['d8','8D','Gira entre oídos','🎧'],['radio','Radio','Como por teléfono','📻'],['muff','Otra habitación','Apagado y lejano','🚪'],['sat','Saturación','Distorsión','🎛️'],['lofi','Lo-fi','Suave, cálido y con eco','📼'],['concert','Concierto','Reverb amplio y vivo','🎤']];
const FXMAP=Object.fromEntries(FXMETA.map(x=>[x[0],x]));
function syncFxUI(){const t=by[cur],m=t?(meta[t.id]||{}):{},val=m.fx||'',fm=FXMAP[val]||FXMAP[''];const cx=$('#cx'),qfx=$('#qfx');if(cx&&cx.value!==val)cx.value=val;if(qfx&&qfx.value!==val)qfx.value=val;
  document.querySelectorAll('#fxGrid .fx-card').forEach(b=>{const on=b.dataset.fx===val;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')});
  const now=$('#fxNow');if(now)now.textContent=fm[1];const hint=$('#fxHint');if(hint)hint.textContent=fm[2];const cfi=$('#cfi');if(cfi&&document.activeElement!==cfi)cfi.value=m.fi||100;const out=$('#cfiOut');if(out)out.textContent=(+((cfi&&cfi.value)||m.fi||100))+'%';const lbl=$('#qfxLbl');if(lbl)lbl.textContent=fm[1]}
(()=>{const g=$('#fxGrid');if(!g)return;FXMETA.forEach(([k,label,sub,ico])=>{const b=el('button','fx-card');b.type='button';b.dataset.fx=k;b.setAttribute('role','radio');b.setAttribute('aria-checked','false');const i=el('span','fx-ico');i.textContent=ico;i.setAttribute('aria-hidden','true');const tx=el('span','fx-tx'),bb=el('b'),sp=el('span');bb.textContent=label;sp.textContent=sub;tx.append(bb,sp);b.append(i,tx);b.onclick=()=>{const s=$('#cx');s.value=k;s.dispatchEvent(new Event('change'))};g.appendChild(b)})})();
$('#qfx').innerHTML=$('#cx').innerHTML;$('#qfx').onchange=e=>{setM('fx',e.target.value);$('#cx').value=e.target.value;syncFxUI()};
$('#cfi').oninput=e=>{const v=+e.target.value;const out=$('#cfiOut');if(out)out.textContent=v+'%';setM('fi',v===100?'':v)};
function renderRateStars(){const box=$('#rateStars');if(!box)return;box.innerHTML='';const r=cur?((meta[cur]||{}).rate||0):0;for(let i=1;i<=5;i++){const b=el('button','star'+(i<=r?' on':''));b.type='button';b.textContent='★';b.setAttribute('role','radio');b.setAttribute('aria-checked',i<=r?'true':'false');b.setAttribute('aria-label',i+' estrella'+(i>1?'s':''));b.onclick=()=>{if(!cur)return;const m=mm(by[cur]),v=(m.rate||0)===i?0:i;if(v)m.rate=v;else delete m.rate;sv();renderRateStars()};box.appendChild(b)}}
function renderFxTpl(){const sel=$('#fxsel');if(!sel)return;const ks=Object.keys(fxTpl);sel.innerHTML=ks.length?ks.map(n=>'<option>'+esc(n)+'</option>').join(''):'<option value="">(sin presets)</option>'}
function setFxBypass(v,skip){fxBypass=!!v;const b=$('#fxAB');if(b){b.classList.toggle('on',fxBypass);b.setAttribute('aria-pressed',fxBypass?'true':'false');b.textContent=fxBypass?'A/B: escuchando original':'A/B: escuchar sin efecto'}if(!skip)applyFx()}
function openSearch(kind,id){const t=by[id||cur];if(!t)return toast('Primero elige una canción');const m=meta[t.id]||{},title=nm(t),artist=m.ar||(splitName(t)?splitName(t)[1].trim():''),album=m.al||'',q=kind==='img'?[artist,album||title,'portada'].filter(Boolean).join(' '):[artist,title].filter(Boolean).join(' ');const url=kind==='img'?'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(q):'https://www.youtube.com/results?search_query='+encodeURIComponent(q);window.open(url,'_blank','noopener,noreferrer')}
$('#gimg').onclick=()=>openSearch('img');$('#gyt').onclick=()=>openSearch('youtube');
$('#fxsv').onclick=()=>{const n=$('#fxn').value.trim();if(!n||!cur)return toast('Escribe un nombre y elige una canción');const m=meta[cur]||{};fxTpl[n]={fx:m.fx||'',fi:m.fi||100,q:m.q||''};sv();$('#fxn').value='';renderFxTpl();$('#fxsel').value=n;toast('Preset guardado')};
$('#fxap').onclick=()=>{const n=$('#fxsel').value;if(!cur||!fxTpl[n])return toast('Elige un preset');const m=mm(by[cur]),p=fxTpl[n];if(p.fx)m.fx=p.fx;else delete m.fx;if(p.fi&&p.fi!==100)m.fi=p.fi;else delete m.fi;if(p.q)m.q=p.q;else delete m.q;setFxBypass(false,true);sv();$('#cx').value=m.fx||'';$('#cfi').value=m.fi||100;$('#cq').value=m.q||'';syncFxUI();applyFx();toast('Preset aplicado')};
$('#fxdl').onclick=()=>{const n=$('#fxsel').value;if(!n||!fxTpl[n])return;delete fxTpl[n];sv();renderFxTpl();toast('Preset borrado')};
$('#fxAB').onclick=()=>setFxBypass(!fxBypass);renderFxTpl();

/* Iconos de listas */
let lic={};
let listCovT=0;
function listRefreshCov(){if(view!=='lists'||open)return;clearTimeout(listCovT);listCovT=setTimeout(()=>{if(view==='lists'&&!open)render()},150)}
const coverUrl=x=>{const tid=x.id,th='th-'+tid,mt=covType(tid),tt=covType(th),cid=mt==='image'?tid:tt==='image'?th:null;if(!cid)return null;const c=cov[cid];if(c)return c.url;loadCov(cid).then(z=>{if(z)listRefreshCov()});return null};
function dsc(x,l,sz,z,cls){const d=el('div','dsc'+(cls?' '+cls:''));d.style.cssText='left:'+l+'px;width:'+sz+'px;height:'+sz+'px;top:'+(64-sz)/2+'px;z-index:'+z;if(x){d.style.setProperty('--h',hu(x));const u=coverUrl(x);if(u)d.style.backgroundImage='url('+u+')'}else if(!cls)d.classList.add('emp');return d}
function sqr(x,l,t,sz,z){const d=el('div','sqr');d.style.cssText='left:'+l+'px;top:'+t+'px;width:'+sz+'px;height:'+sz+'px;z-index:'+z;if(x){d.style.setProperty('--h',hu(x));const u=coverUrl(x);if(u)d.style.backgroundImage='url('+u+')';else d.textContent='♪'}else d.textContent='♪';return d}
function listIcon(n){const ts=(lists[n]||[]).map(i=>by[i]).filter(Boolean),I=lic[n]||{},c=I.c||hex(hash(n),70,55);let t=I.t||'auto';if(t==='auto')t=ts.length>3?'album':'discs';
  const w=el('div','lic');w.style.setProperty('--lc',c);
  if(t==='discs'){const k=Math.min(3,Math.max(1,ts.length)),cfg={1:[[20,56]],2:[[8,50],[38,50]],3:[[2,46],[26,46],[50,46]]}[k];cfg.forEach(([l,sz],i)=>w.appendChild(dsc(ts[i],l,sz,10-i)))}
  else if(t==='album'){w.appendChild(dsc(ts[1]||ts[0],36,52,1));w.appendChild(sqr(ts[0],4,4,56,2))}
  else if(t==='stack'){const P=[[4,10],[14,6],[24,2]];for(let i=Math.min(3,Math.max(1,ts.length))-1;i>=0;i--)w.appendChild(sqr(ts[i],P[i][0],P[i][1],44,10-i))}
  else if(t==='vinyl'){const d=dsc(null,18,60,1,'vin'),lb=el('span','lbl'),u=ts[0]&&coverUrl(ts[0]);if(u)lb.style.backgroundImage='url('+u+')';d.appendChild(lb);w.appendChild(d)}
  else if(t==='cd')w.appendChild(dsc(null,20,56,1,'cdd'));
  else if(t==='cassette')w.innerHTML="<svg viewBox='0 0 96 64' width='96' height='64' aria-hidden='true'><rect x='4' y='6' width='88' height='52' rx='7' fill='"+c+"'/><rect x='12' y='12' width='72' height='26' rx='4' fill='#fff' opacity='.92'/><circle cx='34' cy='25' r='7' fill='#2a2a35'/><circle cx='62' cy='25' r='7' fill='#2a2a35'/><circle cx='34' cy='25' r='2.5' fill='#fff'/><circle cx='62' cy='25' r='2.5' fill='#fff'/><path d='M20 46h56l-5 9H25z' fill='#00000040'/><circle cx='28' cy='50' r='2' fill='#fff8'/><circle cx='68' cy='50' r='2' fill='#fff8'/></svg>";
  return w}
function listCard(n){const box=el('div','lcard'),r=el('div','row lrow'),tx=el('div'),b=el('b'),sp=el('span'),ed=el('button','btn','Personalizar'),k=lists[n].length;
  b.textContent=n;sp.textContent=k+(k===1?' canción':' canciones');sp.style.color='var(--mu)';tx.append(b,sp);tx.style.cssText='flex:1;min-width:0;display:flex;flex-direction:column';
  r.append(listIcon(n),tx,ed);r.onclick=e=>{if(e.target.closest('button'))return;open=n;render()};
  const pn=el('div','led');pn.hidden=true;pn.innerHTML="<label>Icono <select class='sel'><option value='auto'>Automático</option><option value='discs'>Discos</option><option value='album'>Álbum</option><option value='cassette'>Cassette</option><option value='vinyl'>Vinilo</option><option value='cd'>CD</option><option value='stack'>Pila de portadas</option></select></label><label>Color <input type='color'></label><label>Nombre <input class='in'></label><button class='btn m'>Guardar</button>";
  const se=pn.querySelector('select'),co=pn.querySelector('input[type=color]'),ni=pn.querySelector('.in'),gb=pn.querySelector('button'),I=lic[n]||{};se.value=I.t||'auto';co.value=I.c||hex(hash(n),70,55);ni.value=n;
  ed.onclick=e=>{e.stopPropagation();pn.hidden=!pn.hidden};
  gb.onclick=()=>{const nn=ni.value.trim()||n;if(nn!==n&&lists[nn])return toast('Ya existe una lista con ese nombre');lic[nn]={t:se.value,c:co.value};if(nn!==n){lists[nn]=lists[n];delete lists[n];delete lic[n]}sv();render()};
  box.append(r,pn);return box}

/* v14: looks, reproductores, filtros, título, forma de onda, modo simple */
let tiltOn=localStorage.getItem('mm-tilt')==='1',hapt=localStorage.getItem('mm-hapt')==='1',lastLook='';
document.documentElement.dataset.perf=perfM;document.documentElement.dataset.tr=localStorage.getItem('mm-tr')||'';
function setPerf(v){if(v==='simple'&&perfM!=='simple')try{localStorage.setItem('mm-perf-prev',perfM)}catch(x){}perfM=v;try{localStorage.setItem('mm-perf',v)}catch(x){}
  Q=v==='high'?2:(v==='low'||v==='simple')?0:Math.min(Q,2);P=[];PS=[];document.documentElement.dataset.perf=v;if($('#pf'))$('#pf').value=v;if($('#simp'))$('#simp').checked=v==='simple';
  try{clr()}catch(e){}vsync();titleFx();if(!raf)raf=requestAnimationFrame(tick);toast(v==='simple'?'Modo simple activado':'Modo de rendimiento: '+v)}
function setTilt(on){tiltOn=on;try{localStorage.setItem('mm-tilt',on?'1':'0')}catch(x){}const f=$('#full');if(on){f.dataset.tilt='1';if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})}else delete f.dataset.tilt}
if(tiltOn)$('#full').dataset.tilt='1';
addEventListener('deviceorientation',e=>{if(!tiltOn||perfM==='simple')return;const f=$('#full');f.style.setProperty('--tx',Math.max(-1,Math.min(1,(e.gamma||0)/30)));f.style.setProperty('--ty',Math.max(-1,Math.min(1,((e.beta||0)-45)/30)))});
const ARM="<svg viewBox='0 0 100 100' aria-hidden='true'><circle cx='88' cy='12' r='9' fill='#bbb'/><path d='M88 12 L28 78' stroke='#ddd' stroke-width='5' stroke-linecap='round'/><rect x='17' y='72' width='18' height='10' rx='3' transform='rotate(-40 26 77)' fill='#eee'/></svg>";
function buildPl2(t,m){const p=$('#pl2'),pl=m.pl||'',u=coverUrl(t);p.innerHTML='';
  if(pl==='cassette'){p.innerHTML="<div class='cas'><i class='cscrew a'></i><i class='cscrew b'></i><i class='cscrew c'></i><i class='cscrew d'></i><div class='lb'></div><div class='cwin'><i class='rl'></i><i class='rl'></i></div><div class='cw'><span></span><span></span><span></span></div></div>";if(u)p.querySelector('.lb').style.backgroundImage='url('+u+')'}
  else if(pl==='spk'){p.innerHTML="<div class='bx'><div class='scr'></div><i class='wf l'></i><i class='wf r'></i><span class='btw l'></span><span class='btw r'></span></div>";if(u)p.querySelector('.scr').style.backgroundImage='url('+u+')'}
  $('#arm').innerHTML=pl==='vinyl'?ARM:''}
setInterval(()=>{const a=$('#arm');if(!a||(meta[cur]||{}).pl!=='vinyl')return;const on=!A.paused&&A.duration;a.style.transform='rotate('+(on?(-4+A.currentTime/A.duration*14):-30)+'deg)'},400);
function cvText(t,m){const cv=$('#cv');cv.querySelectorAll('.ctx,.stk').forEach(e=>e.remove());if(m.xt){const e=el('span','ctx');e.textContent=m.xt;cv.appendChild(e)}if(m.xs){const e=el('span','stk');e.textContent=m.xs;cv.appendChild(e)}}
function skinX(t,m,k,rb){const r=document.documentElement,st=$('#stage'),d=$('#disc'),c0=k[0];
  st.dataset.pl=m.pl||'';d.dataset.pl=m.pl||'';d.dataset.fr=m.fr||'';$('#cv').dataset.f=m.cf||'';$('#bgm').dataset.f=m.bf||'';$('#tex').dataset.t=m.tx||'';
  r.style.setProperty('--hr',(hsl(parseInt(c0.slice(1,3),16),parseInt(c0.slice(3,5),16),parseInt(c0.slice(5,7),16))[0]-40)+'deg');
  $('#full .sk').classList.toggle('wv',!!m.wv);buildPl2(t,m);cvText(t,m);if(m.wv)loadWf(t);
  if(rb&&perfM!=='simple')for(const e of[$('#cv'),$('#ft'),$('#pl2')]){e.classList.remove('tin');void e.offsetWidth;e.classList.add('tin')}}
function titleFx(t){t=t||by[cur];const p=$('#ft');if(!t)return;const m=meta[t.id]||{},txt=nm(t),sp=el('span');p.dataset.f=m.tf||'';p.dataset.a=m.ta||'';p.classList.remove('mq');p.innerHTML='';
  if(m.ta==='wave'){[...txt].forEach((ch,i)=>{const l=el('span');l.textContent=ch===' '?'\u00a0':ch;l.style.setProperty('--i',i);sp.appendChild(l)})}else sp.textContent=txt;p.appendChild(sp);
  if(m.ta!=='wave'&&perfM!=='simple'){const w=p.clientWidth,sw=sp.offsetWidth;if(w&&sw>w+2){p.classList.add('mq');p.style.setProperty('--dx',-(sw-w)+'px')}}}
/* Forma de onda en la barra de avance */
const wf={};
async function loadWf(t){if(wf[t.id]){drawWf();return}let a=null;
  try{if(perfM==='auto'||perfM==='high'){const sz=t.size||0;if(sz&&sz<22e6){const bl=await loadTrackBlob(t);if(!bl)throw 0;const buf=await bl.arrayBuffer(),b=await new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100).decodeAudioData(buf),d=b.getChannelData(0),N=140,st=Math.floor(d.length/N),o=[];
    for(let i=0;i<N;i++){let mx=0;for(let j=i*st;j<(i+1)*st;j+=Math.max(1,st>>6))mx=Math.max(mx,Math.abs(d[j]||0));o.push(mx)}const top=Math.max(...o)||1;a=o.map(v=>v/top)}}}catch(e){}
  if(!a){const h=hash(t.name);a=Array.from({length:140},(_,i)=>.25+.75*Math.abs(Math.sin(i*.37+h)*Math.sin(i*.11+h*2)))}wf[t.id]=a;drawWf()}
function drawWf(p){const c=$('#wfc');if(!c||!cur||!wf[cur]||!(meta[cur]||{}).wv)return;const w=c.clientWidth,h=c.clientHeight,d=devicePixelRatio>1?2:1;if(!w)return;if(c.width!==w*d){c.width=w*d;c.height=h*d}
  const g=c.getContext('2d'),a=wf[cur],n=a.length,bw=w*d/n,pr=p==null?(A.duration?A.currentTime/A.duration:0):p,k=cols(by[cur]);g.clearRect(0,0,c.width,c.height);
  for(let i=0;i<n;i++){const hh=Math.max(3,a[i]*c.height*.9);g.fillStyle=i/n<pr?k[0]:'#ffffff55';g.fillRect(i*bw+1,(c.height-hh)/2,Math.max(1,bw-2),hh)}}
/* Galería de looks */
const LOOKS={
 'Cyberpunk':{k:['#00f0ff','#ff2bd6','#7a2bff'],s:'neon',g:'linear',z:'wave',z2:'rain',be:'glitch',mo:'spin',b:'grad',cf:'vhs',tf:'neon',ta:'glitch',tx:'grain',r:2},
 'Vaporwave':{k:['#ff71ce','#01cdfe','#b967ff'],s:'custom',g:'linear',z:'orbit',z2:'stars',be:'tilt',mo:'float',b:'grad',cf:'duo',tf:'eleg',ta:'glow',tx:'leak',pl:'cd'},
 'Phonk fuego':{k:['#ff3b1f','#ff9a1f','#7a0a00'],s:'aurora',g:'conic',z:'sparks',z2:'embers',be:'shake',mo:'spin',b:'black',cf:'glow',tf:'graf',ta:'pulse',tx:'vig',pl:'vinyl',r:2},
 'Atardecer anime':{k:['#ff9a8b','#ff6a88','#ffd36b'],s:'galaxy',g:'radial',z:'orbit',z2:'petals',be:'tilt',mo:'float',b:'grad',tf:'cursiva',tx:'bokeh'},
 'Lo-fi habitación':{k:['#f4a261','#2a9d8f','#264653'],s:'glass',g:'linear',z:'bars',z2:'bubbles',be:'zoom',mo:'sway',b:'grad',cf:'sepia',tf:'pix',tx:'grain',pl:'cassette'},
 'Hielo ártico':{k:['#8ecae6','#219ebc','#e0fbfc'],s:'crystal',g:'radial',z:'ripple',z2:'aurora',be:'zoom',mo:'float',b:'grad',tf:'eleg',tx:'vig',pl:'cd'},
 'Matrix':{k:['#00ff41','#00a82a','#003b00'],s:'custom',g:'conic',z:'bars',z2:'matrix',be:'glitch',mo:'none',b:'black',cf:'duo',tf:'pix',ta:'glitch',tx:'grain'},
 'Gótico B/N':{k:['#ffffff','#9aa0b0','#444a58'],s:'glass',g:'linear',z:'rays',z2:'smoke',be:'flash',mo:'sway',b:'black',cf:'bw',tf:'eleg',tx:'vig',pl:'vinyl',pc:'w'},
 'Club neón':{k:['#ff00aa','#00ffd5','#fff200'],s:'neon',g:'conic',z:'ripple',z2:'lightning',be:'strobe',mo:'spin',b:'grad',tf:'neon',ta:'pulse',tx:'leak',pl:'spk',r:2},
 'Retro VHS':{k:['#ff5e5e','#5eb6ff','#ffd35e'],s:'rings',g:'linear',z:'bars',z2:'scan',be:'tilt',mo:'sway',b:'grad',cf:'vhs',tf:'wide',tx:'grain',pl:'cassette'},
 'Synthwave':{k:['#ff2e88','#00f0ff','#7c3aed'],s:'grid',g:'linear',z:'bars',z2:'synth',be:'zoom',mo:'float',b:'grad',tf:'neon',ta:'glow',tx:'grain',pl:'cd'},
 'Holo pop':{k:['#ff9ff3','#48dbfb','#feca57'],s:'holo',g:'conic',z:'orbit',z2:'sparkles',be:'flash',mo:'spin',b:'grad',tf:'cursiva',ta:'wave',tx:'leak',pl:'cd',cf:'glow'}};
const VK=['s','sh','h','k','g','mo','sp','z','z2','r','a','be','pc','pa','b','pl','cf','bf','tf','ta','tx','fr','wv','xt','xs'];
function applyLook(id,n){const t=by[id],L=LOOKS[n];if(!t||!L)return;const m=mm(t),pb=m.b;VK.forEach(k=>delete m[k]);Object.assign(m,JSON.parse(JSON.stringify(L)));if(pb==='media')m.b='media';if(covType(id)==='video')m.mo='none'}
for(const n in LOOKS){const b=el('button','lkb');b.textContent=n;b.style.background='linear-gradient(135deg,'+LOOKS[n].k.join(',')+')';b.onclick=()=>{if(!cur)return toast('Primero reproduce una canción');lastLook=n;applyLook(cur,n);refresh('Look «'+n+'» aplicado')};$('#lkg').appendChild(b)}
$('#lka').onclick=()=>{if(!lastLook)return toast('Primero elige un look');if(!tracks.length||!confirm('¿Aplicar «'+lastLook+'» a todas las canciones?'))return;tracks.forEach(t=>applyLook(t.id,lastLook));refresh('Look aplicado a '+tracks.length+' canciones')};
['pl','fr','cf','bf','tx','wv','tf','ta','xs'].forEach(i=>$('#'+i).onchange=e=>setM(i,e.target.value));
$('#xt').oninput=e=>setM('xt',e.target.value.trim());
/* Tarjetas con inclinación (solo mouse) */
$('#main').addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||perfM==='simple'||perfM==='low')return;const c=e.target.closest('.card');if(!c)return;const a=c.querySelector('.art'),r=a.getBoundingClientRect();a.style.transform='perspective(500px) rotateX('+(-((e.clientY-r.top)/r.height-.5)*10)+'deg) rotateY('+(((e.clientX-r.left)/r.width-.5)*10)+'deg) scale(1.04)'});
$('#main').addEventListener('pointerout',e=>{const c=e.target.closest&&e.target.closest('.card');if(c&&!c.contains(e.relatedTarget))c.querySelector('.art').style.transform=''});

/* v16: corazones, favoritas e interfaz */
const HEART="<svg class='hs' viewBox='0 0 24 24' aria-hidden='true'><path d='M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.6 1.1 5.6 3.2C14 6.1 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21z'/></svg>",
 MORE="<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='5' cy='12' r='2'/><circle cx='12' cy='12' r='2'/><circle cx='19' cy='12' r='2'/></svg>",
 PLAYI="<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M8 5v14l11-7z'/></svg>",
 GRIDI="<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'/></svg>",
 LISTI="<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M4 5h16v3H4zM4 10.5h16v3H4zM4 16h16v3H4z'/></svg>";
let favT={},favSort='rec',vmode=localStorage.getItem('mm-vm')||'grid';
$('#fav').innerHTML=HEART;$('#mfv').innerHTML=HEART;
$('#mfv').onclick=e=>{e.stopPropagation();if(cur)toggleFav(cur,e.currentTarget)};
function badges(){const set=(v,n)=>{const e=document.querySelector('.tab[data-v='+v+'] .bd');if(e){e.textContent=n>99?'99+':n;e.hidden=!n}};set('songs',tracks.length);set('favs',favs.size);set('lists',ulists().length);set('videos',videos.length)}
function toggleFav(id,b){const on=!favs.has(id);if(on){favs.add(id);favT[id]=Date.now()}else{favs.delete(id);delete favT[id]}sv();
  document.querySelectorAll('.card[data-id="'+id+'"] .fv').forEach(x=>x.classList.toggle('on',on));favUI();badges();if(hapt&&navigator.vibrate)navigator.vibrate(on?20:8);
  if(b&&perfM!=='simple'){b.classList.add('pop');setTimeout(()=>b.classList.remove('pop'),450);if(on)for(let i=0;i<7;i++){const d=el('i','hbr'),a=i/7*6.283+Math.random()*.5,r=18+Math.random()*10;d.style.cssText='--dx:'+Math.cos(a)*r+'px;--dy:'+Math.sin(a)*r+'px';b.appendChild(d);setTimeout(()=>d.remove(),600)}}
  if(view==='favs'&&!on)render()}
function bigHeart(){if(perfM==='simple')return;const d=el('div','bh',HEART);$('#stage').appendChild(d);setTimeout(()=>d.remove(),850)}
const favCmp=(a,b)=>favSort==='az'?nm(a).localeCompare(nm(b),'es'):favSort==='top'?(plays[b.id]||0)-(plays[a.id]||0):(favT[b.id]||0)-(favT[a.id]||0);
const favList=()=>tracks.filter(t=>favs.has(t.id)).sort(favCmp);
function playFavs(sh){const l=favList();if(!l.length)return toast('Aún no tienes favoritas');shuf=sh;$('#shuf').classList.toggle('on',sh);sv();const ids2=l.map(x=>x.id);play(sh?ids2[Math.random()*ids2.length|0]:ids2[0],ids2,true)}
function favHero(){const ts=favList(),h=el('div','fhero'),col=el('div','fcol');ts.slice(0,4).forEach(t=>col.appendChild(art(t)));if(!ts.length){const e=el('div','art');e.innerHTML=HEART;col.appendChild(e)}
  const tx=el('div','ftx'),b=el('b','','Tus favoritas'),sp=el('span','',ts.length+(ts.length===1?' canción':' canciones')),ac=el('div','facts'),pa=el('button','btn m'),ps=el('button','btn'),ss=el('select','sel',"<option value='rec'>Recién añadidas</option><option value='az'>A–Z</option><option value='top'>Más escuchadas</option>");
  pa.innerHTML=PLAYI+'Reproducir';ps.textContent='Aleatorio';ss.value=favSort;ss.onchange=e=>{favSort=e.target.value;drawGrid()};pa.onclick=()=>playFavs(false);ps.onclick=()=>playFavs(true);
  ac.append(pa,ps,ss);tx.append(b,sp,ac);h.append(col,tx);return h}
function pAll(){const b=el('button','btn');b.innerHTML=PLAYI+'Reproducir';b.onclick=()=>{const l=view==='favs'?favList():shown();if(!l.length)return toast('No hay canciones');play(l[0].id,l.map(x=>x.id),true)};return b}
function vtog(){const b=el('button','btn');b.setAttribute('aria-label','Cambiar vista');b.innerHTML=vmode==='list'?GRIDI:LISTI;b.onclick=()=>{vmode=vmode==='list'?'grid':'list';try{localStorage.setItem('mm-vm',vmode)}catch(e){}b.innerHTML=vmode==='list'?GRIDI:LISTI;drawGrid()};return b}
[A,B].forEach(el=>['play','pause','ended'].forEach(ev=>el.addEventListener(ev,()=>{if(el===A)document.body.classList.toggle('playing',!A.paused)})));

/* v17: pantalla de bloqueo con portada, atajos, gestos, etiquetas ID3, temas y accesibilidad */
let msT=0,psT=0,artC={},noFlash=localStorage.getItem('mm-nfl')==='1',wl=null;
const fold=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hay=(t,q)=>{const f=fold(q),m=meta[t.id]||{};return fold(nm(t)).includes(f)||(m.ar&&fold(m.ar).includes(f))||(m.al&&fold(m.al).includes(f))||(m.ly&&fold(m.ly).includes(f))};
function splitName(t){const p=t.name.split(' - ');return p.length===2&&!/^\(/.test(p[1].trim())?p:null}
const ARTIST=t=>{const m=meta[t.id]||{};if(m.ar)return m.ar;const p=splitName(t);return p?p[1].trim():'Mi música'};
const TITLE=t=>{const m=meta[t.id]||{};if(m.n)return m.n;if(m.ar)return t.name;const p=splitName(t);return p?p[0].trim():t.name};
async function makeArt(t){const m=meta[t.id]||{},k=cols(t);let c=cov[t.id]||cov['th-'+t.id];if(!c){const cid=covInfo[t.id]?t.id:covInfo['th-'+t.id]?'th-'+t.id:null;if(cid)c=await loadCov(cid)}const sig=t.id+'|'+k.join()+'|'+(m.s||'')+(m.g||'')+(m.sh||'')+(c?c.url:'');if(artC[sig])return artC[sig];
  const S=768,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,k[0]);gr.addColorStop(.55,k[1]);gr.addColorStop(1,k[2]);g.fillStyle=gr;g.fillRect(0,0,S,S);g.fillStyle='#0000004d';g.fillRect(0,0,S,S);
  let im=null;try{if(c&&c.type==='image'){im=new Image();im.src=c.url;await im.decode()}else if(c&&c.type==='video'){const fr=await frames(c);im=fr[1]||fr[0]||null}}catch(e){im=null}
  const cx=S/2,R=S*.36,sh=m.sh||'circle';g.save();g.beginPath();
  if(sh==='squircle'){g.roundRect?g.roundRect(cx-R,cx-R,R*2,R*2,S*.2):g.rect(cx-R,cx-R,R*2,R*2)}else if(sh==='hexagon'){for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(cx+Math.cos(a)*R*1.08,cx+Math.sin(a)*R*1.08)}g.closePath()}else if(sh==='diamond'){g.moveTo(cx,cx-R*1.15);g.lineTo(cx+R*1.15,cx);g.lineTo(cx,cx+R*1.15);g.lineTo(cx-R*1.15,cx);g.closePath()}else g.arc(cx,cx,R,0,6.283);
  g.clip();
  if(im){const w=im.width||im.videoWidth||R*2,h=im.height||im.videoHeight||R*2,sc=Math.max(R*2/w,R*2/h);g.drawImage(im,cx-w*sc/2,cx-h*sc/2,w*sc,h*sc)}
  else{const dg=g.createConicGradient?g.createConicGradient(0,cx,cx):null;if(dg){dg.addColorStop(0,k[0]);dg.addColorStop(.33,k[1]);dg.addColorStop(.66,k[2]);dg.addColorStop(1,k[0]);g.fillStyle=dg}else g.fillStyle=k[0];g.fillRect(0,0,S,S);g.strokeStyle='#00000030';for(let r=20;r<R;r+=7){g.beginPath();g.arc(cx,cx,r,0,6.283);g.stroke()}g.fillStyle='#0e121c';g.beginPath();g.arc(cx,cx,R*.18,0,6.283);g.fill()}
  g.restore();return artC[sig]=cv.toDataURL('image/jpeg',.94)}
async function setMS(t){if(!('mediaSession' in navigator)||!t)return;let a=null;try{a=await makeArt(t)}catch(e){}if(by[cur]!==t)return;
  try{navigator.mediaSession.metadata=new MediaMetadata({title:TITLE(t),artist:ARTIST(t),album:(meta[t.id]||{}).al||from,artwork:a?[{src:a,sizes:'768x768',type:'image/jpeg'}]:[]})}catch(e){}}
function posState(){if(!('mediaSession' in navigator)||!A.duration)return;const n=Date.now();if(n-psT<900)return;psT=n;try{navigator.mediaSession.setPositionState({duration:A.duration,position:Math.min(A.currentTime,A.duration),playbackRate:A.playbackRate||1})}catch(e){}}
if('mediaSession' in navigator){const ms=navigator.mediaSession,h=(a,f)=>{try{ms.setActionHandler(a,f)}catch(e){}};h('seekto',d=>{if(xf.active)cancelXF();if(d.seekTime!=null)A.currentTime=d.seekTime});h('seekbackward',()=>{if(xf.active)cancelXF();A.currentTime=Math.max(0,A.currentTime-10)});h('seekforward',()=>{if(xf.active)cancelXF();A.currentTime=Math.min(A.duration||1e9,A.currentTime+10)})}
/* Pantalla encendida mientras suena con el reproductor abierto */
async function wake(){try{const want=$('#full').classList.contains('open')&&!A.paused;if(want&&!wl&&navigator.wakeLock){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}else if(!want&&wl){await wl.release();wl=null}}catch(e){wl=null}}
[A,B].forEach(el=>['play','pause','ended'].forEach(ev=>el.addEventListener(ev,()=>{if(el===A)wake()})));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')wake()});new MutationObserver(wake).observe($('#full'),{attributes:true,attributeFilter:['class']});
/* Atajos de teclado */
addEventListener('keydown',e=>{if(!$('#vplayer').hidden){if(e.key==='Escape')closeVideo();return}const t=e.target,tag=t&&t.tagName;if(e.ctrlKey||e.metaKey||e.altKey||tag==='TEXTAREA'||tag==='SELECT'||(tag==='INPUT'&&t.type!=='range'&&t.type!=='checkbox'))return;
  const k=e.key,go=f=>{e.preventDefault();e.stopImmediatePropagation();f()},vo=d=>{const v=$('#vol');v.value=Math.max(0,Math.min(100,+v.value+d));volume=v.value/100;A.volume=B.volume=volume;try{localStorage.setItem('mm-vol',volume)}catch(x){}};
  if(k===' '&&tag!=='BUTTON')go(tg);else if(k==='ArrowRight')go(()=>{if(e.shiftKey){nx(false);return}if(xf.active)cancelXF();A.currentTime=Math.min(A.duration||1e9,A.currentTime+5)});else if(k==='ArrowLeft')go(()=>{if(e.shiftKey){pv();return}if(xf.active)cancelXF();A.currentTime=Math.max(0,A.currentTime-5)});
  else if(k==='ArrowUp')go(()=>vo(5));else if(k==='ArrowDown')go(()=>vo(-5));else if(k==='n'||k==='N')go(()=>nx(false));else if(k==='p'||k==='P')go(pv);
  else if((k==='f'||k==='F')&&cur)go(()=>toggleFav(cur,$('#fav')));else if(k==='m'||k==='M')go(()=>{muted=!muted;A.muted=B.muted=muted;toast(muted?'Silenciado':'Sonido activado')});
  else if(k==='Escape'){if($('#lyrSheet').classList.contains('open'))go(()=>$('#lyrSheet').classList.remove('open'));else if($('#cust').classList.contains('open'))go(()=>$('#cust').classList.remove('open'));else if($('#qs').classList.contains('open'))go(()=>$('#qs').classList.remove('open'));else if($('#full').classList.contains('open'))go(()=>$('#fclose').click())}},true);
addEventListener('keydown',e=>{if(e.key!=='Tab')return;const full=$('#full');if(!full.classList.contains('open'))return;const cust=$('#cust'),qs=$('#qs'),ls=$('#lyrSheet'),sheet=cust.classList.contains('open')?cust:qs.classList.contains('open')?qs:ls.classList.contains('open')?ls:null,box=sheet||full;
  const f=[...box.querySelectorAll('button,select,input,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&!x.hidden&&x.offsetParent!==null&&(sheet||!x.closest('#cust,#qs,#lyrSheet')));if(!f.length)return;const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}},true);
/* Deslizar tarjetas: derecha = favorita, izquierda = reproducir siguiente */
(()=>{const box=$('#main');let c=null,x0=0,y0=0,dx=0,lk=0;
  box.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||sel||e.target.closest('button'))return;const cd=e.target.closest('.card');if(!cd)return;c=cd;x0=e.clientX;y0=e.clientY;dx=0;lk=0});
  box.addEventListener('pointermove',e=>{if(!c)return;const mx=e.clientX-x0,my=e.clientY-y0;if(!lk){if(Math.abs(mx)>10&&Math.abs(mx)>Math.abs(my)*1.5)lk=1;else if(Math.abs(my)>10){c=null;return}}
    if(lk){dx=mx;c.style.transform='translateX('+Math.max(-110,Math.min(110,mx))+'px)';c.style.opacity=1-Math.min(.5,Math.abs(mx)/220);c.classList.toggle('swr',mx>60);c.classList.toggle('swl',mx<-60)}});
  const end=()=>{if(!c)return;const cd=c,id=cd.dataset.id;c=null;cd.style.transform='';cd.style.opacity='';cd.classList.remove('swr','swl');
    if(lk){cd.dataset.sw='1';setTimeout(()=>delete cd.dataset.sw,350);if(Math.abs(dx)>70){if(dx>0)toggleFav(id,cd.querySelector('.fv'));else{ids=ids.filter(x=>x!==id);ids.splice(ids.indexOf(cur)+1,0,id);toast('Se reproducirá a continuación')}}}lk=0};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end)})();
function chunkFill(g,l,i){const end=Math.min(l.length,i+60);for(;i<end;i++)g.appendChild(card(l[i]));if(i<l.length){const s=el('div');s.style.cssText='height:1px;grid-column:1/-1';g.appendChild(s);const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();s.remove();chunkFill(g,l,i)}},{rootMargin:'800px'});io.observe(s)}}
/* Aviso de copia de seguridad */
function bkCheck(){if(dbError||tracks.length<3)return;const last=+localStorage.getItem('mm-lastbk')||0,sn=+localStorage.getItem('mm-bksnz')||0,now=Date.now();if(now<sn||(last&&now-last<14*864e5))return;
  $('#bkt').textContent=last?'Hace '+Math.floor((now-last)/864e5)+' días que no exportas tu copia de seguridad.':'Aún no has hecho una copia de seguridad de tu biblioteca.';$('#bkb').hidden=false}
$('#bke').onclick=()=>{$('#bkb').hidden=true;exportAll()};$('#bkx').onclick=()=>{try{localStorage.setItem('mm-bksnz',Date.now()+7*864e5)}catch(e){}$('#bkb').hidden=true};
/* Etiquetas (portada, título, artista, álbum): MP3 (ID3v2), FLAC, M4A/MP4 y OGG/Opus */
const _td=(a,enc)=>{try{return new TextDecoder(enc).decode(a).replace(/\0+$/,'').replace(/^\uFEFF/,'').trim()}catch(e){return''}};
const _u32=(d,p)=>((d[p]<<24)|(d[p+1]<<16)|(d[p+2]<<8)|d[p+3])>>>0;
function _setTag(out,k,v){if(!v)return;if(k==='TITLE'&&!out.title)out.title=v;else if(k==='ARTIST'&&!out.artist)out.artist=v;else if(k==='ALBUM'&&!out.album)out.album=v}
function _parseVorbis(d,start,out){let q=start;const rd32=()=>{if(q+4>d.length)throw 0;const v=(d[q]|d[q+1]<<8|d[q+2]<<16|d[q+3]<<24)>>>0;q+=4;return v};try{const vl=rd32();q+=vl;const n=rd32();for(let i=0;i<n&&q+4<=d.length;i++){const l=rd32();if(q+l>d.length)break;const s=_td(d.subarray(q,q+l),'utf-8');q+=l;const eq=s.indexOf('=');if(eq<0)continue;const k=s.slice(0,eq).toUpperCase(),v=s.slice(eq+1);if(k==='METADATA_BLOCK_PICTURE'){if(!out.pic){try{_flacPic(Uint8Array.from(atob(v),c=>c.charCodeAt(0)),out)}catch(e){}}}else if(k==='LYRICS'||k==='UNSYNCEDLYRICS'){if(!out.lyrics&&v)out.lyrics=v}else _setTag(out,k,v)}}catch(e){}}
function _flacPic(d,out){try{let q=0;const rd32=()=>{const v=(d[q]|d[q+1]<<8|d[q+2]<<16|d[q+3]<<24)>>>0;q+=4;return v};rd32();const ml=rd32();const mime=String.fromCharCode(...d.subarray(q,q+ml));q+=ml;const dl=rd32();q+=dl+16;const len=rd32();if(len&&q+len<=d.length){const bytes=d.slice(q,q+len);out.pic=new Blob([bytes],{type:/png/i.test(mime)?'image/png':'image/jpeg'})}}catch(e){}}
async function _tagsID3(f){const h=new Uint8Array(await f.slice(0,10).arrayBuffer());if(String.fromCharCode(h[0],h[1],h[2])!=='ID3')return null;
  const ver=h[3],size=((h[6]&127)<<21)|((h[7]&127)<<14)|((h[8]&127)<<7)|(h[9]&127);if(!size||size>8e6)return null;const b=new Uint8Array(await f.slice(10,10+size).arrayBuffer()),dv=new DataView(b.buffer),out={};let p=0;
  const dec=(a,en)=>_td(a,en===2?'utf-16be':en===1?'utf-16':en===3?'utf-8':'iso-8859-1');
  while(p+10<=b.length){const id=String.fromCharCode(b[p],b[p+1],b[p+2],b[p+3]);if(!/^[A-Z0-9]{4}$/.test(id))break;const fs=ver===4?((b[p+4]&127)<<21)|((b[p+5]&127)<<14)|((b[p+6]&127)<<7)|(b[p+7]&127):dv.getUint32(p+4);if(!fs||p+10+fs>b.length)break;const d=b.subarray(p+10,p+10+fs);
    if(id==='TPE1')out.artist=dec(d.subarray(1),d[0]);else if(id==='TALB')out.album=dec(d.subarray(1),d[0]);else if(id==='TIT2')out.title=dec(d.subarray(1),d[0]);
    else if(id==='APIC'&&!out.pic){const en=d[0];let i=1;while(i<d.length&&d[i])i++;const mime=String.fromCharCode(...d.subarray(1,i));i+=2;if(en===1||en===2){while(i+1<d.length&&(d[i]||d[i+1]))i+=2;i+=2}else{while(i<d.length&&d[i])i++;i++}out.pic=new Blob([d.subarray(i)],{type:/png/i.test(mime)?'image/png':'image/jpeg'})}
    else if(id==='USLT'&&!out.lyrics){try{const en=d[0];let i=4;if(en===1||en===2){while(i+1<d.length&&(d[i]||d[i+1]))i+=2;i+=2}else{while(i<d.length&&d[i])i++;i++}out.lyrics=dec(d.subarray(i),en)}catch(e){}}
    p+=10+fs}return out}
async function _tagsFLAC(f){const b=new Uint8Array(await f.slice(0,Math.min(f.size,8e6)).arrayBuffer());if(String.fromCharCode(b[0],b[1],b[2],b[3])!=='fLaC')return null;let p=4;const out={};
  while(p+4<=b.length){const hdr=b[p],last=hdr&128,type=hdr&127,len=(b[p+1]<<16)|(b[p+2]<<8)|b[p+3];p+=4;if(p+len>b.length)break;const d=b.subarray(p,p+len);
    if(type===4)_parseVorbis(d,0,out);else if(type===6&&!out.pic)_flacPic(d,out);p+=len;if(last)break}return out}
async function _tagsOgg(f){const b=new Uint8Array(await f.slice(0,Math.min(f.size,4e6)).arrayBuffer());const find=(seq,from)=>{outer:for(let i=from;i<=b.length-seq.length;i++){for(let j=0;j<seq.length;j++)if(b[i+j]!==seq[j])continue outer;return i}return -1};
  let pos=find([79,112,117,115,84,97,103,115],0);let q;if(pos>=0)q=pos+8;else{pos=find([3,118,111,114,98,105,115],0);if(pos<0)return null;q=pos+7}
  const out={};_parseVorbis(b,q,out);return out}
async function _tagsM4A(f){const out={};
  async function hdr(pos,end){if(pos+8>end)return null;const b=new Uint8Array(await f.slice(pos,pos+16).arrayBuffer());if(b.length<8)return null;let size=_u32(b,0),hl=8;const type=String.fromCharCode(b[4],b[5],b[6],b[7]);if(size===1){if(b.length<16)return null;size=b[8]*4294967296+_u32(b,12);hl=16}else if(size===0)size=end-pos;if(size<hl)return null;return{size,type,data:pos+hl,end:Math.min(end,pos+size)}}
  async function walk(start,end,depth){let p=start;while(p+8<=end&&depth<8){const h=await hdr(p,end);if(!h)break;if(h.type==='moov'||h.type==='udta')await walk(h.data,h.end,depth+1);else if(h.type==='meta')await walk(h.data+4,h.end,depth+1);else if(h.type==='ilst')await ilst(h.data,h.end);p+=h.size;if(h.size<=0)break}}
  async function ilst(start,end){let p=start;while(p+8<=end){const h=await hdr(p,end);if(!h)break;const key=h.type;if(key==='\u00a9nam'||key==='\u00a9ART'||key==='\u00a9alb'||key==='\u00a9lyr'||key==='covr'){const d=new Uint8Array(await f.slice(h.data,h.end).arrayBuffer());let q=0;while(q+16<=d.length){const sz=_u32(d,q),typ=String.fromCharCode(d[q+4],d[q+5],d[q+6],d[q+7]);if(sz<16||q+sz>d.length)break;if(typ==='data'){const ind=_u32(d,q+8)&0xffffff,payload=d.subarray(q+16,q+sz);if(key==='covr'){if(!out.pic)out.pic=new Blob([payload],{type:ind===14?'image/png':ind===13?'image/jpeg':'image/jpeg'})}else{const val=_td(payload,'utf-8');if(key==='\u00a9nam')out.title=val;else if(key==='\u00a9ART')out.artist=val;else if(key==='\u00a9alb')out.album=val;else if(key==='\u00a9lyr')out.lyrics=val}}q+=sz}}p+=h.size}}
  await walk(0,f.size,0);return out}
async function readTags(f){try{const n=f.name.toLowerCase(),t=(f.type||'').toLowerCase();
  if(/\.mp3$/.test(n)||t==='audio/mpeg')return await _tagsID3(f);
  if(/\.flac$/.test(n)||/flac/.test(t))return await _tagsFLAC(f);
  if(/\.(m4a|mp4|aac)$/.test(n)||/mp4|m4a|aac/.test(t))return await _tagsM4A(f);
  if(/\.(ogg|opus)$/.test(n)||/ogg|opus/.test(t))return await _tagsOgg(f);
  return null}catch(e){return null}}
async function applyTags(t,f){const tg=await readTags(f);if(!tg)return false;let ch=false;const m=mm(t);
  if(tg.title&&!m.n){m.n=tg.title;ch=true}
  if(tg.artist&&!m.ar){m.ar=tg.artist;ch=true}if(tg.album&&!m.al){m.al=tg.album;ch=true}if(tg.lyrics&&!m.ly){m.ly=tg.lyrics;ch=true}
  if(tg.pic&&tg.pic.size>500&&!hasCov(t.id)){putCover(t.id,tg.pic,'image');ch=true}return ch}
async function scanTags(){const rows=await all('t');let n=0,k=0;for(const o of rows){const t=by[o.id];if(!t)continue;const m=meta[t.id]||{};if(hasCov(t.id)&&m.ar&&m.al)continue;k++;if(await applyTags(t,o.blob))n++;if(k%10===0)toast('Leyendo… '+k)}sv();drawGrid();toast('Listo: '+n+' canciones actualizadas')}
/* Accesibilidad y temas */
const THEMES={neon:['Neón','#00f0ff','#00161a','#070a14','#0f1426','#1d2745'],sunset:['Atardecer','#ff7a59','#1c0a05','#140a0e','#22121a','#3a2230'],forest:['Bosque','#5ed38a','#04170c','#08120d','#10201a','#1b3329'],ocean:['Océano','#4aa8ff','#021426','#06101c','#0d1c2e','#1a2f48'],rose:['Rosa','#ff6fae','#210512','#150a12','#241320','#3a2133']};
(()=>{let css='';for(const k in THEMES){const[,a,ai,bg,pn,ln]=THEMES[k],v='--ac:'+a+';--ai:'+ai,d='--bg:'+bg+';--pn:'+pn+';--ln:'+ln;css+=':root[data-th='+k+']{'+v+'}@media(prefers-color-scheme:dark){:root[data-th='+k+']:not([data-theme=light]){'+d+'}}:root[data-theme=dark][data-th='+k+']{'+d+'}'}const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)})();
function applyUI(){const r=document.documentElement;r.dataset.th=localStorage.getItem('mm-th')||'';r.style.zoom=localStorage.getItem('mm-uis')||'';r.dataset.rm=localStorage.getItem('mm-rm')==='1'?'1':''}
function accHandlers(){const ts=$('#ths');ts.innerHTML='<option value="">Predeterminado</option>'+Object.keys(THEMES).map(k=>'<option value="'+k+'">'+THEMES[k][0]+'</option>').join('');ts.value=localStorage.getItem('mm-th')||'';ts.onchange=e=>{try{localStorage.setItem('mm-th',e.target.value)}catch(x){}applyUI();tc()};
  $('#uis').value=localStorage.getItem('mm-uis')||'1';$('#uis').onchange=e=>{try{localStorage.setItem('mm-uis',e.target.value==='1'?'':e.target.value)}catch(x){}applyUI()};
  $('#rmo').checked=localStorage.getItem('mm-rm')==='1';$('#rmo').onchange=e=>{try{localStorage.setItem('mm-rm',e.target.checked?'1':'0')}catch(x){}applyUI()};
  $('#nfl').checked=noFlash;$('#nfl').onchange=e=>{noFlash=e.target.checked;try{localStorage.setItem('mm-nfl',noFlash?'1':'0')}catch(x){}}}

/* v18: tarjeta para compartir, etiquetas, listas inteligentes y envío entre dispositivos */
let tags={},tagF=new Set(),dur={};try{dur=JSON.parse(localStorage.getItem('mm-dur')||'{}')}catch(e){}
const ulists=()=>Object.keys(lists).filter(k=>k[0]!=='◆');
let durT=0;const saveDur=()=>{clearTimeout(durT);durT=setTimeout(()=>{try{localStorage.setItem('mm-dur',JSON.stringify(dur))}catch(e){}},800)};
function noteDur(){if(cur&&A.duration&&isFinite(A.duration)&&!dur[cur]){dur[cur]=Math.round(A.duration);saveDur()}}
function scanDur(){const todo=tracks.filter(t=>!dur[t.id]);if(!todo.length||perfM==='simple')return;let i=0;const next=async()=>{if(i>=todo.length){saveDur();return}const t=todo[i++];let blob=t._b;if(!blob){const r=await getRec('t',t.id);blob=r&&r.blob}if(!blob){next();return}const u=URL.createObjectURL(blob),a=new Audio();let fin=false;const done=()=>{if(fin)return;fin=true;a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');URL.revokeObjectURL(u);next()};a.preload='metadata';a.onloadedmetadata=()=>{if(isFinite(a.duration))dur[t.id]=Math.round(a.duration);done()};a.onerror=done;a.src=u};next()}
/* Etiquetas */
function tagBar(){const d=el('div','chips');Object.keys(tags).forEach(n=>{const b=el('button','chip'+(tagF.has(n)?' on':''));b.innerHTML='<i></i>';b.firstChild.style.background=tags[n];b.append(n);b.onclick=()=>{tagF.has(n)?tagF.delete(n):tagF.add(n);render()};d.appendChild(b)});return d}
function renderTagChips(){const c=$('#tgc'),t=by[cur];c.innerHTML='';if(!t)return;const on=(meta[t.id]||{}).tg||[];
  Object.keys(tags).forEach(n=>{const b=el('button','chip'+(on.includes(n)?' on':''));b.innerHTML='<i></i>';b.firstChild.style.background=tags[n];b.append(n);
    b.onclick=()=>{const m=mm(t),a=m.tg||[];m.tg=a.includes(n)?a.filter(x=>x!==n):[...a,n];if(!m.tg.length)delete m.tg;sv();renderTagChips();drawGrid()};
    b.oncontextmenu=e=>{e.preventDefault();if(confirm('¿Borrar la etiqueta «'+n+'»?')){delete tags[n];tracks.forEach(x=>{const m=meta[x.id];if(m&&m.tg){m.tg=m.tg.filter(y=>y!==n);if(!m.tg.length)delete m.tg}});tagF.delete(n);sv();renderTagChips();drawGrid()}};c.appendChild(b)})}
$('#tga').onclick=()=>{const n=$('#tgn').value.trim();if(!n||tags[n])return;tags[n]=$('#tgk').value;$('#tgn').value='';if(cur){const m=mm(by[cur]);m.tg=[...(m.tg||[]),n]}sv();renderTagChips();drawGrid()};
/* Listas inteligentes */
function radioPick(curId){const c=by[curId];if(!c||tracks.length<2)return null;const cm=meta[curId]||{},now=Date.now();const pool=tracks.filter(t=>t.id!==curId).map(t=>{const m=meta[t.id]||{};let s=Math.random()*.8;if(cm.ar&&m.ar===cm.ar)s+=3;if(cm.al&&m.al===cm.al)s+=2;if(cm.md&&m.md===cm.md)s+=1.5;const tg=cm.tg||[];if(tg.length&&(m.tg||[]).some(x=>tg.includes(x)))s+=1.2;if(plays[t.id])s+=Math.min(1,plays[t.id]*.05);if(now-(rec[t.id]||0)>3*864e5)s+=.6;return{s,t}}).sort((a,b)=>b.s-a.s).slice(0,8);if(!pool.length)return null;return pool[Math.floor(Math.random()*Math.min(pool.length,4))].t.id}
function smartDefs(){const out=[],T=tracks,add=(name,l)=>out.push({key:'◆ '+name,name,ids:l.map(t=>t.id)});
  add('Nunca escuchadas',T.filter(t=>!plays[t.id]));add('Recién añadidas',T.filter(t=>Date.now()-parseInt(t.id)<30*864e5));
  add('Más escuchadas',T.filter(t=>plays[t.id]).sort((a,b)=>plays[b.id]-plays[a.id]).slice(0,25));add('Historial',T.filter(t=>rec[t.id]).sort((a,b)=>rec[b.id]-rec[a.id]).slice(0,30));
  add('Cortas (menos de 3 min)',T.filter(t=>dur[t.id]&&dur[t.id]<180));add('Largas (más de 10 min)',T.filter(t=>dur[t.id]&&dur[t.id]>600));
  const md={};T.forEach(t=>{const x=(meta[t.id]||{}).md;if(x)(md[x]=md[x]||[]).push(t)});for(const x in md)add('Ambiente: '+x,md[x]);
  for(const g in tags)add('Etiqueta: '+g,T.filter(t=>((meta[t.id]||{}).tg||[]).includes(g)));
  for(const c of smartCfg){const l=T.filter(t=>{const m=meta[t.id]||{};if(c.rate&&(m.rate||0)<c.rate)return false;if(c.tag&&!(m.tg||[]).includes(c.tag))return false;if(c.artist&&!((m.ar||'').toLowerCase().includes(c.artist.toLowerCase())))return false;if(c.album&&!((m.al||'').toLowerCase().includes(c.album.toLowerCase())))return false;if(c.minPlays&&(plays[t.id]||0)<c.minPlays)return false;if(c.fav&&!favs.has(t.id))return false;return true});if(l.length)out.push({key:'◆c:'+c.id,name:'★ '+c.name,ids:l.map(t=>t.id),custom:c.id})}
  return out}
function smartSection(m){const defs=smartDefs().filter(d=>d.ids.length);if(!defs.length)return;m.appendChild(el('h3','','Listas inteligentes'));
  defs.forEach(d=>{lists[d.key]=d.ids;const r=el('div','row lrow'),tx=el('div'),b=el('b'),sp=el('span');b.textContent=d.name;sp.textContent=d.ids.length+(d.ids.length===1?' canción':' canciones');sp.style.color='var(--mu)';tx.append(b,sp);tx.style.cssText='flex:1;min-width:0;display:flex;flex-direction:column';
    r.append(listIcon(d.key),tx);if(d.custom){const del=el('button','btn','Quitar');del.onclick=e=>{e.stopPropagation();smartCfg=smartCfg.filter(c=>c.id!==d.custom);sv();render()};r.appendChild(del)}r.onclick=()=>{lists[d.key]=d.ids;open=d.key;render()};m.appendChild(r)})}
async function importM3U(f){try{const name=f.name.replace(/\.[^.]+$/,'').trim()||'Lista M3U',txt=await f.text();const lines=txt.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'));const baseOf=s=>s.replace(/\\/g,'/').split('/').pop().replace(/^.*?:/,'').toLowerCase();const find=s=>{const b=baseOf(s),nb=b.replace(/\.[^.]+$/,'');return tracks.find(t=>{const fn=(t.fn||'').toLowerCase(),n2=t.name.toLowerCase(),nn=nm(t).toLowerCase();return fn===b||n2===nb||nn===nb||fn.replace(/\.[^.]+$/,'')===nb})};const found=[...new Set(lines.map(find).filter(Boolean).map(t=>t.id))];if(!found.length)return toast('No se encontraron canciones del M3U en tu biblioteca');lists[name]=found;sv();render();toast('Lista importada: '+found.length+' canciones')}catch(e){toast('No se pudo leer el archivo M3U')}}
function exportM3U(name){const ts=(lists[name]||[]).map(id=>by[id]).filter(Boolean);if(!ts.length)return toast('La lista está vacía');const lines=['#EXTM3U'];for(const t of ts){const d=dur[t.id]?Math.round(dur[t.id]):-1,ar=ARTIST(t);lines.push('#EXTINF:'+d+','+(ar!=='Mi música'?ar+' - ':'')+TITLE(t));lines.push((t.fn||t.name).replace(/[\r\n]/g,''))}const blob=new Blob([lines.join('\n')],{type:'audio/x-mpegurl'}),a=el('a');a.href=URL.createObjectURL(blob);a.download=(name.replace(/[^\w\- ]+/g,'').slice(0,40)||'lista')+'.m3u';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('M3U exportado')}
/* Tarjeta para compartir */
async function makeCard(t){const m=meta[t.id]||{},k=cols(t),W=1080,H=1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const mode=m.b||'auto';let bc=cov['bg-'+t.id],cc=cov[t.id]||cov['th-'+t.id];if(!bc&&covInfo['bg-'+t.id])bc=await loadCov('bg-'+t.id);if(!cc){const cid=covInfo[t.id]?t.id:covInfo['th-'+t.id]?'th-'+t.id:null;if(cid)cc=await loadCov(cid)}
  const load=async c=>{if(!c)return null;try{if(c.type==='image'){const im=new Image();im.src=c.url;await im.decode();return im}const fr=await frames(c);return fr[1]||fr[0]||null}catch(e){return null}};
  const bim=mode==='media'?await load(bc):null,im=await load(cc),draw=(i,w,h,x,y)=>{const iw=i.width||i.videoWidth,ih=i.height||i.videoHeight,sc=Math.max(w/iw,h/ih);g.drawImage(i,x+(w-iw*sc)/2,y+(h-ih*sc)/2,iw*sc,ih*sc)};
  if(bim)draw(bim,W,H,0,0);else if(mode==='black'){g.fillStyle='#000';g.fillRect(0,0,W,H)}else{const gr=g.createLinearGradient(0,0,W*.6,H);gr.addColorStop(0,k[0]);gr.addColorStop(.5,k[1]);gr.addColorStop(1,k[2]);g.fillStyle=gr;g.fillRect(0,0,W,H)}
  const sh=g.createLinearGradient(0,0,0,H);sh.addColorStop(0,'#0007');sh.addColorStop(.45,'#0003');sh.addColorStop(1,'#000c');g.fillStyle=sh;g.fillRect(0,0,W,H);
  const cx=W/2,cy=H*.37,R=W*.31,shp=m.sh||'circle',path=()=>{g.beginPath();if(shp==='squircle'){g.roundRect?g.roundRect(cx-R,cy-R,R*2,R*2,R*.5):g.rect(cx-R,cy-R,R*2,R*2)}else if(shp==='hexagon'){for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(cx+Math.cos(a)*R*1.08,cy+Math.sin(a)*R*1.08)}g.closePath()}else if(shp==='diamond'){g.moveTo(cx,cy-R*1.15);g.lineTo(cx+R*1.15,cy);g.lineTo(cx,cy+R*1.15);g.lineTo(cx-R*1.15,cy);g.closePath()}else g.arc(cx,cy,R,0,6.283)};
  g.save();path();g.shadowColor=k[0];g.shadowBlur=80;g.fillStyle=k[0];g.fill();g.restore();g.save();path();g.clip();
  if(im)draw(im,R*2,R*2,cx-R,cy-R);else{const dg=g.createConicGradient?g.createConicGradient(0,cx,cy):null;if(dg){dg.addColorStop(0,k[0]);dg.addColorStop(.33,k[1]);dg.addColorStop(.66,k[2]);dg.addColorStop(1,k[0]);g.fillStyle=dg}else g.fillStyle=k[0];g.fillRect(cx-R,cy-R,R*2,R*2);g.strokeStyle='#00000030';g.lineWidth=2;for(let r=30;r<R;r+=11){g.beginPath();g.arc(cx,cy,r,0,6.283);g.stroke()}g.fillStyle='#0e121c';g.beginPath();g.arc(cx,cy,R*.16,0,6.283);g.fill()}
  g.restore();path();g.lineWidth=8;g.strokeStyle='#ffffffcc';g.stroke();
  const F={neon:'700 70px "Trebuchet MS",sans-serif',graf:'900 78px Impact,sans-serif',pix:'900 64px "Courier New",monospace',eleg:'italic 400 70px Georgia,serif',cursiva:'400 88px "Brush Script MT",cursive',wide:'700 58px Verdana,sans-serif'};
  g.textAlign='center';g.font=F[m.tf]||'800 72px system-ui,sans-serif';g.fillStyle='#fff';g.shadowColor=k[0];g.shadowBlur=m.tf==='neon'?30:12;
  const words=nm(t).split(' ');let ls=[],l='';for(const w of words){const tt=l?l+' '+w:w;if(g.measureText(tt).width>900&&l){ls.push(l);l=w}else l=tt}if(l)ls.push(l);ls=ls.slice(0,3);let y=H*.66;ls.forEach(x=>{g.fillText(m.tf==='graf'||m.tf==='pix'||m.tf==='wide'?x.toUpperCase():x,cx,y);y+=92});
  g.shadowBlur=0;g.font='500 46px system-ui,sans-serif';g.fillStyle='#ffffffcc';const ar=ARTIST(t);if(ar!=='Mi música')g.fillText(ar,cx,y+20);
  g.fillStyle=k[0];g.fillRect(cx-60,H-190,120,6);g.font='600 38px system-ui,sans-serif';g.fillStyle='#ffffffaa';g.fillText('Mi música',cx,H-120);
  return new Promise(r=>cv.toBlob(r,'image/png'))}
async function shareCard(id){const t=by[id];if(!t)return;toast('Creando tarjeta…');try{const b=await makeCard(t),f=new File([b],(nm(t).replace(/[^\w\- ]+/g,'').slice(0,40)||'tarjeta')+'.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:nm(t)});return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=el('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast('Tarjeta descargada')}catch(e){toast('No se pudo crear la tarjeta')}}
$('#card').onclick=()=>{if(cur)shareCard(cur);else toast('Primero reproduce una canción')};
/* Enviar música entre dispositivos (WebRTC, sin servidor) */
let pc=null,dc=null,xin=null,xmap={},xcount=0,xtotal=0;
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pack(o){const s=JSON.stringify(o);if(window.CompressionStream){const u=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());return 'Z'+b64(u)}return 'T'+btoa(unescape(encodeURIComponent(s)))}
async function unpack(c){c=c.replace(/\s+/g,'');if(c[0]==='Z')return JSON.parse(await new Response(new Blob([unb64(c.slice(1))]).stream().pipeThrough(new DecompressionStream('deflate'))).text());return JSON.parse(decodeURIComponent(escape(atob(c.slice(1)))))}
const gather=p=>new Promise(r=>{if(p.iceGatheringState==='complete')return r();p.onicegatheringstatechange=()=>{if(p.iceGatheringState==='complete')r()};setTimeout(r,4500)});
const xPanel=h=>{const e=$('#xp');if(e)e.innerHTML=h},xStat=t=>{const e=$('#xst');if(e)e.textContent=t};
const xCopy=c=>{(navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(()=>toast('Código copiado')).catch(()=>toast('Selecciona el código y cópialo a mano'))};
const xFail=()=>{if(pc&&pc.connectionState==='failed')xStat('No se pudo conectar. Prueba con los dos dispositivos en el mismo Wi-Fi.')};
function xClose(){try{dc&&dc.close();pc&&pc.close()}catch(e){}pc=dc=xin=null}
function xferHandlers(){$('#xsSend').onclick=xSend;$('#xr').onclick=xRecv}
async function xSend(){xClose();pc=new RTCPeerConnection(ICE);dc=pc.createDataChannel('m');dc.binaryType='arraybuffer';dc.onopen=xReady;dc.onclose=()=>xStat('Conexión cerrada');pc.onconnectionstatechange=xFail;
  xPanel("<p><b>Paso 1.</b> Copia este código y pégalo en el otro dispositivo (Ajustes → Recibir).</p><textarea id='xo' readonly rows='4' style='width:100%'></textarea><div class='bar'><button class='btn' id='xc'>Copiar</button><button class='btn' id='xsh'>Compartir</button></div><p><b>Paso 2.</b> Pega aquí la respuesta que te dé el otro dispositivo.</p><textarea id='xa' rows='3' style='width:100%' placeholder='Código de respuesta'></textarea><button class='btn m' id='xg'>Conectar</button><p id='xst' style='color:var(--mu)'>Creando código…</p>");
  try{await pc.setLocalDescription(await pc.createOffer());await gather(pc);const c=await pack(pc.localDescription);$('#xo').value=c;xStat('Código listo.');$('#xc').onclick=()=>xCopy(c);$('#xsh').onclick=()=>navigator.share?navigator.share({text:c}).catch(()=>{}):xCopy(c);
    $('#xg').onclick=async()=>{try{await pc.setRemoteDescription(await unpack($('#xa').value));xStat('Conectando…')}catch(e){xStat('Código no válido')}}}catch(e){xStat('No se pudo crear el código')}}
function xRecv(){xClose();xPanel("<p>Pega aquí el código del dispositivo que envía.</p><textarea id='xi' rows='4' style='width:100%' placeholder='Código de conexión'></textarea><button class='btn m' id='xgo'>Generar respuesta</button><div id='xout'></div><p id='xst' style='color:var(--mu)'></p>");
  $('#xgo').onclick=async()=>{try{pc=new RTCPeerConnection(ICE);pc.onconnectionstatechange=xFail;pc.ondatachannel=e=>{dc=e.channel;dc.binaryType='arraybuffer';dc.onmessage=xMsg;dc.onopen=()=>xStat('Conectado. Esperando canciones…');dc.onclose=()=>xStat('Conexión cerrada')};
    await pc.setRemoteDescription(await unpack($('#xi').value));await pc.setLocalDescription(await pc.createAnswer());xStat('Generando respuesta…');await gather(pc);const c=await pack(pc.localDescription);
    $('#xout').innerHTML="<p>Copia esta respuesta y pégala en el dispositivo que envía (Paso 2).</p><textarea readonly rows='4' style='width:100%'></textarea><div class='bar'><button class='btn' id='xc2'>Copiar</button></div>";$('#xout textarea').value=c;$('#xc2').onclick=()=>xCopy(c);xStat('Esperando conexión…')}catch(e){xStat('Código no válido')}}}
function xReady(){const o=[['all','Toda la biblioteca ('+tracks.length+')'],['favs','Favoritas ('+favs.size+')']];if(selS.size)o.push(['sel','Seleccionadas ('+selS.size+')']);ulists().forEach(n=>o.push(['l:'+n,'Lista: '+n]));
  xPanel("<p><b>Conectado.</b> Elige qué enviar:</p><select class='sel' id='xw'>"+o.map(x=>"<option value='"+esc(x[0])+"'>"+esc(x[1])+"</option>").join('')+"</select> <button class='btn m' id='xsend'>Enviar</button><p id='xst' style='color:var(--mu)'></p>");
  $('#xsend').onclick=()=>{const v=$('#xw').value,l=v==='all'?tracks.map(t=>t.id):v==='favs'?[...favs]:v==='sel'?[...selS]:(lists[v.slice(2)]||[]);xSendList(l.filter(i=>by[i]))}}
async function sendBlob(b){for(let o=0;o<b.size;o+=16384){const buf=await b.slice(o,o+16384).arrayBuffer();while(dc.bufferedAmount>1e6)await new Promise(r=>setTimeout(r,30));dc.send(buf)}}
async function xSendList(list){if(!dc||dc.readyState!=='open')return xStat('Sin conexión');dc.send(JSON.stringify({t:'start',n:list.length}));let n=0;
  for(const id of list){const t=by[id],r=await getRec('t',id);if(!r)continue;xStat('Enviando '+(++n)+' de '+list.length+': '+nm(t));const m=meta[id]||{},td={};(m.tg||[]).forEach(g=>td[g]=tags[g]);
    dc.send(JSON.stringify({t:'file',id,name:t.name,fn:t.fn,mime:r.blob.type,size:r.blob.size,meta:m,fav:favs.has(id),tags:td}));await sendBlob(r.blob);
    for(const pre of['','bg-','th-']){const c=await getRec('c',pre+id);if(c){dc.send(JSON.stringify({t:'cov',id,pre,ct:c.type,mime:c.blob.type,size:c.blob.size}));await sendBlob(c.blob)}}}
  dc.send(JSON.stringify({t:'done'}));xStat('¡Listo! Se enviaron '+n+' canciones.')}
function xMsg(e){if(typeof e.data==='string'){const h=JSON.parse(e.data);if(h.t==='start'){xtotal=h.n;xcount=0;xmap={};xStat('Recibiendo '+h.n+' canciones…')}else if(h.t==='done'){sv();drawGrid();badges();xStat('¡Listo! Recibidas '+xcount+' de '+xtotal);toast('Música recibida')}else if(h.t==='file'||h.t==='cov'){xin={h,got:[],n:0};if(h.size===0)xFin()}}
  else if(xin){xin.got.push(e.data);xin.n+=e.data.byteLength;if(xin.n>=xin.h.size)xFin();else if(xin.h.t==='file')xStat('Recibiendo «'+xin.h.name+'» '+Math.round(xin.n/xin.h.size*100)+'%')}}
function xFin(){const{h,got}=xin;xin=null;const blob=new Blob(got,{type:h.mime||''});
  if(h.t==='file'){const k=nk(h.name)+'|'+h.size,ex=tracks.find(t=>nk(t.name)+'|'+t.size===k);if(ex){xmap[h.id]=ex.id;return}
    const id=by[h.id]?Date.now()+'-'+Math.random().toString(36).slice(2,7):h.id,t=trackObj({id,name:h.name,blob,fn:h.fn});tracks.push(t);by[id]=t;putTrack(t,blob);xmap[h.id]=id;xcount++;
    if(h.meta&&Object.keys(h.meta).length)meta[id]=h.meta;if(h.fav){favs.add(id);favT[id]=Date.now()}for(const g in(h.tags||{}))if(!tags[g])tags[g]=h.tags[g];sv();badges()}
  else{const id=xmap[h.id];if(!id)return;const fid=h.pre+id;if(hasCov(fid))return;putCover(fid,blob,h.ct);onCovLoaded(fid);drawGrid()}}

async function consumeShared(){try{if(!('caches' in window)||!await caches.has('mm-share'))return;const cache=await caches.open('mm-share');const metaReq=new Request(new URL('./__share/meta',location.href)),resp=await cache.match(metaReq);if(!resp)return;const meta=await resp.json();await cache.delete(metaReq);const af=[],vf=[];
  for(const it of meta){const req=new Request(new URL(it.key,location.href)),r=await cache.match(req);await cache.delete(req);if(!r)continue;const blob=await r.blob(),f=new File([blob],it.name||'archivo',{type:it.type||blob.type});if(f.type.startsWith('video/')||/\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name))vf.push(f);else af.push(f)}
  if(vf.length)addVideos(vf);if(af.length){add(af);toast('Añadido '+af.length+' audio'+(af.length===1?'':'s'))}else if(vf.length){view='videos';render()}try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}}catch(e){}}
function initLaunchQueue(){if(!('launchQueue' in window))return;try{launchQueue.setConsumer(async args=>{if(!args.files||!args.files.length)return;const af=[],vf=[];for(const h of args.files){try{const f=await h.getFile();if(f.type.startsWith('video/')||/\.(mp4|webm|mov|m4v|ogv|mkv)$/i.test(f.name))vf.push(f);else af.push(f)}catch(e){}}if(vf.length){addVideos(vf);view='videos';render()}if(af.length){add(af);toast('Añadido '+af.length+' audio'+(af.length===1?'':'s'))}})}catch(e){}}
async function migrateIndexes(){let idx=await all('i'),ci=await all('ci');
  if(!idx.length){const rows=await all('t');if(rows.length){const tx=db.transaction('i','readwrite'),st=tx.objectStore('i');rows.forEach(o=>st.put({id:o.id,name:o.name,size:o.blob?o.blob.size:(o.size||0),fn:o.fn||''}));await new Promise(r=>{tx.oncomplete=tx.onerror=tx.onabort=r});idx=await all('i')}}
  if(!ci.length){const rows=await all('c');if(rows.length){const tx=db.transaction('ci','readwrite'),st=tx.objectStore('ci');rows.forEach(o=>st.put({id:o.id,type:o.type||'image'}));await new Promise(r=>{tx.oncomplete=tx.onerror=tx.onabort=r});ci=await all('ci')}}
  return {idx,ci}}

/* Inicio */
(async()=>{
  try{const u=new URLSearchParams(location.search),vt=u.get('tab');if(['songs','albums','artists','videos','lists','favs','set'].includes(vt))view=vt}catch(e){}
  let legacyMeta=null;
  try{const p=JSON.parse(localStorage.getItem('mm-prefs')||'{}');if(p.theme)document.documentElement.dataset.theme=p.theme;favs=new Set(p.favs||[]);lists=p.lists||{};tpl=p.tpl||{};lic=p.lic||{};favT=p.favT||{};tags=p.tags||{};plays=p.plays||{};rec=p.rec||{};fade=p.fade||0;eqv=p.eq||eqv;sortM=p.sort||'add';shuf=!!p.shuffle;rep=p.repeat||0;radioMode=!!p.radio;smartCfg=Array.isArray(p.smart)?p.smart:[];fxTpl=p.fxt||{};
    if(p.spd){gspd=p.spd;A.defaultPlaybackRate=A.playbackRate=p.spd;B.defaultPlaybackRate=B.playbackRate=p.spd}$('#shuf').classList.toggle('on',shuf);$('#rep').classList.toggle('on',rep>0);$('#rep').textContent=rep===2?'↻1':'↻'}catch(e){}
  try{legacyMeta=localStorage.getItem('mm-meta')}catch(e){}
  try{pos=JSON.parse(localStorage.getItem('mm-pos')||'{}')}catch(e){}
  try{listen=JSON.parse(localStorage.getItem('mm-listen')||'{}')||{}}catch(e){}
  try{const v=parseFloat(localStorage.getItem('mm-vol'));if(!isNaN(v)){volume=Math.max(0,Math.min(1,v));A.volume=B.volume=volume;const ve=$('#vol');if(ve)ve.value=Math.round(volume*100)}}catch(e){}
  const idbOk=await idb();
  if(!idbOk||!db){showStorageError();if(legacyMeta){try{meta=JSON.parse(legacyMeta)||{}}catch(e){}}}
  else{
    const rec=await kvGet('meta');
    if(rec&&rec.v&&typeof rec.v==='object')meta=rec.v;
    else if(legacyMeta){try{meta=JSON.parse(legacyMeta)||{}}catch(e){meta={}}}
    if(legacyMeta){
      if(rec){try{localStorage.removeItem('mm-meta')}catch(e){}}
      else{try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put({k:'meta',v:meta});tx.oncomplete=()=>{try{localStorage.removeItem('mm-meta')}catch(e){}};tx.onerror=tx.onabort=()=>warnSave('No se pudo migrar la personalización al nuevo almacenamiento.')}catch(e){}}
    }
    const {idx,ci}=await migrateIndexes();
    idx.forEach(o=>{const t=trackObj(o);tracks.push(t);by[t.id]=t});
    ci.forEach(o=>{covInfo[o.id]=o.type||'image'});
    (await all('v')).forEach(o=>{const v=videoObj(o);videos.push(v);vby[v.id]=v});
  }
  render();
  ui();tc();fillTpl();applyUI();setTimeout(bkCheck,1500);setTimeout(scanDur,12000);setTimeout(checkQuota,3000);
  try{const l=localStorage.getItem('mm-last');if(l&&by[l]){try{const sq=JSON.parse(localStorage.getItem('mm-queue')||'[]').filter(x=>by[x]);ids=sq.includes(l)?sq:tracks.map(x=>x.id)}catch(e){ids=tracks.map(x=>x.id)}cur=l;skin(true)}}catch(e){}
  consumeShared();initLaunchQueue();
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').then(reg=>{
      const track=w=>{if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)showUpdate()})};
      reg.addEventListener('updatefound',()=>track(reg.installing));
      if(reg.installing)track(reg.installing);
      if(reg.waiting&&navigator.serviceWorker.controller)showUpdate();
      const check=()=>{if(navigator.onLine)reg.update().catch(()=>{})};
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
      navigator.serviceWorker.ready.then(()=>{setTimeout(()=>{try{if(!updateShown&&!sessionStorage.getItem('mm-offline-ok')){sessionStorage.setItem('mm-offline-ok','1');toast('Listo: la app ya funciona sin conexión.',3200)}}catch(e){}},700)});
    }).catch(()=>{});
    let hadCtrl=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtrl)showUpdate();else hadCtrl=true});
  }
})();
