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
/* Título con degradado de los colores 1 y 2, aclarado u oscurecido según el fondo */
function titleColors(k,m){
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const b=(m&&m.b)||'auto',dm=(m&&m.dm!==undefined)?m.dm:.8,ov=Math.min(.9,dm*.53);let bgL;
  if(b==='black')bgL=.02;else if(b==='grad'){const av=(lum(k[0])+lum(k[1])+lum(k[2]||k[1]))/3;bgL=av*(1-ov)}
  else if(b==='media')bgL=.5*(1-ov);else bgL=.06;
  const light=bgL<.32,adj=hx=>{const c=rgb(hx),[h,s,l]=hsl(c[0],c[1],c[2]);let L,S;if(light){L=Math.max(.84,Math.min(.95,l*.4+.62));S=Math.min(1,Math.max(s,.55))}else{L=Math.min(.24,Math.max(.12,l*.38));S=Math.min(1,Math.max(s,.6))}return hex(h,S*100,L*100)};
  return [adj(k[0]),adj(k[1]),light]};
function applyTitleGrad(k,m){const f=$('#full');if(!f)return;const r=titleColors(k,m);f.style.setProperty('--tg1',r[0]);f.style.setProperty('--tg2',r[1]);f.style.setProperty('--tgsh',r[2]?'rgba(0,0,0,.55)':'rgba(255,255,255,.65)');f.dataset.tgLight=r[2]?'1':'0'}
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
  if(mode==='led'){g.lineCap='round';g.lineWidth=Math.max(2.2,S*.02);const N2=56,rad=r0*1.035,step=6.283/N2;for(let i=0;i<N2;i++){const d=Math.min(i,N2-i)/(N2/2),band=2+Math.floor(d*46);sm[i]=sm[i]*.5+(fd[band]/255)*.5;const v=sm[i],a=1.5708+i*step;g.strokeStyle=i%2?k[1]:k[0];g.globalAlpha=.16+v*.84;g.beginPath();g.arc(cx,cy,rad+v*S*.018,a+step*.18,a+step*.82);g.stroke()}g.globalAlpha=1;return}
  if(mode==='mirror'){g.lineCap='round';const N2=20,gap=.052,span=gap*(N2-1);for(let j=0;j<N2;j++){const off=-span/2+j*gap,band=2+Math.floor(j/(N2-1)*58);sm[j]=sm[j]*.52+(fd[band]/255)*.48;const v=sm[j],len=S*(.022+v*.2);for(const a of[off,Math.PI-off]){const R=r0*rf(a)+S*.022,x1=cx+Math.cos(a)*R,y1=cy+Math.sin(a)*R,x2=cx+Math.cos(a)*(R+len),y2=cy+Math.sin(a)*(R+len);g.strokeStyle=j%2?k[1]:k[0];g.globalAlpha=.3+v*.7;g.lineWidth=Math.max(2.4,S*(.014-v*.004));g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}}g.globalAlpha=1;return}
  const N=mode==='wave'?96:72;for(let i=0;i<N;i++){const kk=Math.abs(i-N/2)/(N/2);sm[i]=sm[i]*.55+fd[2+Math.floor(kk*70)]/255*.45}
  if(mode==='bars'){g.lineCap='round';g.lineWidth=3.5;for(let i=0;i<N;i++){const a=i/N*6.283-1.5708,R=r0*rf(a),l=S*.03+sm[i]*S*.26;g.strokeStyle=i%2?k[1]:k[0];g.beginPath();g.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.lineTo(cx+Math.cos(a)*(R+l),cy+Math.sin(a)*(R+l));g.stroke()}return}
  [[k[0],1,3],[k[1],.55,2]].forEach(([col,amp,w])=>{const pts=[];for(let i=0;i<N;i++){const a=i/N*6.283-1.5708,r=r0*rf(a)+sm[i]*S*.26*amp;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}
    g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo((pts[N-1][0]+pts[0][0])/2,(pts[N-1][1]+pts[0][1])/2);
    for(let i=0;i<N;i++){const p=pts[i],q=pts[(i+1)%N];g.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}g.closePath();g.globalAlpha=.22;g.lineWidth=w*4;g.stroke();g.globalAlpha=1;g.lineWidth=w;g.stroke()})}

/* Personalización por canción */
function fill(t){const m=meta[t.id]||{};$('#cn').value=m.n||t.name;$('#car').value=m.ar||'';$('#cal').value=m.al||'';$('#ch').value=hu(t);$('#cs').value=m.s||'vinyl';$('#csh').value=m.sh||'circle';$('#cr').value=String(m.r??1);$('#cpx').checked=!!m.px;$('#cac').checked=!!m.a;const k=cols(t);$('#k0').value=k[0];$('#k1').value=k[1];$('#k2').value=k[2];$('#cg').value=m.g||'linear';$('#cm').value=m.mo||'spin';$('#cp').value=String(m.sp||8);$('#cz').value=m.z||'wave';$('#cb').value=m.b||'auto';$('#cx').value=m.fx||'';$('#cfi').value=m.fi||100;['pl','fr','cf','bf','tx','wv','tf','ta','xs'].forEach(i=>$('#'+i).value=m[i]===undefined?'':String(m[i]));$('#xt').value=m.xt||'';renderTagChips();$('#cq').value=m.q||'';$('#ce').value=m.be||'';$('#z2').value=m.z2||'';$('#pc').value=m.pc||'';$('#pcc').value=m.pcc||'#ffffff';$('#pa').value=m.pa||'';$('#bz').value=(m.bz||1)*100;$('#bo').value=(m.bo??1)*100;$('#dm').value=(m.dm??.8)*100;$('#bl').value=m.bl||0;syncFxUI();syncVisualUI();coverFx(m);syncLyOffset();renderRateStars()}
function updateCard(id){const t=by[id],old=document.querySelector('#grid .card[data-id="'+id+'"]');if(!t||!old)return;const nw=card(t);old.replaceWith(nw)}
function setM(k,v){const t=by[cur];if(!t)return;const m=mm(t);if(v==='')delete m[k];else m[k]=v;sv();skin(false);syncVisualUI();if(k==='n'||k==='h'||k==='ar')updateCard(t.id)}
$('#cn').oninput=e=>setM('n',e.target.value.trim());$('#car').oninput=e=>setM('ar',e.target.value.trim());$('#cal').oninput=e=>setM('al',e.target.value.trim());$('#ch').oninput=e=>setM('h',+e.target.value);
$('#cs').onchange=e=>setM('s',e.target.value==='vinyl'?'':e.target.value);$('#csh').onchange=e=>setM('sh',e.target.value==='circle'?'':e.target.value);
$('#cr').onchange=e=>setM('r',+e.target.value);
$('#cpx').onchange=e=>{setM('px',e.target.checked?1:'');if(e.target.checked&&window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})};$('#cac').onchange=e=>setM('a',e.target.checked?1:'');
$('#cimg').onclick=()=>{if(cur)$('#cfile').click()};
$('#cfile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f||!cur)return;const type=f.type.startsWith('video')?'video':'image';if(type==='video'&&f.size>25e6)alert('Este video pesa mucho y puede trabar el celular. Para ir fluido usa 720p y 30 fps (menos de ~25 MB).');putCover(cur,f,type);const mmc=mm(by[cur]);delete mmc.cx;delete mmc.cy;delete mmc.cz;if(type==='video'){if(!mmc.mo)mmc.mo='none';sv()}skin(true);drawGrid();mini()};
$('#cdel').onclick=()=>{if(!cur)return;delCover(cur);skin(true);drawGrid();mini()};
$('#crst').onclick=()=>{const t=by[cur];if(!t)return;delete meta[t.id];['','bg-','th-'].forEach(p=>delCover(p+cur));sv();skin(true);drawGrid();mini()};

/* Colores, movimiento, efecto y fondo */
['k0','k1','k2'].forEach(i=>$('#'+i).oninput=()=>{const t=by[cur];if(!t)return;const m=mm(t);m.k=[$('#k0').value,$('#k1').value,$('#k2').value];if(m.s!=='custom'){m.s='custom';$('#cs').value='custom'}sv();skin(false)});
$('#cg').onchange=e=>setM('g',e.target.value==='linear'?'':e.target.value);
/* Copiar y pegar solo la paleta de colores */
let colClip=null;try{const cc=JSON.parse(localStorage.getItem('mm-colclip')||'null');if(Array.isArray(cc)&&cc.length===3)colClip=cc.map(x=>String(x))}catch(e){}
function renderColClip(){const p=$('#cpPrev'),b=$('#psCols');if(b)b.disabled=!colClip;if(!p)return;p.innerHTML='';if(!colClip){p.textContent='Sin colores copiados';return}colClip.forEach(c=>{const i=el('i');i.style.background=c;p.appendChild(i)})}
$('#cpCols').onclick=()=>{const t=by[cur];if(!t)return toast('Primero reproduce una canción');colClip=cols(t).slice(0,3);try{localStorage.setItem('mm-colclip',JSON.stringify(colClip))}catch(e){}renderColClip();toast('Colores copiados: solo la paleta, sin efectos ni formas')};
$('#psCols').onclick=()=>{const t=by[cur];if(!t)return toast('Primero reproduce una canción');if(!colClip)return toast('Primero copia los colores de una canción');const m=mm(t);m.k=colClip.slice();sv();skin(false);fill(t);toast('Colores pegados: solo cambia la paleta de esta canción')};
renderColClip();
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
/* Importar copia: permite elegir qué canciones, videos y listas añadir */
const impSize=n=>n>=1048576?Math.max(1,Math.round(n/1048576))+' MB':n>=1024?Math.max(1,Math.round(n/1024))+' KB':n+' B';
const impErrMsg=e=>e&&e.message&&/copia|dañado|incompleto|reconocido|válida/i.test(e.message)?e.message:'No se pudo importar la copia.';
let impState=null;
async function parseBackup(f){
  if(f.size<20||await f.slice(0,5).text()!=='MMBK1')throw new Error('Ese archivo no es una copia válida.');
  const hl=new DataView(await f.slice(5,9).arrayBuffer()).getUint32(0);
  if(hl<2||hl>2e7||9+hl>f.size)throw new Error('El archivo de copia está dañado o incompleto.');
  let h;try{h=JSON.parse(await f.slice(9,9+hl).text())}catch(e){throw new Error('El encabezado de la copia está dañado.')}
  if(!h||!Array.isArray(h.items))throw new Error('Formato de copia no reconocido.');
  let total=9+hl;for(const it of h.items){if(!it||typeof it.size!=='number'||it.size<0||!it.id)throw new Error('El archivo de copia está dañado.');total+=it.size}
  if(total>f.size)throw new Error('El archivo de copia está incompleto (faltan datos).');
  const im=JSON.parse(h.meta||'{}'),ip=JSON.parse(h.prefs||'{}'),ipos=JSON.parse(h.pos||'{}');
  return {f,h,im,ip,ipos,off:9+hl};
}
function buildImportState(p){
  const {h,im,ip}=p,pol=localStorage.getItem('mm-ipol')||'mine',byK={};
  tracks.forEach(t=>byK[nk(t.name)+'|'+t.size]=t);
  const covIds=new Set(h.items.filter(x=>x.s==='c').map(x=>x.id)),tr=[],vd=[];
  h.items.forEach((it,idx)=>{
    if(it.s==='t'){const m=im[it.id]||{},e=by[it.id]||byK[nk(it.name)+'|'+it.size];tr.push({idx,id:it.id,name:m.n||it.name,ar:m.ar||'',al:m.al||'',size:it.size,exists:!!e,cover:covIds.has(it.id),fav:(ip.favs||[]).includes(it.id)})}
    else if(it.s==='v')vd.push({idx,id:it.id,name:it.name,size:it.size,exists:videos.some(v=>v.name===it.name&&v.size===it.size)});
  });
  const trIds=new Set(tr.map(x=>x.id)),ls=[];
  for(const nme in(ip.lists||{})){const ids=(ip.lists[nme]||[]).filter(i=>trIds.has(i));if(ids.length)ls.push({name:nme,ids})}
  return {...p,pol,tr,vd,ls,mode:'todo',q:'',selT:new Set(tr.map(x=>x.idx)),selV:new Set(vd.map(x=>x.idx)),selL:new Set(ls.map(x=>x.name)),extras:true,groupBy:'album',openAll:tr.length<=80,busy:false};
}
const impExLabel=pol=>pol==='copy'?'Ya la tienes · usar copia':pol==='both'?'Ya la tienes · duplicar':'Ya la tienes';
const impEligible=(st,x)=>st.mode==='styles'?x.exists:st.mode==='songs'?(!x.exists||st.pol==='both'):true;
const impEligibleV=(st,x)=>st.mode!=='styles'&&!x.exists;
const impModeText={
  todo:st=>'Se añaden las canciones marcadas y se copian sus colores, efectos, portada y letras. Si ya tienes una canción: '+(st.pol==='copy'?'se usa la de la copia.':st.pol==='both'?'se añade otra copia.':'se conserva la tuya.')+' (se cambia en Ajustes → «Si ya existe»).',
  songs:()=>'Solo se añaden los archivos de audio de las canciones marcadas, sin colores, efectos, portadas ni letras. Se muestran las que puedes añadir.',
  styles:()=>'Solo se copian colores, efectos, portada y letras de la copia sobre canciones que ya tienes. No se añade música nueva.'
};
function impSelIds(st){const s=new Set;st.tr.forEach(x=>{if(st.selT.has(x.idx)&&impEligible(st,x))s.add(x.id)});return s}
function impSelV(st){const s=new Set;if(st.mode==='styles')return s;st.vd.forEach(x=>{if(st.selV.has(x.idx)&&impEligibleV(st,x))s.add(x.idx)});return s}
function impFilterTracks(st){const q=st.q?nk(st.q):'';return st.tr.filter(x=>impEligible(st,x)&&(!q||nk(x.name+' '+x.ar+' '+x.al).includes(q)))}
function impGroups(st){
  const arr=impFilterTracks(st),key=x=>st.groupBy==='album'?(x.al.trim()||'Sin álbum'):st.groupBy==='artist'?(x.ar.trim()||'Sin artista'):'';
  const mp=new Map;for(const x of arr){const k=key(x);if(!mp.has(k))mp.set(k,[]);mp.get(k).push(x)}
  return st.groupBy==='none'?[['',arr]]:[...mp.entries()].sort((a,b)=>a[0].localeCompare(b[0],'es'));
}
function impTracksHtml(st){
  const open=st.openAll?' open':'',gs=impGroups(st),vis=gs.reduce((n,g)=>n+g[1].length,0);
  if(!vis){
    if(st.q)return '<p class="imp-none">Sin resultados para «'+esc(st.q)+'».</p>';
    if(st.mode==='styles')return '<p class="imp-none">No hay canciones de esta copia que ya tengas en tu biblioteca. Para copiar solo estilos, primero añade esas canciones o elige «Todo» para importarlas con su estilo.</p>';
    if(st.mode==='songs')return '<p class="imp-none">Todas las canciones de esta copia ya están en tu biblioteca.</p>';
    return '<p class="imp-none">Esta copia no trae canciones.</p>';
  }
  return gs.map(([g,arr])=>
    '<details class="imp-g"'+open+'><summary><input type="checkbox" data-all="1" aria-label="Marcar todo el grupo"><span class="imp-gn">'+esc(g||'Todas las canciones')+'</span><span class="imp-gc">'+arr.length+'</span></summary><div class="imp-gb">'+
    arr.map(x=>'<label class="imp-row"><input type="checkbox" data-t="'+x.idx+'"'+(st.selT.has(x.idx)?' checked':'')+'><span class="imp-tx"><span class="imp-t">'+esc(x.name)+'</span><span class="imp-s">'+esc([x.ar,impSize(x.size)].filter(Boolean).join(' · '))+(x.fav?'<span class="imp-b fav">Favorita</span>':'')+(x.cover?'<span class="imp-b">Portada</span>':'')+(x.exists&&st.mode!=='songs'?'<span class="imp-b ex">'+impExLabel(st.pol)+'</span>':'')+(st.mode==='songs'&&x.exists?'<span class="imp-b ex">Se añadirá otra copia</span>':'')+'</span></span></label>').join('')+'</div></details>').join('');
}
function renderImportBody(st){
  const modes=[['todo','Todo','Canciones + estilos'],['songs','Canciones','Solo audio, sin estilos'],['styles','Estilos','Solo en canciones que ya tienes']];
  const hint=(impModeText[st.mode]||impModeText.todo)(st);
  let s='<p class="imp-note">Elige qué quieres traer de esta copia y marca las canciones o álbumes. Solo se importa lo que marques.</p><div class="imp-modes" role="radiogroup" aria-label="Qué quieres importar">'+
    modes.map(([k,t,d])=>'<button type="button" class="imp-mode'+(st.mode===k?' on':'')+'" data-mode="'+k+'" role="radio" aria-checked="'+(st.mode===k?'true':'false')+'"><b>'+t+'</b><span>'+d+'</span></button>').join('')+'</div><p class="imp-modehint" id="impModeHint">'+hint+'</p>'+
    '<div class="imp-tools"><label>Agrupar por <select class="imp-sel" id="impGroup"><option value="album">Álbum</option><option value="artist">Artista</option><option value="none">Sin agrupar</option></select></label><span class="imp-btns"><button class="btn" type="button" data-imp="all">Todo</button><button class="btn" type="button" data-imp="none">Nada</button><button class="btn" type="button" data-imp="new"'+(st.mode==='styles'?' hidden':'')+'>Solo nuevas</button></span></div>'+
    '<div class="imp-search"><input class="in imp-q" id="impQ" type="search" placeholder="Buscar canción, artista o álbum" aria-label="Buscar en la copia" value="'+esc(st.q||'')+'"></div><div id="impList">';
  if(st.tr.length)s+='<div class="imp-sec"><div class="imp-sh"><b>Canciones <span class="imp-cnt" id="impTCnt"></span></b><button class="imp-link" type="button" id="impToggleG">'+(st.openAll?'Cerrar todo':'Abrir todo')+'</button></div><div id="impTracks">'+impTracksHtml(st)+'</div></div>';
  const vd=st.mode==='styles'?[]:st.vd.filter(x=>impEligibleV(st,x));
  if(vd.length)s+='<div class="imp-sec"><div class="imp-sh"><b>Videos <span class="imp-cnt" id="impVCnt"></span></b></div><div class="imp-box">'+vd.map(x=>'<label class="imp-row"><input type="checkbox" data-v="'+x.idx+'"'+(st.selV.has(x.idx)?' checked':'')+'><span class="imp-tx"><span class="imp-t">'+esc(x.name)+'</span><span class="imp-s">'+esc(impSize(x.size))+'</span></span></label>').join('')+'</div></div>';
  if(st.ls.length)s+='<div class="imp-sec"><div class="imp-sh"><b>Listas <span class="imp-cnt" id="impLCnt"></span></b></div><div class="imp-box">'+st.ls.map(L=>'<label class="imp-row imp-lrow"><input type="checkbox" data-l="'+esc(L.name)+'"'+(st.selL.has(L.name)?' checked':'')+'><span class="imp-tx"><span class="imp-t">'+esc(L.name)+'</span><span class="imp-s" data-lc="'+esc(L.name)+'"></span></span></label>').join('')+'</div></div>';
  s+='</div>'+(st.mode!=='songs'?'<label class="imp-ext"><input type="checkbox" id="impExtras"'+(st.extras?' checked':'')+'><span>Incluir también plantillas, etiquetas, iconos de listas y presets de audio de la copia</span></label>':'');
  $('#impBody').innerHTML=s;$('#impGroup').value=st.groupBy;syncImpUI();
}
function syncImpUI(){
  const st=impState;if(!st)return;
  document.querySelectorAll('#impTracks .imp-g').forEach(g=>{const xs=[...g.querySelectorAll('input[data-t]')],on=xs.filter(x=>x.checked).length,gc=g.querySelector('input[data-all]');if(gc){gc.checked=on>0&&on===xs.length;gc.indeterminate=on>0&&on<xs.length}});
  const selIds=impSelIds(st),selV=impSelV(st);let lOk=0;
  document.querySelectorAll('#impList input[data-l]').forEach(c=>{const nme=c.getAttribute('data-l'),L=st.ls.find(x=>x.name===nme);if(!L)return;const n=L.ids.filter(id=>selIds.has(id)).length,row=c.closest('.imp-row'),sub=row.querySelector('[data-lc]');if(sub)sub.textContent=n+' de '+L.ids.length+' canciones'+(n?'':' · elige alguna canción');c.disabled=n===0;row.classList.toggle('dim',!n);if(n&&st.selL.has(nme))lOk++});
  const tSel=selIds.size,vSel=selV.size,tc=$('#impTCnt'),vc=$('#impVCnt'),lc=$('#impLCnt'),tElig=st.tr.filter(x=>impEligible(st,x)).length,vElig=st.vd.filter(x=>impEligibleV(st,x)).length;
  if(tc)tc.textContent='('+tSel+' de '+tElig+')';if(vc)vc.textContent='('+vSel+' de '+vElig+')';if(lc)lc.textContent='('+lOk+' de '+st.ls.length+')';
  const parts=[];if(tSel)parts.push(st.mode==='styles'?tSel+(tSel===1?' estilo':' estilos'):tSel+(tSel===1?' canción':' canciones')+(st.mode==='songs'?' (solo audio)':''));if(vSel)parts.push(vSel+(vSel===1?' video':' videos'));if(lOk)parts.push(lOk+(lOk===1?' lista':' listas'));
  if(!st.busy){$('#impSum').textContent=parts.length?parts.join(', '):'Nada seleccionado';$('#impOk').disabled=!parts.length}
}
function openImportDlg(p){
  impState=buildImportState(p);
  $('#impBack').hidden=false;$('#impDlg').classList.remove('busy','done');
  $('#impTitle').textContent='Importar copia';$('#impOk').disabled=false;$('#impCancel').disabled=false;$('#impX').disabled=false;
  renderImportBody(impState);$('#impBody').scrollTop=0;
  setTimeout(()=>{try{$('#impDlg').focus()}catch(e){}},30);
}
function closeImport(){if(!impState||impState.busy)return;impState=null;$('#impBack').hidden=true;try{const b=$('#im');if(b)b.focus()}catch(e){}}
$('#impX').onclick=closeImport;$('#impCancel').onclick=closeImport;
$('#impBack').addEventListener('click',e=>{if(e.target.id==='impBack')closeImport()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&impState&&!impState.busy){e.stopImmediatePropagation();closeImport()}},true);
$('#impDlg').addEventListener('input',e=>{
  if(e.target&&e.target.id==='impQ'){const st=impState;if(!st)return;st.q=e.target.value.trim();const box=$('#impTracks');if(box)box.innerHTML=impTracksHtml(st);syncImpUI()}
});
$('#impDlg').addEventListener('click',e=>{
  const st=impState;if(!st||st.busy)return;
  const mb=e.target.closest('[data-mode]');
  if(mb){const k=mb.dataset.mode;if(k&&k!==st.mode){st.mode=k;renderImportBody(st);$('#impBody').scrollTop=0}return}
  const b=e.target.closest('[data-imp]');
  if(b){const k=b.dataset.imp,elig=st.tr.filter(x=>impEligible(st,x)),ev=st.vd.filter(x=>impEligibleV(st,x));
    if(k==='all'){st.selT=new Set(elig.map(x=>x.idx));st.selV=new Set(ev.map(x=>x.idx));st.selL=new Set(st.ls.map(x=>x.name))}
    else if(k==='none'){st.selT=new Set;st.selV=new Set;st.selL=new Set}
    else{const nwT=st.tr.filter(x=>impEligible(st,x)&&!x.exists);st.selT=new Set(nwT.map(x=>x.idx));st.selV=new Set(ev.filter(x=>!x.exists).map(x=>x.idx));const nids=new Set(nwT.map(x=>x.id));st.selL=new Set(st.ls.filter(L=>L.ids.some(id=>nids.has(id))).map(L=>L.name))}
    document.querySelectorAll('#impList input[data-t]').forEach(x=>x.checked=st.selT.has(+x.dataset.t));
    document.querySelectorAll('#impList input[data-v]').forEach(x=>x.checked=st.selV.has(+x.dataset.v));
    document.querySelectorAll('#impList input[data-l]').forEach(x=>x.checked=st.selL.has(x.getAttribute('data-l')));
    syncImpUI();return}
  if(e.target.id==='impToggleG'){st.openAll=!st.openAll;document.querySelectorAll('#impTracks details.imp-g').forEach(d=>d.open=st.openAll);e.target.textContent=st.openAll?'Cerrar todo':'Abrir todo'}
});
$('#impDlg').addEventListener('change',e=>{
  const st=impState,c=e.target;if(!st||!c)return;
  if(c.id==='impGroup'){st.groupBy=c.value;const box=$('#impTracks');if(box)box.innerHTML=impTracksHtml(st);syncImpUI();return}
  if(c.id==='impExtras'){st.extras=c.checked;return}
  if(st.busy||c.type!=='checkbox')return;
  if(c.dataset.t!==undefined){const k=+c.dataset.t;if(c.checked)st.selT.add(k);else st.selT.delete(k)}
  else if(c.dataset.v!==undefined){const k=+c.dataset.v;if(c.checked)st.selV.add(k);else st.selV.delete(k)}
  else if(c.dataset.l!==undefined){const n=c.getAttribute('data-l');if(c.checked)st.selL.add(n);else st.selL.delete(n)}
  else if(c.dataset.all!==undefined){const g=c.closest('.imp-g');g.querySelectorAll('input[data-t]').forEach(x=>{const k=+x.dataset.t;x.checked=c.checked;if(c.checked)st.selT.add(k);else st.selT.delete(k)})}
  else return;
  syncImpUI();
});
async function runImport(){
  const st=impState;if(!st||st.busy)return;
  st.busy=true;$('#impDlg').classList.add('busy');$('#impOk').disabled=true;$('#impCancel').disabled=true;$('#impX').disabled=true;
  try{const msg=await applyImport(st,t=>{$('#impSum').textContent=t});bk(msg);$('#impTitle').textContent='Copia importada';$('#impSum').textContent=msg;$('#impDlg').classList.remove('busy');$('#impDlg').classList.add('done');setTimeout(()=>location.reload(),1600)}
  catch(e){st.busy=false;const m=impErrMsg(e);try{bk(m)}catch(x){};$('#impDlg').classList.remove('busy');syncImpUI();$('#impSum').textContent=m}
}
$('#impOk').onclick=runImport;
async function applyImport(st,onProg){
  const {f,h,im,ip,ipos,pol,off:off0}=st,mode=st.mode||'todo',doSongs=mode!=='styles',doStyles=mode!=='songs';
  const selIds=impSelIds(st),selV=impSelV(st),byK={},map={},had={};
  tracks.forEach(t=>byK[nk(t.name)+'|'+t.size]=t);
  let nw=0,ex=0,nv=0,nl=0,ns=0;
  st.tr.forEach(x=>{if(!selIds.has(x.id))return;const it=h.items[x.idx],e=by[it.id]||byK[nk(it.name)+'|'+it.size];
    if(mode==='styles'){if(!e)return;map[it.id]=e.id;had[it.id]=1;ns++;return}
    if(e&&pol!=='both'){map[it.id]=e.id;had[it.id]=1;ex++}
    else{map[it.id]=e?Date.now()+'-'+Math.random().toString(36).slice(2,7):it.id;nw++}});
  const selL=new Set(st.ls.filter(L=>st.selL.has(L.name)&&L.ids.some(id=>selIds.has(id))).map(L=>L.name));
  let off=off0,n=0;
  for(let i=0;i<h.items.length;i++){const it=h.items[i],o=off;off+=it.size;
    if(it.s==='t'){if(!doSongs||!selIds.has(it.id)||had[it.id])continue;if(onProg)onProg('Importando canciones… '+(++n));const iid=map[it.id],blob=f.slice(o,o+it.size,it.mime||'');await putP('t',{id:iid,name:it.name,fn:it.fn,blob});await putP('i',{id:iid,name:it.name,size:blob.size,fn:it.fn||''})}
    else if(it.s==='v'){if(mode==='styles'||!selV.has(i))continue;if(videos.find(v=>v.name===it.name&&v.size===it.size))continue;if(onProg)onProg('Importando videos… '+(++n));const vid=vby[it.id]?Date.now()+'-'+Math.random().toString(36).slice(2,7):it.id;await putP('v',{id:vid,name:it.name,fn:it.fn,blob:f.slice(o,o+it.size,it.mime||'')});nv++}
    else if(it.s==='c'){if(!doStyles)continue;const pre=it.id.startsWith('bg-')?'bg-':it.id.startsWith('th-')?'th-':'',tid=it.id.slice(pre.length),id=map[tid];if(!id)continue;const fid=pre+id;if(mode==='todo'&&had[tid]&&pol==='mine'&&hasCov(fid))continue;const blob=f.slice(o,o+it.size,it.mime||'');await putP('c',{id:fid,type:it.ct,blob});await putP('ci',{id:fid,type:it.ct})}}
  if(doStyles)for(const k in im){const id=map[k];if(!id)continue;if(had[k]){if(pol==='copy'||mode==='styles')meta[id]=im[k];else if(!meta[id]||!Object.keys(meta[id]).length)meta[id]=im[k]}else meta[id]=im[k]}
  for(const nme of selL){const mp=(ip.lists[nme]||[]).map(i=>map[i]).filter(Boolean);if(!mp.length)continue;lists[nme]=[...new Set([...(lists[nme]||[]),...mp])];nl++}
  if(mode!=='styles')(ip.favs||[]).forEach(i=>{if(map[i])favs.add(map[i])});
  if(mode!=='songs'&&st.extras){for(const k in(ip.tpl||{}))if(!tpl[k]||pol==='copy')tpl[k]=ip.tpl[k];for(const k in(ip.lic||{}))if(!lic[k]||pol==='copy')lic[k]=ip.lic[k];for(const k in(ip.tags||{}))if(!tags[k])tags[k]=ip.tags[k];for(const k in(ip.fxt||{}))if(!fxTpl[k]||pol==='copy')fxTpl[k]=ip.fxt[k]}
  if(mode!=='styles'){for(const k in(ip.plays||{})){const id=map[k];if(id)plays[id]=Math.max(plays[id]||0,ip.plays[k])}for(const k in(ip.rec||{})){const id=map[k];if(id)rec[id]=Math.max(rec[id]||0,ip.rec[k])}for(const k in ipos){const id=map[k];if(id&&!pos[id])pos[id]=ipos[k]}try{localStorage.setItem('mm-pos',JSON.stringify(pos))}catch(e){}}
  sv();saveMetaNow();
  let msg;
  if(mode==='styles')msg='Listo: '+ns+(ns===1?' estilo copiado':' estilos copiados');
  else if(mode==='songs')msg='Listo: '+nw+(nw===1?' canción añadida':' canciones añadidas')+' (solo audio)';
  else msg='Listo: '+nw+(nw===1?' canción nueva':' canciones nuevas')+', '+ex+' ya '+(ex===1?'existía':'existían')+' ('+(pol==='mine'?'conservé las tuyas':pol==='copy'?'usé las de la copia':'conservé las dos')+')';
  if(nl)msg+=', '+nl+(nl===1?' lista':' listas');if(nv)msg+=', '+nv+(nv===1?' video':' videos');
  return msg+'. Recargando…';
}
async function importAll(f){if(!f)return;try{await appReadyPromise;openImportDlg(await parseBackup(f))}catch(e){bk(impErrMsg(e))}}
