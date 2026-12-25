/* Iconos de listas */
let lic={};
let listCovT=0;
function listRefreshCov(){if(view!=='lists'||open)return;clearTimeout(listCovT);listCovT=setTimeout(()=>{if(view==='lists'&&!open)render()},150)}
const coverUrl=x=>{const tid=x.id,th='th-'+tid,mt=covType(tid),tt=covType(th),cid=mt==='image'?tid:tt==='image'?th:null;if(!cid)return null;const c=cov[cid];if(c)return c.url;loadCov(cid).then(z=>{if(z)listRefreshCov()});return null};
function dsc(x,l,sz,z,cls){const d=el('div','dsc'+(cls?' '+cls:''));d.style.cssText='left:'+l+'px;width:'+sz+'px;height:'+sz+'px;top:'+(64-sz)/2+'px;z-index:'+z;if(x){d.style.setProperty('--h',hu(x));const u=coverUrl(x);if(u)d.style.backgroundImage='url('+u+')'}else if(!cls)d.classList.add('emp');return d}
function sqr(x,l,t,sz,z){const d=el('div','sqr');d.style.cssText='left:'+l+'px;top:'+t+'px;width:'+sz+'px;height:'+sz+'px;z-index:'+z;if(x){d.style.setProperty('--h',hu(x));const u=coverUrl(x);if(u)d.style.backgroundImage='url('+u+')';else d.innerHTML=ic('music','ph')}else d.innerHTML=ic('music','ph');return d}
function listIcon(n){const ts=(lists[n]||[]).map(i=>by[i]).filter(Boolean),I=lic[n]||{},c=I.c||hex(hash(n),70,55);let t=I.t||'auto';if(t==='auto')t=ts.length>3?'album':'discs';
  const w=el('div','lic');w.style.setProperty('--lc',c);
  if(t==='discs'){const k=Math.min(3,Math.max(1,ts.length)),cfg={1:[[20,56]],2:[[8,50],[38,50]],3:[[2,46],[26,46],[50,46]]}[k];cfg.forEach(([l,sz],i)=>w.appendChild(dsc(ts[i],l,sz,10-i)))}
  else if(t==='album'){w.appendChild(dsc(ts[1]||ts[0],36,52,1));w.appendChild(sqr(ts[0],4,4,56,2))}
  else if(t==='stack'){const P=[[4,10],[14,6],[24,2]];for(let i=Math.min(3,Math.max(1,ts.length))-1;i>=0;i--)w.appendChild(sqr(ts[i],P[i][0],P[i][1],44,10-i))}
  else if(t==='vinyl'){const d=dsc(null,18,60,1,'vin'),lb=el('span','lbl'),u=ts[0]&&coverUrl(ts[0]);if(u)lb.style.backgroundImage='url('+u+')';d.appendChild(lb);w.appendChild(d)}
  else if(t==='cd')w.appendChild(dsc(null,20,56,1,'cdd'));
  else if(t==='cassette')w.innerHTML="<svg viewBox='0 0 96 64' width='96' height='64' aria-hidden='true'><rect x='4' y='6' width='88' height='52' rx='7' fill='"+c+"'/><rect x='12' y='12' width='72' height='26' rx='4' fill='#fff' opacity='.92'/><circle cx='34' cy='25' r='7' fill='#2a2a35'/><circle cx='62' cy='25' r='7' fill='#2a2a35'/><circle cx='34' cy='25' r='2.5' fill='#fff'/><circle cx='62' cy='25' r='2.5' fill='#fff'/><path d='M20 46h56l-5 9H25z' fill='#00000040'/><circle cx='28' cy='50' r='2' fill='#fff8'/><circle cx='68' cy='50' r='2' fill='#fff8'/></svg>";
  return w}
function listCard(n){const box=el('div','lcard'),r=el('div','row lcr'),tx=el('div'),b=el('b'),sp=el('span'),ed=el('button','btn','Personalizar'),k=lists[n].length;
  b.textContent=n;sp.textContent=k+(k===1?' canción':' canciones');sp.style.color='var(--mu)';tx.append(b,sp);tx.style.cssText='flex:1;min-width:0;display:flex;flex-direction:column';
  r.append(listIcon(n),tx,ed);r.onclick=e=>{if(e.target.closest('button'))return;open=n;render()};
  const pn=el('div','led');pn.hidden=true;pn.innerHTML="<label>Icono <select class='sel'><option value='auto'>Automático</option><option value='discs'>Discos</option><option value='album'>Álbum</option><option value='cassette'>Cassette</option><option value='vinyl'>Vinilo</option><option value='cd'>CD</option><option value='stack'>Pila de portadas</option></select></label><label>Color <input type='color'></label><label>Nombre <input class='in'></label><button class='btn m'>Guardar</button>";
  const se=pn.querySelector('select'),co=pn.querySelector('input[type=color]'),ni=pn.querySelector('.in'),gb=pn.querySelector('button'),I=lic[n]||{};se.value=I.t||'auto';co.value=I.c||hex(hash(n),70,55);ni.value=n;
  ed.onclick=e=>{e.stopPropagation();pn.hidden=!pn.hidden};
  gb.onclick=()=>{const nn=ni.value.trim()||n;if(nn!==n&&lists[nn])return toast('Ya existe una lista con ese nombre');lic[nn]={t:se.value,c:co.value};if(nn!==n){lists[nn]=lists[n];delete lists[n];delete lic[n]}sv();render()};
  box.append(r,pn);return box}

/* v14: looks, reproductores, filtros, título, forma de onda, modo simple */
let tiltOn=localStorage.getItem('mm-tilt')==='1',hapt=localStorage.getItem('mm-hapt')==='1',lastLook='',lastGenre='',lookCat='all',genreCat='all';
document.documentElement.dataset.perf=perfM;document.documentElement.dataset.tr=localStorage.getItem('mm-tr')||'';
function setPerf(v){if(v==='simple'&&perfM!=='simple')try{localStorage.setItem('mm-perf-prev',perfM)}catch(x){}perfM=v;try{localStorage.setItem('mm-perf',v)}catch(x){}
  Q=v==='high'?2:(v==='low'||v==='simple')?0:Math.min(Q,2);P=[];PS=[];document.documentElement.dataset.perf=v;if($('#pf'))$('#pf').value=v;if($('#simp'))$('#simp').checked=v==='simple';
  try{clr()}catch(e){}vsync();titleFx();if(!raf)raf=requestAnimationFrame(tick);toast(v==='simple'?'Modo simple activado':'Modo de rendimiento: '+v)}
function setTilt(on){tiltOn=on;try{localStorage.setItem('mm-tilt',on?'1':'0')}catch(x){}const f=$('#full');if(on){f.dataset.tilt='1';if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})}else delete f.dataset.tilt}
if(tiltOn)$('#full').dataset.tilt='1';
addEventListener('deviceorientation',e=>{const f=$('#full'),px=f.dataset.px==='1';if((!tiltOn&&!px)||perfM==='simple')return;const gx=Math.max(-1,Math.min(1,(e.gamma||0)/30)),gy=Math.max(-1,Math.min(1,((e.beta||0)-45)/30));if(tiltOn){f.style.setProperty('--tx',gx);f.style.setProperty('--ty',gy)}if(px){f.style.setProperty('--px',gx);f.style.setProperty('--py',gy)}});
$('#full').addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const f=$('#full');f.style.setProperty('--px',((e.clientX/innerWidth-.5)*2).toFixed(3));f.style.setProperty('--py',((e.clientY/innerHeight-.5)*2).toFixed(3))});
$('#full').addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse')return;const f=$('#full');f.style.setProperty('--px','0');f.style.setProperty('--py','0')});
const ARM="<svg viewBox='0 0 100 100' aria-hidden='true'><circle cx='88' cy='12' r='9' fill='#bbb'/><path d='M88 12 L28 78' stroke='#ddd' stroke-width='5' stroke-linecap='round'/><rect x='17' y='72' width='18' height='10' rx='3' transform='rotate(-40 26 77)' fill='#eee'/></svg>";
function buildPl2(t,m){const p=$('#pl2'),pl=m.pl||'',u=coverUrl(t);p.innerHTML='';
  if(pl==='cassette'){p.innerHTML="<div class='cas'><i class='cscrew a'></i><i class='cscrew b'></i><i class='cscrew c'></i><i class='cscrew d'></i><div class='lb'></div><div class='cwin'><i class='rl'></i><i class='rl'></i></div><div class='cw'><span></span><span></span><span></span></div></div>";if(u)p.querySelector('.lb').style.backgroundImage='url('+u+')'}
  else if(pl==='spk'){p.innerHTML="<div class='bx'><div class='scr'></div><i class='wf l'></i><i class='wf r'></i><span class='btw l'></span><span class='btw r'></span></div>";if(u)p.querySelector('.scr').style.backgroundImage='url('+u+')'}
  $('#arm').innerHTML=pl==='vinyl'?ARM:''}
setInterval(()=>{const a=$('#arm');if(!a||(meta[cur]||{}).pl!=='vinyl')return;const on=!A.paused&&A.duration;a.style.transform='rotate('+(on?(-4+A.currentTime/A.duration*14):-30)+'deg)'},400);
function cvText(t,m){const cv=$('#cv');cv.querySelectorAll('.ctx,.stk').forEach(e=>e.remove());if(m.xt){const e=el('span','ctx');e.textContent=m.xt;cv.appendChild(e)}if(m.xs){const e=el('span','stk');e.textContent=m.xs;cv.appendChild(e)}}
function skinX(t,m,k,rb){const r=document.documentElement,st=$('#stage'),d=$('#disc'),c0=k[0];
  st.dataset.pl=m.pl||'';d.dataset.pl=m.pl||'';d.dataset.fr=m.fr||'';$('#cv').dataset.f=m.cf||'';$('#bgm').dataset.f=m.bf||'';$('#tex').dataset.t=m.tx||'';$('#full').dataset.px=m.px?'1':'';applyTitleGrad(k,m);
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
const LOOKCAT={};for(const n in LOOKS)LOOKCAT[n]='base';
const GENRE_BY={};GENRES.forEach(g=>{GENRE_BY[g.id]=g;LOOKS[g.name]=JSON.parse(JSON.stringify(g.look));LOOKCAT[g.name]=g.cat});
const VK=['s','sh','h','k','g','mo','sp','z','z2','r','a','be','pc','pa','b','pl','cf','bf','tf','ta','tx','fr','wv','xt','xs'];
function applyLook(id,n){const t=by[id],L=LOOKS[n];if(!t||!L)return;const m=mm(t),pb=m.b;VK.forEach(k=>delete m[k]);Object.assign(m,JSON.parse(JSON.stringify(L)));if(pb==='media')m.b='media';if(covType(id)==='video')m.mo='none'}
function renderLooks(){const box=$('#lkg');if(!box)return;catChips($('#lkCats'),[...new Set(Object.keys(LOOKS).map(n=>LOOKCAT[n]))],lookCat,k=>{lookCat=k;renderLooks()});box.innerHTML='';for(const n in LOOKS){if(lookCat!=='all'&&LOOKCAT[n]!==lookCat)continue;const L=LOOKS[n],b=el('button','lkb'+(lastLook===n?' on':''));b.type='button';b.dataset.look=n;b.style.setProperty('--lk1',L.k[0]);b.style.setProperty('--lk2',L.k[1]);b.style.setProperty('--lk3',L.k[2]);const d=el('i','lkd'),s=el('span','lkn');s.textContent=n;b.append(d,s);b.onclick=()=>{if(!cur)return toast('Primero reproduce una canción');lastLook=n;applyLook(cur,n);refresh('Look «'+n+'» aplicado');renderLooks()};box.appendChild(b)}}
renderLooks();
$('#lka').onclick=()=>{if(!lastLook)return toast('Primero elige un look');if(!tracks.length||!confirm('¿Aplicar «'+lastLook+'» a todas las canciones?'))return;tracks.forEach(t=>applyLook(t.id,lastLook));refresh('Look aplicado a '+tracks.length+' canciones')};
function applyGenre(id,gid){const g=GENRE_BY[gid],t=by[id];if(!g||!t)return;applyLook(id,g.name);const m=mm(t);m.fx=g.id;delete m.fi;if(fxBypass)setFxBypass(false,true);syncFxUI()}
function renderGenres(){const box=$('#gnGrid');if(!box)return;catChips($('#gnCats'),[...new Set(GENRES.map(g=>g.cat))],genreCat,k=>{genreCat=k;renderGenres()});box.innerHTML='';GENRES.forEach(g=>{if(genreCat!=='all'&&g.cat!==genreCat)return;const L=g.look,b=el('button','lkb'+(lastGenre===g.id?' on':''));b.type='button';b.dataset.genre=g.id;b.title=g.name+' · '+g.desc;b.style.setProperty('--lk1',L.k[0]);b.style.setProperty('--lk2',L.k[1]);b.style.setProperty('--lk3',L.k[2]);const d=el('i','lkd'),s=el('span','lkn');s.textContent=g.name;b.append(d,s);b.onclick=()=>{if(!cur)return toast('Primero reproduce una canción');lastGenre=g.id;lastLook=g.name;applyGenre(cur,g.id);refresh('Género «'+g.name+'» aplicado: efecto + look');renderGenres();renderLooks()};box.appendChild(b)})}
renderGenres();
$('#gna').onclick=()=>{if(!lastGenre)return toast('Primero elige un género');const g=GENRE_BY[lastGenre];if(!g||!tracks.length||!confirm('¿Aplicar «'+g.name+'» (efecto de audio y look) a todas las canciones?'))return;tracks.forEach(t=>applyGenre(t.id,lastGenre));refresh('Género aplicado a '+tracks.length+' canciones')};
['pl','fr','cf','bf','tx','wv','tf','ta','xs'].forEach(i=>$('#'+i).onchange=e=>setM(i,e.target.value));
$('#xt').oninput=e=>setM('xt',e.target.value.trim());
/* Tarjetas con inclinación (solo mouse) */
$('#main').addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||perfM==='simple'||perfM==='low')return;const c=e.target.closest('.card');if(!c)return;const a=c.querySelector('.art'),r=a.getBoundingClientRect();a.style.transform='perspective(500px) rotateX('+(-((e.clientY-r.top)/r.height-.5)*10)+'deg) rotateY('+(((e.clientX-r.left)/r.width-.5)*10)+'deg) scale(1.04)'});
$('#main').addEventListener('pointerout',e=>{const c=e.target.closest&&e.target.closest('.card');if(c&&!c.contains(e.relatedTarget))c.querySelector('.art').style.transform=''});

/* v16: corazones, favoritas e interfaz */
const HEART=ic('heart','hs'),
 MORE=ic('ellipsis'),
 PLAYI=ic('play','fl'),
 GRIDI=ic('layout-grid'),
 LISTI=ic('list');
let favT={},favSort='rec',vmode=localStorage.getItem('mm-vm')||'grid';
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
  pa.innerHTML=PLAYI+'Reproducir';ps.innerHTML=ic('shuffle','lead')+'Aleatorio';ss.value=favSort;ss.onchange=e=>{favSort=e.target.value;drawGrid()};pa.onclick=()=>playFavs(false);ps.onclick=()=>playFavs(true);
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
const THEMES={
 neon:{name:'Neón',ac:'#00f0ff',ai:'#00161a',dbg:'#070a14',dpn:'#0f1426',dln:'#1d2745',dmu:'#8fa6b5',lac:'#007a8a',lai:'#ffffff',lbg:'#eef8fb',lpn:'#ffffff',lln:'#c9e5ea',lmu:'#4f6b73'},
 sunset:{name:'Atardecer',ac:'#ff7a59',ai:'#1c0a05',dbg:'#140a0e',dpn:'#22121a',dln:'#3a2230',dmu:'#b99aa3',lac:'#c2410c',lai:'#fff7ed',lbg:'#fff5ef',lpn:'#ffffff',lln:'#f3d6c8',lmu:'#7c5c52'},
 forest:{name:'Bosque',ac:'#5ed38a',ai:'#04170c',dbg:'#08120d',dpn:'#10201a',dln:'#1b3329',dmu:'#8fae9c',lac:'#15803d',lai:'#f0fdf4',lbg:'#f0faf3',lpn:'#ffffff',lln:'#c9e8d3',lmu:'#52705d'},
 ocean:{name:'Océano',ac:'#4aa8ff',ai:'#021426',dbg:'#06101c',dpn:'#0d1c2e',dln:'#1a2f48',dmu:'#8aa5bd',lac:'#0369a1',lai:'#f0f9ff',lbg:'#eff7fd',lpn:'#ffffff',lln:'#c7e0f0',lmu:'#4d6b80'},
 rose:{name:'Rosa',ac:'#ff6fae',ai:'#210512',dbg:'#150a12',dpn:'#241320',dln:'#3a2133',dmu:'#b896a8',lac:'#be185d',lai:'#fff1f6',lbg:'#fff1f7',lpn:'#ffffff',lln:'#f4cfe0',lmu:'#7d5269'},
 obsidian:{name:'Obsidiana',ac:'#94a3b8',ai:'#0b0f17',dbg:'#08090d',dpn:'#11141b',dln:'#232a37',dmu:'#8b93a6',lac:'#475569',lai:'#f8fafc',lbg:'#f4f5f7',lpn:'#ffffff',lln:'#d7dce5',lmu:'#5d6678'},
 mint:{name:'Menta',ac:'#5eead4',ai:'#042f2e',dbg:'#061412',dpn:'#0c201d',dln:'#18403a',dmu:'#8bb0aa',lac:'#0d9488',lai:'#f0fdfa',lbg:'#effaf7',lpn:'#ffffff',lln:'#c2e8df',lmu:'#50736c'},
 lavender:{name:'Lavanda',ac:'#c4b5fd',ai:'#1e1038',dbg:'#0e0a1b',dpn:'#181228',dln:'#2f2549',dmu:'#a196bf',lac:'#7c3aed',lai:'#f5f3ff',lbg:'#f6f3ff',lpn:'#ffffff',lln:'#ddd2f7',lmu:'#675c80'}};
(()=>{let css='';for(const k in THEMES){const T=THEMES[k],light='--ac:'+T.lac+';--ai:'+T.lai+';--bg:'+T.lbg+';--pn:'+T.lpn+';--ln:'+T.lln+';--mu:'+T.lmu+';color-scheme:light',dark='--ac:'+T.ac+';--ai:'+T.ai+';--bg:'+T.dbg+';--pn:'+T.dpn+';--ln:'+T.dln+';--mu:'+T.dmu+';color-scheme:dark';css+=':root[data-th='+k+']{'+light+'}:root[data-theme=dark][data-th='+k+']{'+dark+'}@media(prefers-color-scheme:dark){:root[data-th='+k+']:not([data-theme=light]){'+dark+'}}'}const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)})();
function applyUI(){const r=document.documentElement;r.dataset.th=localStorage.getItem('mm-th')||'';r.style.zoom=localStorage.getItem('mm-uis')||'';r.dataset.rm=localStorage.getItem('mm-rm')==='1'?'1':''}
function renderThemeGrid(){const g=$('#thGrid');if(!g)return;g.innerHTML='';const cur=localStorage.getItem('mm-th')||'';const items=[['','Predeterminado',null],...Object.keys(THEMES).map(k=>[k,THEMES[k].name,THEMES[k]])];
  items.forEach(([k,name,T])=>{const b=el('button','theme-swatch'+(k===cur?' on':''));b.type='button';b.dataset.th=k;b.setAttribute('role','radio');b.setAttribute('aria-checked',k===cur?'true':'false');b.setAttribute('aria-label','Tema '+name);const i=el('i',T?'':'def');if(T){b.style.setProperty('--sw-a',T.ac);b.style.setProperty('--sw-b',T.dpn);i.style.background='linear-gradient(135deg,'+T.ac+' 0 46%,'+T.dpn+' 46% 100%)'}const sp=el('span');sp.textContent=name;b.append(i,sp);b.onclick=()=>{try{localStorage.setItem('mm-th',k)}catch(e){}const ts=$('#ths');if(ts)ts.value=k;applyUI();tc();renderThemeGrid()};g.appendChild(b)})}
function accHandlers(){const ts=$('#ths');ts.innerHTML='<option value="">Predeterminado</option>'+Object.keys(THEMES).map(k=>'<option value="'+k+'">'+THEMES[k].name+'</option>').join('');ts.value=localStorage.getItem('mm-th')||'';ts.onchange=e=>{try{localStorage.setItem('mm-th',e.target.value)}catch(x){}applyUI();tc();renderThemeGrid()};renderThemeGrid();
  $('#uis').value=localStorage.getItem('mm-uis')||'1';$('#uis').onchange=e=>{try{localStorage.setItem('mm-uis',e.target.value==='1'?'':e.target.value)}catch(x){}applyUI()};
  $('#rmo').checked=localStorage.getItem('mm-rm')==='1';$('#rmo').onchange=e=>{try{localStorage.setItem('mm-rm',e.target.checked?'1':'0')}catch(x){}applyUI()};
  $('#nfl').checked=noFlash;$('#nfl').onchange=e=>{noFlash=e.target.checked;try{localStorage.setItem('mm-nfl',noFlash?'1':'0')}catch(x){}}}
