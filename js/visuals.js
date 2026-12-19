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
function fill(t){const m=meta[t.id]||{};$('#cn').value=m.n||t.name;$('#car').value=m.ar||'';$('#cal').value=m.al||'';$('#ch').value=hu(t);$('#cs').value=m.s||'vinyl';$('#csh').value=m.sh||'circle';$('#cr').value=String(m.r??1);$('#cac').checked=!!m.a;const k=cols(t);$('#k0').value=k[0];$('#k1').value=k[1];$('#k2').value=k[2];$('#cg').value=m.g||'linear';$('#cm').value=m.mo||'spin';$('#cp').value=String(m.sp||8);$('#cz').value=m.z||'wave';$('#cb').value=m.b||'auto';$('#cx').value=m.fx||'';$('#cfi').value=m.fi||100;['pl','fr','cf','bf','tx','wv','tf','ta','xs'].forEach(i=>$('#'+i).value=m[i]===undefined?'':String(m[i]));$('#xt').value=m.xt||'';renderTagChips();$('#cq').value=m.q||'';$('#ce').value=m.be||'';$('#z2').value=m.z2||'';$('#pc').value=m.pc||'';$('#pcc').value=m.pcc||'#ffffff';$('#pa').value=m.pa||'';$('#bz').value=(m.bz||1)*100;$('#bo').value=(m.bo??1)*100;$('#dm').value=(m.dm??.8)*100;$('#bl').value=m.bl||0;syncFxUI();syncVisualUI();coverFx(m);syncLyOffset();renderRateStars()}
function updateCard(id){const t=by[id],old=document.querySelector('#grid .card[data-id="'+id+'"]');if(!t||!old)return;const nw=card(t);old.replaceWith(nw)}
function setM(k,v){const t=by[cur];if(!t)return;const m=mm(t);if(v==='')delete m[k];else m[k]=v;sv();skin(false);syncVisualUI();if(k==='n'||k==='h'||k==='ar')updateCard(t.id)}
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
function add(files){if(!appReady){pendingAudio.push(...files);return}let first=null;for(const f of files){if(!(f.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|ogg|opus|flac|wma)$/i.test(f.name)))continue;
  const id=Date.now()+'-'+Math.random().toString(36).slice(2,7),t=trackObj({id,name:clean(f.name),blob:f,fn:f.name});tracks.push(t);by[id]=t;putTrack(t,f);applyTags(t,f).then(c=>{if(c){sv();drawGrid();mini()}});first=first||t}
  if(view!=='songs'){view='songs';open=null}render();
  if(!cur&&first){ids=tracks.map(x=>x.id);cur=first.id;A.volume=B.volume=volume;A.src=first.url;skin(true)}setTimeout(checkQuota,1200)}

/* Posición guardada y copia de seguridad */
let pos={},lastSave=0;
function savePos(f){if(!cur||!A.duration||A.duration<600||A.currentTime<5)return;if(!f&&Date.now()-lastSave<5000)return;lastSave=Date.now();pos[cur]=A.currentTime;try{localStorage.setItem('mm-pos',JSON.stringify(pos))}catch(e){}}
const bk=t=>{const e=$('#bk');if(e)e.textContent=t;toast(t)};
const putP=(st,o)=>new Promise(r=>{try{const t=db.transaction(st,'readwrite');t.objectStore(st).put(o);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>{warnSave('No se pudo guardar durante la importación: puede que falte espacio.');r(false)}}catch(e){r(false)}});
let backupDir=null;
async function buildBackupBlob(){await appReadyPromise;const items=[],parts=[],tr=await all('t'),cv=await all('c'),vd=await all('v');
  tr.forEach(o=>{items.push({s:'t',id:o.id,name:o.name,fn:o.fn,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  cv.forEach(o=>{items.push({s:'c',id:o.id,ct:o.type,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  vd.forEach(o=>{items.push({s:'v',id:o.id,name:o.name,fn:o.fn,mime:o.blob.type,size:o.blob.size});parts.push(o.blob)});
  const enc=new TextEncoder(),head=enc.encode(JSON.stringify({v:1,items,prefs:localStorage.getItem('mm-prefs'),meta:JSON.stringify(meta),pos:localStorage.getItem('mm-pos')})),len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,head.length);
  return {blob:new Blob([enc.encode('MMBK1'),len,head,...parts]),tr}}
async function exportAll(){try{bk('Preparando copia…');const {blob,tr}=await buildBackupBlob(),a=el('a');a.href=URL.createObjectURL(blob);a.download='mi-musica-respaldo.mmbk';document.body.appendChild(a);a.click();a.remove();
  try{localStorage.setItem('mm-lastbk',Date.now())}catch(e){}bk('Copia lista: '+tr.length+' canciones. Guarda el archivo en un lugar seguro.')}catch(e){bk('No se pudo crear la copia (poca memoria o espacio).')}}
async function chooseBackupDir(){if(!window.showDirectoryPicker)return toast('Este navegador no permite elegir carpeta');try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'mi-musica-backups'});let perm=await h.queryPermission({mode:'readwrite'}).catch(()=> 'prompt');if(perm!=='granted'){const r=await h.requestPermission({mode:'readwrite'});if(r!=='granted')return toast('Permiso de carpeta denegado')}backupDir=h;try{await putP('kv',{k:'backupDir',v:h})}catch(e){}refreshBkDirUi();toast('Carpeta de copias: '+h.name);autoBackupIfDue(true)}catch(e){if(e&&e.name!=='AbortError')toast('No se pudo elegir la carpeta')}}
function refreshBkDirUi(){const bar=$('#bkDirBar'),btn=$('#bkDir'),now=$('#bkNow'),info=$('#bkDirInfo');if(!bar)return;const can=!!window.showDirectoryPicker;bar.hidden=false;btn.hidden=!can;now.hidden=!backupDir||!can;if(!can){btn.hidden=true;now.hidden=true;info.textContent='Este navegador no permite copia automática a carpeta; usa Exportar copia.';return}if(backupDir){btn.textContent='Cambiar carpeta';info.textContent='Carpeta: '+backupDir.name}else{btn.textContent='Elegir carpeta para copias automáticas';info.textContent='Opcional: guarda copias automáticas cada 7 días'}}
async function writeAutoBackup(manual){if(!backupDir)return toast('Elige primero una carpeta');try{let perm=await backupDir.queryPermission({mode:'readwrite'}).catch(()=> 'prompt');if(perm!=='granted'){if(!manual)return;const r=await backupDir.requestPermission({mode:'readwrite'});if(r!=='granted')return toast('Permiso para la carpeta denegado')}const {blob}=await buildBackupBlob(),name='mi-musica-respaldo-'+new Date().toISOString().slice(0,10)+'.mmbk',fh=await backupDir.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(blob);await w.close();try{localStorage.setItem('mm-lastbk',Date.now())}catch(e){}toast((manual?'Copia guardada: ':'Copia automática guardada: ')+name)}catch(e){if(manual)toast('No se pudo guardar la copia en la carpeta')}}
function autoBackupIfDue(force){if(!backupDir||!window.showDirectoryPicker)return;const last=+localStorage.getItem('mm-lastbk')||0;if(!force&&last&&Date.now()-last<7*864e5)return;backupDir.queryPermission({mode:'readwrite'}).then(p=>{if(p==='granted')return writeAutoBackup(false)}).catch(()=>{})}
async function importAll(f){if(!f)return;try{await appReadyPromise;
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
