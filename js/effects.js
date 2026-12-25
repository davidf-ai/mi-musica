/* Iconos, forma del anillo, miniaturas de video y color de la barra del sistema */
const PLAY=ic('play','fl'),PAUSE=ic('pause','fl');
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
  sh.curve=p.drv?dcurve(p.drv*I):null;lg.gain.value=p.pan?Math.min(1,I):0;hp.frequency.value=p.hp||10;lp.frequency.value=p.lp||22000;dly.delayTime.value=p.ed||.34;fbk.gain.value=p.ef??.42;
  const on=localStorage.getItem('mm-norm')==='1';comp.threshold.value=on?-28:0;comp.ratio.value=on?10:1;comp.knee.value=on?18:0;comp.attack.value=.005;comp.release.value=.25;
  const g=PRE[m.q]||eqv,e=p.eq||[0,0,0,0,0];filt.forEach((x,i)=>x.gain.value=Math.max(-12,Math.min(15,g[i]+e[i]*I)));try{vsync()}catch(e){}}
function tick2(){const t=A.currentTime,d=A.duration;{const e=document.querySelector('#mpr i');if(e&&d)e.style.width=(t/d*100)+'%'}posState();drawWf(d?t/d:0);
  if(loopA!=null&&loopB!=null&&t>=loopB)A.currentTime=loopA;lyr(t);maybeCrossfade()}
function updateBpmUI(){const el=$('#bpmShow');if(!el)return;const n=performance.now();if(n-(updateBpmUI.t||0)<500)return;updateBpmUI.t=n;el.textContent=bpmEst?Math.round(bpmEst)+' BPM':'— BPM'}
function beatCheck(low,mid,now,dt){if(perfM==='simple')return;
  let flux=0;for(let i=1;i<=30;i++){const v=fd[i];if(v>prevSpec[i])flux+=v-prevSpec[i];prevSpec[i]=v}flux/=30*255;
  fluxSlow+=(flux-fluxSlow)*Math.min(1,dt*3.2);fluxPeak=Math.max(flux,fluxPeak*Math.exp(-dt*2.2));
  const sens=Math.max(.3,((meta[cur]||{}).bs||100)/100),minIv=bpmEst?Math.max(155,60000/bpmEst*.55):180,th=Math.max(.011,fluxSlow*1.22+.007)/sens;
  if(flux>th&&flux>fluxPeak*.48&&low>.04&&now-lastBeat>minIv){
    if(lastBeat){const iv2=now-lastBeat;if(iv2>240&&iv2<1300){lastBeatIv=lastBeatIv?lastBeatIv*.8+iv2*.2:iv2;const bpm=60000/lastBeatIv;bpmEst=bpmEst?bpmEst*.8+bpm*.2:bpm}}
    lastBeat=now;updateBpmUI();const b=(meta[cur]||{}).be;if(!b&&!hapt)return;if(hapt&&navigator.vibrate)navigator.vibrate(14);
    if(document.documentElement.dataset.rm||(noFlash&&(b==='strobe'||b==='invert'||b==='flash')))return;beatFx(b)}}
function beatFx(b){const st=$('#stage');if(!st)return;
    if(b==='flash'){const f=$('#fl');f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
    else if(b==='invert'){const f=$('#full');f.style.filter='invert(.9) hue-rotate(180deg)';setTimeout(()=>f.style.filter='',90)}
    else if(b==='strobe'){const f=$('#fl');for(const d of[0,110])setTimeout(()=>{f.classList.remove('on');void f.offsetWidth;f.classList.add('on')},d)}
    else if(b==='pulse'){st.classList.remove('bpl');void st.offsetWidth;st.classList.add('bpl');setTimeout(()=>st.classList.remove('bpl'),540)}
    else if(b==='shock'){const s=el('i','shock');st.appendChild(s);setTimeout(()=>s.remove(),700)}
    else{const c={shake:'bs',zoom:'bz',tilt:'bt'}[b]||'bg2';st.classList.remove('bs','bg2','bz','bt');void st.offsetWidth;st.classList.add(c);setTimeout(()=>st.classList.remove(c),260)}}
const parseLy=x=>x.split(/\r?\n/).map(l=>{const m=l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);return m?[+m[1]*60+ +m[2],m[3].trim()]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]);
function parseLyAny(x){const timed=parseLy(x||'');return timed.length?{timed,plain:[]}:{timed:[],plain:String(x||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)}}
function lyoOff(){return cur?((meta[cur]||{}).lyo||0):0}
function syncLyOffset(){const o=lyoOff(),el=$('#lyoVal');if(el)el.textContent=(o>0?'+':'')+o.toFixed(1)+'s';const x=$('#lyrSheet');if(x&&x.classList.contains('open')&&ly.length)renderLyricsSheet()}
function lyr(t){const el=$('#lyr');if(!el)return;if(ly.length){const tt=t-lyoOff();let i=-1;for(let k=0;k<ly.length;k++){if(ly[k][0]<=tt)i=k;else break}if(i!==li){const old=li;li=i;el.textContent=i>=0?ly[i][1]:'';syncLySheet(i,old)}}else if(lyPlain.length){if(li!==-3){li=-3;el.textContent='Letra sin sincronizar · toca para ver'}}}
function openLyrics(){if(!cur||(!ly.length&&!lyPlain.length))return toast('Esta canción no tiene letra');$('#qs').classList.remove('open');$('#cust').classList.remove('open');$('#lyrSheet').classList.remove('full');const ex=$('#lyrExpand');if(ex)ex.textContent='Pantalla completa';$('#lyrSheet').classList.add('open');renderLyricsSheet()}
function renderLyricsSheet(){const box=$('#lyrList');if(!box)return;box.innerHTML='';if(ly.length){const off=lyoOff();ly.forEach(([time,text],i)=>{const b=el('button','lrow');if(text)b.textContent=text;else b.innerHTML=ic('music');b.onclick=()=>{if(xf.active)cancelXF();A.currentTime=Math.max(0,time+off);if(!raf)raf=requestAnimationFrame(tick);li=-2;lyr(A.currentTime);A.play().catch(()=>{})};box.appendChild(b)});syncLySheet(li,-1)}else{lyPlain.forEach(line=>{const d=el('div','lrow plain');d.textContent=line;box.appendChild(d)})}}
function syncLySheet(i,prev){const box=$('#lyrList');if(!box||!ly.length)return;const rows=box.children;if(prev!=null&&rows[prev])rows[prev].classList.remove('on');if(i>=0&&rows[i]){rows[i].classList.add('on');if($('#lyrSheet').classList.contains('open')){const r=rows[i],top=r.offsetTop-box.clientHeight/2+r.offsetHeight/2;try{box.scrollTo({top:Math.max(0,top),behavior:'smooth'})}catch(e){box.scrollTop=Math.max(0,top)}}}}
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
  bt(ic('heart','lead')+'Favoritas',()=>{selS.forEach(x=>{if(!favs.has(x))favT[x]=Date.now();favs.add(x)});sv();endSel()});
  const ls=el('select','sel');ls.innerHTML=ulists().map(n=>'<option>'+esc(n)+'</option>').join('')||'<option value="">(sin listas)</option>';d.appendChild(ls);
  bt('A la lista',()=>{const n=ls.value;if(n){selS.forEach(x=>{if(!lists[n].includes(x))lists[n].push(x)});sv();endSel()}});
  const ts=el('select','sel');ts.innerHTML=Object.keys(tpl).map(n=>'<option>'+esc(n)+'</option>').join('')||'<option value="">(sin plantillas)</option>';d.appendChild(ts);
  bt('Aplicar estilo',()=>{if(tpl[ts.value]){selS.forEach(x=>applyTpl(x,ts.value));sv();endSel()}});
  bt('Borrar',()=>{if(selS.size&&confirm('¿Quitar '+selS.size+' canciones de tu biblioteca?')){[...selS].forEach(x=>by[x]&&rm(by[x]));endSel()}});
  bt('Descargar',async()=>{for(const x of selS)if(by[x])await dl(by[x]);toast('Descargas iniciadas')});if(Object.keys(tags).length){const tsl=el('select','sel');tsl.innerHTML=Object.keys(tags).map(n=>'<option>'+esc(n)+'</option>').join('');d.appendChild(tsl);bt('Etiquetar',()=>{const g=tsl.value;if(!g)return;selS.forEach(x=>{const m=mm(by[x]),a=m.tg||[];if(!a.includes(g))m.tg=[...a,g]});sv();endSel()})}selCount();return d}
/* Cola */
function drawQ(){const l=$('#ql');l.innerHTML='';ids.forEach(id=>{const t=by[id];if(!t)return;const r=el('div','r drow'),h=el('span','hd2',ic('grip-vertical')),n=el('span');r.dataset.id=id;n.textContent=nm(t);if(id===cur)n.prepend(el('i','ico-in',ic('audio-lines')));n.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer';n.onclick=()=>play(id);const x=el('button','btn ico',ic('x'));x.setAttribute('aria-label','Quitar de la cola');x.onclick=()=>{ids=ids.filter(i=>i!==id);drawQ()};r.append(h,n,x);l.appendChild(r)});if(!l._dd){l._dd=1;dragSort(l,o=>{ids=o;skin(false)})}}
$('#fq').onclick=()=>{$('#cust').classList.remove('open');$('#qs').classList.toggle('open');drawQ()};
$('#fmore').addEventListener('click',()=>$('#qs').classList.remove('open'));

/* Rendimiento, partículas de pantalla, fondo ajustable y pestañas */
let Q=+(localStorage.getItem('mm-q')||2),perfM=localStorage.getItem('mm-perf')||'auto',ema=16,lastF=0,slow=0,PS=[],fxm='',sf=new Float32Array(40),pk=0,lastN,revOn=false;
if(perfM==='high')Q=2;if(perfM==='low'||perfM==='simple')Q=0;
const DQ=()=>{let q=[.7,1,Math.min(devicePixelRatio||1,1.5)][Q];return vidOn&&q>1?1:q},FPS=()=>{const f=[30,45,60][Q];return vidOn?Math.min(f,45):f},CAP=()=>[.5,.8,1][Q]*(vidOn?.75:1),PAm=()=>({l:.5,h:1.6}[(meta[cur]||{}).pa]||1),pcM=()=>(meta[cur]||{}).pc;
function pcol(k,i){const m=meta[cur]||{},p=m.pc||'';return p==='x'?(m.pcc||'#ffffff'):p==='w'?'#ffffff':p==='rb'?hex(performance.now()/8+(i!=null?i*37:Math.random()*360),90,62):p.length===2&&p[0]==='k'?k[+p[1]]:k[i!=null?i%2:Math.random()*k.length|0]}
function clr(){for(const id of['viz','fxc']){const z=$('#'+id);if(z.width)z.getContext('2d').clearRect(0,0,z.width,z.height)}}
function scr(bass,mid){if(perfM==='simple')return;const c=$('#fxc'),m=meta[cur]||{},mode=m.z2||'',sc=DQ()*(vidOn?.62:.75),W=innerWidth,H=innerHeight,R=Math.random;
  if(c.width!==Math.round(W*sc)){c.width=Math.round(W*sc);c.height=Math.round(H*sc)}
  const g=c.getContext('2d');g.setTransform(sc,0,0,sc,0,0);g.clearRect(0,0,W,H);if(!mode)return;
  const key=mode+(m.pc||'')+(m.pcc||'');if(key!==fxm){PS=[];fxm=key}
  const k=cols(by[cur]),pa=PAm(),cap=CAP()*pa;
  if(mode==='floor'){const N=32,bw=W/N;g.lineCap='round';g.lineWidth=bw*.55;g.globalAlpha=.6;for(let i=0;i<N;i++){const kk=Math.abs(i+.5-N/2)/(N/2);sf[i]=sf[i]*.6+fd[2+Math.floor(kk*60)]/255*.4;g.strokeStyle=pcol(k,i);g.beginPath();g.moveTo(bw*(i+.5),H);g.lineTo(bw*(i+.5),H-H*.03-sf[i]*H*.24);g.stroke()}g.globalAlpha=1;return}
  if(mode==='spot'){const t=performance.now()/1000;g.globalCompositeOperation='lighter';const n=5;for(let i=0;i<n;i++){const bx=W*((i+.5)/n)+Math.sin(t*.35+i*1.7)*W*.05,a=Math.sin(t*.45+i*1.9)*.5+Math.sin(t*.2+i)*.12,by=-H*.08,len=H*1.25,w0=W*.02+mid*W*.02,w1=W*(.07+bass*.035);for(const[wf,al]of[[1,.07],[.48,.13]]){g.save();g.translate(bx,by);g.rotate(a);g.fillStyle=k[i%k.length];g.globalAlpha=al*(.55+mid*.7);g.beginPath();g.moveTo(-w0*wf,0);g.lineTo(w0*wf,0);g.lineTo(w1*wf,len);g.lineTo(-w1*wf,len);g.closePath();g.fill();g.restore()}}g.globalAlpha=1;g.globalCompositeOperation='source-over';return}
  if(mode==='ledframe'){g.globalCompositeOperation='source-over';const gap=22,tk=5,inset=7;const top=Math.max(4,Math.floor((W-inset*2)/gap)),side=Math.max(3,Math.floor((H-inset*2)/gap));let idx=0;const draw=(x,y,w,h,band)=>{const v=Math.min(1,fd[2+(band%70)]/255*1.25);g.fillStyle=v>.55?k[idx%2]:k[idx%3];g.globalAlpha=.14+v*.86;g.fillRect(x,y,w,h);idx++};
    for(let i=0;i<top;i++){const x=inset+i*gap+gap*.2,band=Math.floor(Math.abs(i-(top-1)/2)/((top-1)/2||1)*46);draw(x,inset,gap*.56,tk,band);draw(x,H-inset-tk,gap*.56,tk,band)}
    for(let i=0;i<side;i++){const y=inset+i*gap+gap*.25,band=Math.floor(Math.abs(i-(side-1)/2)/((side-1)/2||1)*42);draw(inset,y,tk,gap*.5,band+4);draw(W-inset-tk,y,tk,gap*.5,band+4)}
    g.globalAlpha=1;return}
  if(mode==='mirrorfloor'){g.globalCompositeOperation='source-over';const st=$('#stage').getBoundingClientRect(),fr=$('#full').getBoundingClientRect(),cx=st.left-fr.left+st.width/2,cy=st.top-fr.top+st.height/2,R=st.width*.46,fl=cy+R*1.0,w=R*1.78,h=R*.42;
    const src=document.querySelector('#cv img');let ok=!!(src&&src.complete&&src.naturalWidth>0);
    g.save();g.beginPath();if(g.roundRect)g.roundRect(cx-w/2,fl,w,h,[0,0,R*.24,R*.24]);else g.rect(cx-w/2,fl,w,h);g.clip();
    g.globalAlpha=.58+mid*.12;g.translate(cx,fl);g.scale(1,-1);
    if(ok){try{g.drawImage(src,-w/2,-h,w,h)}catch(e){ok=false}}
    if(!ok){const gr=g.createLinearGradient(0,-h,0,0);gr.addColorStop(0,k[2]);gr.addColorStop(.55,k[1]);gr.addColorStop(1,k[0]);g.fillStyle=gr;g.fillRect(-w/2,-h,w,h)}
    g.restore();
    g.save();g.globalCompositeOperation='destination-out';const gd=g.createLinearGradient(0,fl,0,fl+h);gd.addColorStop(0,'rgba(0,0,0,.24)');gd.addColorStop(.45,'rgba(0,0,0,.58)');gd.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=gd;g.fillRect(cx-w/2,fl,w,h);g.restore();
    g.save();g.globalCompositeOperation='lighter';g.translate(cx,fl);g.scale(1,.14);const gr2=g.createRadialGradient(0,0,0,0,0,w*.5);gr2.addColorStop(0,'rgba(255,255,255,.24)');gr2.addColorStop(.55,'rgba(255,255,255,.06)');gr2.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr2;g.fillRect(-w*.55,-w*.55,w*1.1,w*1.1);g.restore();
    g.globalAlpha=1;g.globalCompositeOperation='source-over';return}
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
function bgFx(m){const b=$('#bgm');b.style.opacity=m.bo??1;b.style.setProperty('--dm',m.dm??.8);const e=b.querySelector('img,video');if(e){e.style.transform='translate('+(m.bx||0)+'%,'+(m.by||0)+'%) scale('+(m.bz||1)+')';e.style.filter=m.bl?'blur('+m.bl+'px)':''}const t=cur?by[cur]:null;if(t)applyTitleGrad(cols(t),m)}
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
const GR={Looks:'lkCats lkg lka',Géneros:'gnCats gnGrid gna',Disco:'aut cn ch cs k0 cg cm cp csh cr cpx cimg cadjb ccen pl fr cf',Efectos:'cz z2 pc pcc pa ce tx bsens bpmShow',Fondo:'cb bimg bz bo dm bl badjb bf',Texto:'tf ta xt xs wv',Audio:'cx cfi cq la lbtn',Más:'timg tn tsel imm cac card tgc tgn'};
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
  if(!ord.length){g.innerHTML="<div class='empty'>Lista vacía. Añade canciones con "+ic('plus','inl')+" o con Seleccionar.</div>";return}
  ord.forEach(t=>{const r=el('div','row drow'),h=el('span','hd2',ic('grip-vertical')),a=art(t),n=el('span');r.dataset.id=t.id;r.tabIndex=0;r.setAttribute('role','button');r.setAttribute('aria-label',nm(t));h.setAttribute('aria-hidden','true');a.style.cssText='width:44px;flex:none;border-radius:10px;font-size:20px';n.textContent=nm(t);n.style.cssText='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    const x=el('button','btn ico',ic('x'));x.setAttribute('aria-label','Quitar de la lista');x.onclick=e=>{e.stopPropagation();lists[open]=lists[open].filter(i=>i!==t.id);sv();drawGrid()};r.append(h,a,n,x);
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
const LOCK=ic('lock'),UNL=ic('lock-open');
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
/* v30: efectos y looks por género (cada uno es opcional y se aplica por canción) */
const CATS=[['all','Todos'],['latin','Latinos'],['urbano','Urbanos'],['rock','Rock'],['relax','Relax'],['base','Clásicos']];
function catChips(box,present,cur,onPick){if(!box)return;box.innerHTML='';CATS.forEach(([k,l])=>{if(k!=='all'&&!present.includes(k))return;const b=el('button','fx-cat'+(cur===k?' on':''));b.type='button';b.textContent=l;b.setAttribute('aria-pressed',cur===k?'true':'false');b.onclick=()=>onPick(k);box.appendChild(b)})}
const GENRES=[
{id:'salsa',name:'Salsa brava',cat:'latin',desc:'Metales y percusión brillantes',fx:{eq:[1,1,1,3,2],drv:4,rev:.08},look:{k:['#ff7a18','#e0245e','#ffd23f'],s:'rings',z:'bars',z2:'embers',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'wide',ta:'pulse',tx:'leak',r:2}},
{id:'salsarom',name:'Salsa romántica',cat:'latin',desc:'Cálida, con reverb media',fx:{eq:[1,2,0,1,1],rev:.28,drv:2},look:{k:['#7a1e3c','#c2476b','#f2b880'],s:'glass',z:'wave',z2:'stars',be:'zoom',mo:'float',b:'grad',cf:'sepia',tf:'eleg',ta:'glow',tx:'bokeh',pl:'vinyl'}},
{id:'cumbiason',name:'Cumbia sonidera',cat:'latin',desc:'Eco de sonidero y graves',fx:{eq:[5,2,0,1,1],echo:.42,ed:.44,ef:.52,rev:.16,drv:4},look:{k:['#22c55e','#ef4444','#facc15'],s:'candy',z:'vapor',z2:'floor',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'neon',ta:'pulse',tx:'leak',r:2}},
{id:'cumbiaclas',name:'Cumbia clásica',cat:'latin',desc:'Güiro y acordeón brillantes',fx:{eq:[2,1,0,2,3],rev:.06,drv:3},look:{k:['#facc15','#ef4444','#14b8a6'],s:'rings',z:'bars',z2:'confetti',be:'tilt',mo:'sway',b:'grad',cf:'glow',tf:'graf',ta:'pulse',tx:'grain'}},
{id:'cumbiapsi',name:'Cumbia psicodélica',cat:'latin',desc:'Eco y reverb amplios',fx:{eq:[2,1,0,1,2],echo:.32,ed:.46,ef:.6,rev:.38,pan:.2,drv:5},look:{k:['#8b5cf6','#06d6a0','#f72585'],s:'plasma',z:'orbit',z2:'bubbles',be:'tilt',mo:'float',b:'grad',cf:'vhs',tf:'cursiva',ta:'wave',tx:'grain',pl:'cd'}},
{id:'merengue',name:'Merengue',cat:'latin',desc:'Brillante, seco y con pegada',fx:{eq:[2,0,1,3,3],drv:8,rev:.05},look:{k:['#e63946','#2563eb','#f8fafc'],s:'holo',z:'bars',z2:'confetti',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'graf',ta:'pulse',tx:'leak',pl:'spk',r:2}},
{id:'bachata',name:'Bachata',cat:'latin',desc:'Cálida, requinto y eco corto',fx:{eq:[2,2,0,2,1],echo:.16,ed:.13,ef:.18,rev:.24,drv:4},look:{k:['#ff9a8b','#c2476b','#ffd36b'],s:'aurora',z:'wave',z2:'petals',be:'zoom',mo:'float',b:'grad',cf:'sepia',tf:'cursiva',ta:'glow',tx:'bokeh',pl:'vinyl'}},
{id:'reggaeton',name:'Reggaetón',cat:'latin',desc:'Graves y pegada, agudos vivos',fx:{eq:[6,3,0,1,2],drv:10,rev:.08},look:{k:['#ff2bd6','#7a2bff','#00d4ff'],s:'plasma',z:'bars',z2:'rain',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'graf',ta:'pulse',tx:'leak',r:2}},
{id:'vallenato',name:'Vallenato',cat:'latin',desc:'Acordeón al frente, cálido',fx:{eq:[1,1,1,3,2],drv:5,rev:.12,hp:55},look:{k:['#facc15','#22c55e','#3b82f6'],s:'rings',z:'sparks',z2:'fire',be:'tilt',mo:'sway',b:'grad',cf:'glow',tf:'cursiva',ta:'wave',tx:'leak'}},
{id:'ranchera',name:'Ranchera',cat:'latin',desc:'Eco de plaza y voz al frente',fx:{eq:[2,1,1,2,0],echo:.14,ed:.16,ef:.22,rev:.28,drv:4},look:{k:['#b91c1c','#f59e0b','#1c1917'],s:'rings',z:'wave',z2:'embers',be:'tilt',mo:'sway',b:'grad',cf:'sepia',tf:'eleg',ta:'glow',tx:'vig',pl:'vinyl'}},
{id:'banda',name:'Banda',cat:'latin',desc:'Tuba y metales, graves y brillo',fx:{eq:[5,2,0,2,3],drv:8,echo:.08,ed:.16,ef:.18,rev:.14,hp:45},look:{k:['#eab308','#dc2626','#f8fafc'],s:'metal',z:'bars',z2:'fire',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'wide',ta:'pulse',tx:'leak',pl:'spk'}},
{id:'bolero',name:'Bolero',cat:'latin',desc:'Cálido, reverb amplia y eco',fx:{eq:[1,2,0,0,-1],rev:.4,echo:.08,ed:.28,ef:.3,drv:2,hp:50},look:{k:['#1e1b4b','#6d28d9','#f0c75e'],s:'glass',z:'wave',z2:'stars',be:'zoom',mo:'float',b:'grad',cf:'sepia',tf:'eleg',ta:'glow',tx:'bokeh',pl:'vinyl'}},
{id:'tango',name:'Tango',cat:'latin',desc:'Bandoneón y reverb de sala',fx:{eq:[1,1,2,2,0],rev:.24,echo:.08,ed:.2,ef:.2,drv:6,hp:55},look:{k:['#b91c1c','#171717','#d4d4d8'],s:'metal',z:'wave',z2:'smoke',be:'tilt',mo:'sway',b:'grad',cf:'bw',tf:'eleg',ta:'glow',tx:'vig',pl:'vinyl'}},
{id:'flamenco',name:'Flamenco',cat:'latin',desc:'Guitarra y palmas brillantes',fx:{eq:[0,1,1,3,2],drv:9,rev:.2,echo:.1,ed:.15,ef:.2,hp:70},look:{k:['#dc2626','#f97316','#171717'],s:'rings',z:'sparks',z2:'embers',be:'zoom',mo:'sway',b:'grad',cf:'glow',tf:'eleg',ta:'pulse',tx:'vig',pl:'vinyl'}},
{id:'reggae',name:'Reggae',cat:'latin',desc:'Graves cálidos y eco ligero',fx:{eq:[5,2,0,-1,-2],rev:.2,echo:.18,ed:.3,ef:.35,lp:9000,drv:4},look:{k:['#16a34a','#facc15','#dc2626'],s:'candy',z:'vapor',z2:'smoke',be:'tilt',mo:'sway',b:'grad',cf:'glow',tf:'wide',ta:'wave',tx:'grain'}},
{id:'dancehall',name:'Dancehall',cat:'latin',desc:'Graves potentes, brillo y eco',fx:{eq:[6,3,0,2,2],drv:11,echo:.1,ed:.16,ef:.22,rev:.1},look:{k:['#facc15','#22c55e','#06b6d4'],s:'holo',z:'bars',z2:'floor',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'neon',ta:'pulse',tx:'leak',pl:'spk',r:2}},
{id:'trap',name:'Trap latino',cat:'urbano',desc:'Subgraves y saturación suave',fx:{eq:[8,4,0,1,0],drv:18,rev:.18,hp:35},look:{k:['#0b0e16','#7c3aed','#22d3ee'],s:'galaxy',z:'wave',z2:'smoke',be:'tilt',mo:'float',b:'black',cf:'glow',tf:'neon',ta:'glow',tx:'grain',pl:'vinyl'}},
{id:'hiphop',name:'Hip-hop',cat:'urbano',desc:'Graves cálidos, boom bap',fx:{eq:[5,2,0,1,1],drv:10,rev:.14,echo:.07,ed:.14,ef:.15},look:{k:['#7c3aed','#facc15','#171717'],s:'solid',z:'bars',z2:'smoke',be:'tilt',mo:'sway',b:'grad',cf:'bw',tf:'graf',ta:'pulse',tx:'grain',pl:'cassette'}},
{id:'rock',name:'Rock',cat:'rock',desc:'Saturación media y presencia',fx:{eq:[3,1,0,2,2],drv:22,rev:.16},look:{k:['#dc2626','#171717','#f8fafc'],s:'metal',z:'rays',z2:'lightning',be:'shake',mo:'spin',b:'grad',cf:'bw',tf:'graf',ta:'pulse',tx:'grain',pl:'vinyl',r:2}},
{id:'metal',name:'Metal',cat:'rock',desc:'Saturación fuerte y graves',fx:{eq:[4,2,-2,4,3],drv:60,rev:.2,hp:45},look:{k:['#171717','#b91c1c','#a1a1aa'],s:'metal',z:'rays',z2:'lightning',be:'shake',mo:'spin',b:'black',cf:'glow',tf:'graf',ta:'glitch',tx:'grain',pl:'spk',r:2}},
{id:'pop',name:'Pop',cat:'urbano',desc:'Brillante y con aire',fx:{eq:[2,1,0,2,3],rev:.14,drv:4,echo:.06,ed:.16,ef:.15},look:{k:['#ff5fa2','#22d3ee','#fde047'],s:'holo',z:'bars',z2:'sparkles',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'neon',ta:'wave',tx:'leak',pl:'cd'}},
{id:'dance',name:'Dance',cat:'urbano',desc:'Bailable, graves y brillo',fx:{eq:[4,2,0,2,3],drv:8,rev:.14,echo:.14,ed:.2,ef:.25},look:{k:['#f97316','#facc15','#06b6d4'],s:'aurora',z:'bars',z2:'floor',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'wide',ta:'pulse',tx:'leak',pl:'spk',r:2}},
{id:'techno',name:'Techno',cat:'urbano',desc:'Subgraves, filtro y pegada',fx:{eq:[4,1,0,3,2],drv:14,rev:.12,echo:.12,ed:.22,ef:.35,hp:40},look:{k:['#22d3ee','#ff2bd6','#0b0e16'],s:'grid',z:'bars',z2:'floor',be:'zoom',mo:'spin',b:'grad',cf:'glow',tf:'neon',ta:'pulse',tx:'grain',pl:'cd',r:2}},
{id:'jazz',name:'Jazz',cat:'relax',desc:'Cálido, con reverb de club',fx:{eq:[2,1,1,1,1],rev:.26,drv:3,echo:.05,ed:.14,ef:.12,hp:50},look:{k:['#b45309','#1e3a8a','#f5e6c8'],s:'vinyl',z:'wave',z2:'smoke',be:'tilt',mo:'float',b:'grad',cf:'sepia',tf:'eleg',ta:'glow',tx:'bokeh',pl:'vinyl'}},
{id:'blues',name:'Blues y soul',cat:'relax',desc:'Cálido con saturación media',fx:{eq:[3,2,0,1,1],drv:14,rev:.18,echo:.08,ed:.16,ef:.2},look:{k:['#92400e','#1e3a8a','#fef3c7'],s:'solid',z:'bars',z2:'smoke',be:'tilt',mo:'sway',b:'grad',cf:'sepia',tf:'eleg',ta:'pulse',tx:'vig',pl:'vinyl'}},
{id:'bossa',name:'Bossa nova',cat:'relax',desc:'Suave, cálido y con reverb',fx:{eq:[1,1,1,1,1],rev:.22,drv:2,echo:.05,ed:.18,ef:.15,hp:50},look:{k:['#84a98c','#06b6d4','#f5e6c8'],s:'glass',z:'wave',z2:'bubbles',be:'zoom',mo:'float',b:'grad',cf:'glow',tf:'cursiva',ta:'wave',tx:'bokeh',pl:'vinyl'}},
{id:'acustico',name:'Acústico',cat:'relax',desc:'Cálido, sin saturación',fx:{eq:[2,1,0,1,0],rev:.22,lp:15000},look:{k:['#e7d3b3','#8b5e3c','#6b8e23'],s:'vinyl',z:'wave',z2:'fire',be:'tilt',mo:'float',b:'grad',cf:'sepia',tf:'eleg',ta:'glow',tx:'vig',pl:'vinyl'}}
];
const FX={'':{},slow:{r:.85,rev:.55},ssl:{r:.72,rev:.7,lp:6000,eq:[4,2,0,-2,-3]},vapor:{r:.8,rev:.6,lp:9000},fast:{r:1.25},nc:{r:1.35,eq:[0,0,0,2,3]},rev:{rev:.55},bass:{eq:[12,6,0,0,0]},phonk:{drv:35,eq:[9,4,0,2,0],rev:.2},echo:{echo:.45},d8:{pan:1,rev:.15},radio:{hp:420,lp:3400},muff:{lp:700,eq:[6,2,0,0,0]},sat:{drv:80},lofi:{r:.93,lp:4200,rev:.22,eq:[2,1,0,-2,-4]},concert:{rev:.42,eq:[3,1,0,1,2]},underwater:{r:.96,lp:950,rev:.12,eq:[7,3,0,-4,-7]},chiptune:{hp:260,lp:5200,drv:18,eq:[0,0,2,3,1]},megaphone:{hp:620,lp:2900,drv:16,eq:[0,3,5,2,0]}};
const dcurve=a=>{const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(1+a)*x/(1+a*Math.abs(x))}return c};
const FXMETA=[['','Normal','Sin cambios en la canción.'],['slow','Slowed + reverb','Lento y con eco'],['ssl','Súper slowed','Muy lento y profundo'],['vapor','Vaporwave','Lento con filtro retro'],['fast','Sped up','Un poco más rápido'],['nc','Nightcore','Rápido y más agudo'],['rev','Solo reverb','Eco suave'],['bass','Bass boost','Más graves'],['phonk','Phonk','Graves + saturación'],['echo','Eco','Repetición'],['d8','8D','Gira entre oídos'],['radio','Radio','Como por teléfono'],['muff','Otra habitación','Apagado y lejano'],['sat','Saturación','Distorsión'],['lofi','Lo-fi','Suave, cálido y con eco'],['concert','Concierto','Reverb amplio y vivo'],['underwater','Submarino','Graves apagados y lejanos'],['chiptune','Chiptune 8 bits','Sonido retro de videojuego'],['megaphone','Megáfono','Voz brillante y nasal']];
GENRES.forEach(g=>{FX[g.id]=g.fx;FXMETA.push([g.id,g.name,g.desc,g.cat])});
const FXMAP=Object.fromEntries(FXMETA.map(x=>[x[0],x]));
(()=>{const cx=$('#cx');if(cx)cx.innerHTML=FXMETA.map(([k,l])=>'<option value="'+k+'">'+esc(l)+'</option>').join('')})();
function syncFxUI(){const t=by[cur],m=t?(meta[t.id]||{}):{},val=m.fx||'',fm=FXMAP[val]||FXMAP[''];const cx=$('#cx'),qfx=$('#qfx');if(cx&&cx.value!==val)cx.value=val;if(qfx&&qfx.value!==val)qfx.value=val;
  document.querySelectorAll('#fxGrid .fx-card').forEach(b=>{const on=b.dataset.fx===val;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')});
  const now=$('#fxNow');if(now)now.textContent=fm[1];const hint=$('#fxHint');if(hint)hint.textContent=fm[2];const cfi=$('#cfi');if(cfi&&document.activeElement!==cfi)cfi.value=m.fi||100;const out=$('#cfiOut');if(out)out.textContent=(+((cfi&&cfi.value)||m.fi||100))+'%';const lbl=$('#qfxLbl');if(lbl)lbl.textContent=fm[1]}
let fxCat='all';
function applyFxFilter(){document.querySelectorAll('#fxGrid .fx-card').forEach(b=>{b.hidden=fxCat!=='all'&&b.dataset.cat!==fxCat})}
function renderFxCats(){catChips($('#fxCats'),[...new Set(FXMETA.map(x=>x[3]||'base'))],fxCat,k=>{fxCat=k;renderFxCats();applyFxFilter()})}
(()=>{const g=$('#fxGrid');if(!g)return;FXMETA.forEach(([k,label,sub,cat])=>{const b=el('button','fx-card');b.type='button';b.dataset.fx=k;b.dataset.cat=cat||'base';b.title=label+' · '+sub;b.setAttribute('role','radio');b.setAttribute('aria-checked','false');const tx=el('span','fx-tx'),bb=el('b'),sp=el('span');bb.textContent=label;sp.textContent=sub;tx.append(bb,sp);b.appendChild(tx);b.onclick=()=>{const s=$('#cx');s.value=k;s.dispatchEvent(new Event('change'))};g.appendChild(b)});renderFxCats();})();
$('#qfx').innerHTML=$('#cx').innerHTML;$('#qfx').onchange=e=>{setM('fx',e.target.value);$('#cx').value=e.target.value;syncFxUI()};
$('#cfi').oninput=e=>{const v=+e.target.value;const out=$('#cfiOut');if(out)out.textContent=v+'%';setM('fi',v===100?'':v)};
const CSMETA=[['vinyl','Vinilo','Clásico con surcos'],['rings','Anillos','Círculos de colores'],['solid','Sólido','Un color plano'],['glass','Cristal','Translúcido con nota musical'],['aurora','Aurora','Ondas de color'],['custom','Mis colores','Tu mezcla y degradado'],['neon','Neón','Aros luminosos'],['crystal','Cristal facetado','Brillo geométrico'],['galaxy','Galaxia','Espacio profundo'],['holo','Holográfico','Arcoíris metálico'],['plasma','Plasma','Energía rosa y azul'],['grid','Rejilla retro','Synthwave'],['metal','Metal cepillado','Acero con brillo'],['candy','Caramelo','Rayas dulces']];
const ZMETA=[['wave','Ondas (anillo)','Línea que rodea el disco','Ligero'],['bars','Barras','Barras que suben alrededor','Ligero'],['mirror','Barras espejo','Barras simétricas a los lados del disco','Ligero'],['led','Anillo LED','Aro de luces que sigue el ritmo','Ligero'],['vapor','Vapor','Humo de colores','Medio'],['sparks','Chispas','Chispas que salen del disco','Medio'],['snow','Nieve','Copos que caen','Ligero'],['ripple','Ondas expansivas','Aros que crecen con el bajo','Medio'],['rays','Rayos de luz','Rayos que salen disparados','Ligero'],['orbit','Órbita','Partículas girando','Medio'],['off','Ninguno','Sin efecto de sonido','Ligero']];
const Z2META=[['','Ninguno','Fondo limpio','Ligero'],['floor','Barras abajo','Ecualizador en el suelo','Ligero'],['spot','Haces de escenario','Haces de luz que barren desde arriba','Ligero'],['ledframe','Tira LED perimetral','Luces en los bordes de la pantalla','Ligero'],['mirrorfloor','Reflejo en el piso','La portada se refleja en un piso brillante','Medio'],['smoke','Humo en las esquinas','Nubes suaves de color','Medio'],['stars','Estrellas','Puntos que titilan','Ligero'],['embers','Brasas que suben','Chispas cálidas','Medio'],['rain','Lluvia neón','Líneas de colores cayendo','Medio'],['fire','Luciérnagas','Puntos de luz que flotan','Ligero'],['aurora','Aurora boreal','Ondas de luz ondulantes','Pesado'],['matrix','Código (matrix)','Lluvia de letras verdes','Pesado'],['bubbles','Burbujas','Burbujas que suben','Ligero'],['petals','Pétalos','Pétalos rosas cayendo','Ligero'],['confetti','Confeti','Papelitos de colores','Pesado'],['lightning','Relámpagos','Rayos con el bajo','Medio'],['scan','Pantalla antigua (CRT)','Líneas de televisión vieja','Ligero'],['synth','Rejilla synthwave','Horizonte retro','Medio'],['snowfall','Nevada','Copos blancos suaves','Ligero'],['sparkles','Destellos','Estrellas de cuatro puntas','Ligero']];
const BEMETA=[['','Ninguno','Sin reacción al ritmo','Ligero'],['shake','Sacudida','Tiembla con cada golpe','Ligero'],['flash','Destello','Un flash blanco','Medio'],['glitch','Glitch de color','Aberración cromática','Medio'],['zoom','Zoom al ritmo','El disco late','Ligero'],['pulse','Pulso de luz','El brillo respira con el bajo','Ligero'],['shock','Onda expansiva','Un aro que crece con cada golpe','Ligero'],['tilt','Inclinación','Se balancea al ritmo','Ligero'],['strobe','Estroboscopio','Parpadeo rápido','Parpadea'],['invert','Inversión de color','Colores negativos','Parpadea']];
const PLMETA=[['','Disco','Disco giratorio clásico'],['vinyl','Vinilo con brazo','Tocadiscos con aguja'],['cassette','Cassette','Cinta con carretes'],['cd','CD brillante','Compact disc'],['spk','Parlantes','Altavoces que laten']];
function buildPickGrid(id,arr,onPick){const g=$('#'+id);if(!g)return;g.innerHTML='';arr.forEach(([k,label,desc,perf])=>{const b=el('button','fx-card fx-vis');b.type='button';b.dataset.val=k;b.setAttribute('role','radio');b.setAttribute('aria-checked','false');const tx=el('span','fx-tx'),bb=el('b'),sp=el('span');bb.textContent=label;sp.textContent=desc;tx.append(bb,sp);b.appendChild(tx);if(perf){const cls=perf==='Pesado'?'hi':perf==='Medio'?'mid':perf==='Parpadea'?'warn':'lo';const em=el('em','fx-perf p-'+cls);em.textContent=perf;b.appendChild(em)}b.onclick=()=>onPick(k);g.appendChild(b)})}
function updateRelevantControls(m){const pl=m.pl||'',hideDisc=pl==='cassette'||pl==='spk';['rowStyle','rowMove','rowSpeed','rowReact'].forEach(id=>{const e=$('#'+id);if(e)e.hidden=hideDisc});const sh=$('#rowShape');if(sh)sh.hidden=hideDisc||!!m.fr}
function syncVisualUI(){const t=by[cur],m=t?(meta[t.id]||{}):{};const maps=[['cs','s','csGrid','csNow',CSMETA,'vinyl'],['cz','z','zGrid','zNow',ZMETA,'wave'],['z2','z2','z2Grid','z2Now',Z2META,''],['ce','be','beGrid','beNow',BEMETA,''],['pl','pl','plGrid','plNow',PLMETA,'']];
  for(const[sid,mk,gid,nid,arr,def]of maps){const val=m[mk]||def;const sel=$('#'+sid);if(sel&&sel.value!==val)sel.value=val;const fm=arr.find(x=>x[0]===val)||arr[0];const now=$('#'+nid);if(now)now.textContent=fm[1];document.querySelectorAll('#'+gid+' .fx-card').forEach(b=>{const on=b.dataset.val===val;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false')})}
  const bs=$('#bsens');if(bs&&document.activeElement!==bs)bs.value=m.bs||100;const bso=$('#bsensOut');if(bso)bso.textContent=((m.bs||100))+'%';updateRelevantControls(m)}
buildPickGrid('csGrid',CSMETA,k=>{const s=$('#cs');s.value=k;s.dispatchEvent(new Event('change'))});
buildPickGrid('zGrid',ZMETA,k=>{const s=$('#cz');s.value=k;s.dispatchEvent(new Event('change'))});
buildPickGrid('z2Grid',Z2META,k=>{const s=$('#z2');s.value=k;s.dispatchEvent(new Event('change'))});
buildPickGrid('beGrid',BEMETA,k=>{const s=$('#ce');s.value=k;s.dispatchEvent(new Event('change'))});
buildPickGrid('plGrid',PLMETA,k=>{const s=$('#pl');s.value=k;s.dispatchEvent(new Event('change'))});
$('#bsens').oninput=e=>{const v=+e.target.value,t=by[cur];if(t){const m=mm(t);if(v===100)delete m.bs;else m.bs=v;sv()}const o=$('#bsensOut');if(o)o.textContent=v+'%'};
function renderRateStars(){const box=$('#rateStars');if(!box)return;box.innerHTML='';const r=cur?((meta[cur]||{}).rate||0):0;for(let i=1;i<=5;i++){const b=el('button','star'+(i<=r?' on':''));b.type='button';b.innerHTML=ic('star');b.setAttribute('role','radio');b.setAttribute('aria-checked',i<=r?'true':'false');b.setAttribute('aria-label',i+' estrella'+(i>1?'s':''));b.onclick=()=>{if(!cur)return;const m=mm(by[cur]),v=(m.rate||0)===i?0:i;if(v)m.rate=v;else delete m.rate;sv();renderRateStars()};box.appendChild(b)}}
function renderFxTpl(){const sel=$('#fxsel');if(!sel)return;const ks=Object.keys(fxTpl);sel.innerHTML=ks.length?ks.map(n=>'<option>'+esc(n)+'</option>').join(''):'<option value="">(sin presets)</option>'}
function setFxBypass(v,skip){fxBypass=!!v;const b=$('#fxAB');if(b){b.classList.toggle('on',fxBypass);b.setAttribute('aria-pressed',fxBypass?'true':'false');b.textContent=fxBypass?'A/B: escuchando original':'A/B: escuchar sin efecto'}if(!skip)applyFx()}
function openSearch(kind,id){const t=by[id||cur];if(!t)return toast('Primero elige una canción');const m=meta[t.id]||{},title=nm(t),artist=m.ar||(splitName(t)?splitName(t)[1].trim():''),album=m.al||'',q=kind==='img'?[artist,album||title,'portada'].filter(Boolean).join(' '):[artist,title].filter(Boolean).join(' ');const url=kind==='img'?'https://www.google.com/search?tbm=isch&q='+encodeURIComponent(q):'https://www.youtube.com/results?search_query='+encodeURIComponent(q);window.open(url,'_blank','noopener,noreferrer')}
$('#gimg').onclick=()=>openSearch('img');$('#gyt').onclick=()=>openSearch('youtube');
$('#fxsv').onclick=()=>{const n=$('#fxn').value.trim();if(!n||!cur)return toast('Escribe un nombre y elige una canción');const m=meta[cur]||{};fxTpl[n]={fx:m.fx||'',fi:m.fi||100,q:m.q||''};sv();$('#fxn').value='';renderFxTpl();$('#fxsel').value=n;toast('Preset guardado')};
$('#fxap').onclick=()=>{const n=$('#fxsel').value;if(!cur||!fxTpl[n])return toast('Elige un preset');const m=mm(by[cur]),p=fxTpl[n];if(p.fx)m.fx=p.fx;else delete m.fx;if(p.fi&&p.fi!==100)m.fi=p.fi;else delete m.fi;if(p.q)m.q=p.q;else delete m.q;setFxBypass(false,true);sv();$('#cx').value=m.fx||'';$('#cfi').value=m.fi||100;$('#cq').value=m.q||'';syncFxUI();applyFx();toast('Preset aplicado')};
$('#fxdl').onclick=()=>{const n=$('#fxsel').value;if(!n||!fxTpl[n])return;delete fxTpl[n];sv();renderFxTpl();toast('Preset borrado')};
$('#fxAB').onclick=()=>setFxBypass(!fxBypass);renderFxTpl();
