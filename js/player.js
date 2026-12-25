/* Reproducción */
async function play(id,list,openFull){const t=by[id];if(!t)return;cancelXF();xfToken++;if(list)ids=list;from=view==='favs'?'Favoritas':view==='lists'&&open?open:(view==='albums'||view==='artists')&&grp?grp:'Canciones';loopA=loopB=null;$('#la').textContent='Inicio';$('#lb').textContent='Fin';const tk=++playToken;const b=await loadTrackBlob(t);if(tk!==playToken)return;if(!b){toast('No se pudo cargar esta canción.');return}plays[id]=(plays[id]||0)+1;rec[id]=Date.now();sv();cur=id;if(fxBypass)setFxBypass(false,true);prevSpec.fill(0);fluxSlow=fluxPeak=0;lastFrameT=0;bassPeak=midPeak=0;bpmEst=lastBeatIv=0;lastBeat=0;{const bp=$('#bpmShow');if(bp)bp.textContent='— BPM'}lastSc=lastB='';try{localStorage.setItem('mm-last',id)}catch(e){}A.src=t.url;skin(true);if($('#qs').classList.contains('open'))drawQ();A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca el botón de reproducir para intentar de nuevo.')});if(openFull)$('#full').classList.add('open');
  document.querySelectorAll('.card').forEach(c=>c.classList.toggle('cur',c.dataset.id===id))}
function nx(auto){const n=nextQueueId(auto);if(!n){if(auto)A.pause();return}play(n)}
function pv(){if(xf.active)cancelXF();if(A.currentTime>3)A.currentTime=0;else{const k=ids.indexOf(cur);play(ids[k<=0?ids.length-1:k-1])}}
function tg(){if(xf.active)cancelXF();if(!cur){const l=shown();if(l.length)play(l[0].id,l.map(x=>x.id));return}if(!A.src&&by[cur]){const id=cur,t=by[cur];loadTrackBlob(t).then(b=>{if(b&&cur===id){A.src=t.url;A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca el botón de reproducir para intentar de nuevo.')})}});return}A.paused?A.play().catch(e=>{if(e&&e.name!=='AbortError')toast('No se pudo reproducir. Toca el botón de reproducir para intentar de nuevo.')}):A.pause()}

function skin(rebuild){const t=by[cur],r=document.documentElement,d=$('#disc');r.style.removeProperty('--ac');r.style.removeProperty('--ai');
  if(rebuild)$('#cv').innerHTML='';
  if(!t){r.style.setProperty('--hue',225);r.style.setProperty('--c1','#7aa2ff');d.classList.remove('hascv');$('#ft').textContent='Nada sonando';$('#fs').textContent='';document.title='Mi música';mini();return}
  prefetchCovs(t.id);const m=meta[t.id]||{};r.style.setProperty('--hue',hu(t));d.dataset.s=m.s||'vinyl';d.dataset.sh=m.sh||'circle';{const dd=RING[m.sh||'circle'];$('#rt').setAttribute('d',dd);$('#rp').setAttribute('d',dd)}const k=cols(t);r.style.setProperty('--c1',k[0]);r.style.setProperty('--c2',k[1]);r.style.setProperty('--c3',k[2]);d.dataset.mo=m.mo||'spin';d.style.animationDuration=(m.sp||8)+'s';d.style.background=m.s==='custom'?grad(m,k):'';bgSkin(t,m,k);bgFx(m);coverFx(m);{const L=parseLyAny(m.ly||'');ly=L.timed;lyPlain=L.plain}li=-2;$('#lyr').textContent='';syncLyOffset();applyFx();skinX(t,m,k,rebuild);
  if(rebuild){const md=media(t,false);if(md)$('#cv').appendChild(md);d.classList.toggle('hascv',!!md);fill(t)}
  if(m.a){r.style.setProperty('--ac',k[0]);r.style.setProperty('--ai',contrastInk(k[0]))}
  $('#ft').textContent=nm(t);titleFx(t);$('#fs').textContent=((meta[t.id]||{}).ar?meta[t.id].ar+' · ':'')+(ids.indexOf(cur)+1)+' / '+ids.length;$('#from').textContent=from;document.title=nm(t)+' · Mi música';
  favUI();mini();vsync();clearTimeout(msT);msT=setTimeout(()=>setMS(t),350);}
function mini(){const t=by[cur],m=$('#mini');m.hidden=!t;if(!t)return;$('#mart').replaceChildren(art(t));$('#mn').textContent=nm(t);favUI()}
function favUI(){const f=favs.has(cur);for(const id of['fav','mfv']){const e=$('#'+id);if(e)e.classList.toggle('on',f)}}
function vsync(force){
  const full=$('#full'),go=!A.paused&&!document.hidden&&full.classList.contains('open')&&perfM!=='simple'&&!!cur,st=$('#stage'),hideCv=!!st&&(st.dataset.pl==='cassette'||st.dataset.pl==='spk');
  const vids=[...document.querySelectorAll('#cv video,#bgm video')],rate=Math.max(.25,Math.min(4,+(A.playbackRate||1))),ad=A.duration;let any=false;
  vids.forEach(v=>{const hid=hideCv&&!!v.closest('#cv');
    if(go&&!hid){any=true;v.muted=true;try{if(v.playbackRate!==rate)v.playbackRate=rate;if(v.defaultPlaybackRate!==rate)v.defaultPlaybackRate=rate}catch(e){}
      if(v.paused)v.play().catch(()=>{});
      if(v.readyState>=1&&isFinite(v.duration)&&v.duration>0&&isFinite(ad)&&ad>0&&Math.abs(v.duration-ad)<=Math.max(1.5,ad*.1)){const tt=Math.min(Math.max(0,A.currentTime),Math.max(0,v.duration-.05)),off=Math.abs(v.currentTime-tt);if(force?off>.03:off>.32){try{v.currentTime=tt}catch(e){}}}}
    else if(!v.paused)v.pause()});
  if(vidOn!==any)vidOn=any;full.classList.toggle('hasvid',any)}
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
function commitXF(){if(!xf.active)return;clearTimeout(xf.timer);const old=xf.old,nw=xf.new,nid=xf.nextId;xf.active=false;xf.nextId=null;xf.old=xf.new=null;setDeckGain(old,0,0);setDeckGain(nw,1,0);A=nw;B=old;try{old.pause();old.removeAttribute('src');old.load()}catch(e){}cur=nid;delete pos[cur];plays[nid]=(plays[nid]||0)+1;rec[nid]=Date.now();try{localStorage.setItem('mm-last',nid)}catch(e){}sv();prevSpec.fill(0);fluxSlow=fluxPeak=0;lastFrameT=0;bassPeak=midPeak=0;bpmEst=lastBeatIv=0;lastBeat=0;{const bp=$('#bpmShow');if(bp)bp.textContent='— BPM'}lastSc=lastB='';loopA=loopB=null;$('#la').textContent='Inicio';$('#lb').textContent='Fin';if($('#qs').classList.contains('open'))drawQ();document.querySelectorAll('.card').forEach(c=>c.classList.toggle('cur',c.dataset.id===nid));skin(true);applyFx();noteDur();$('#du').textContent=fmt(A.duration);$('#cu').textContent=fmt(A.currentTime);document.body.classList.toggle('playing',!A.paused);ui();if(!raf)raf=requestAnimationFrame(tick)}
function pauseAll(){cancelXF();A.pause()}
function bindAudio(el){
  el.onplay=()=>{if(el!==A)return;ensureCtx();if(ctx&&ctx.state==='suspended')ctx.resume();ui()};
  el.onpause=()=>{if(el!==A)return;savePos(true);ui()};
  el.onended=()=>{if(el!==A)return;if(xf.active){commitXF();return}delete pos[cur];if(stopEnd){stopEnd=false;sleepSel='0';if($('#sl'))$('#sl').value='0';return}nx(true)};
  el.addEventListener('error',()=>{if(el===A&&cur&&A.src)toast('No se pudo cargar esta canción. Prueba con otro archivo.');else if(xf.active&&el===xf.new)cancelXF()});
  el.onratechange=()=>{if(el===A)vsync()};
  el.addEventListener('seeked',()=>{if(el===A)vsync(true)});
  el.onloadedmetadata=()=>{if(el!==A)return;noteDur();$('#du').textContent=fmt(A.duration);const p=pos[cur];if(p&&A.duration>600&&p<A.duration-10)A.currentTime=p};
  el.ontimeupdate=()=>{if(el!==A)return;const now=performance.now();if(!A.paused&&cur){const dt=(now-lastListenAt)/1000;if(dt>0&&dt<2)listen[cur]=(listen[cur]||0)+dt;saveListen()}lastListenAt=now;savePos();tick2();$('#cu').textContent=fmt(A.currentTime);if(A.duration&&!seekHold){$('#seek').value=A.currentTime/A.duration*1000;$('#seek').style.setProperty('--p',(A.currentTime/A.duration*100).toFixed(1)+'%');$('#rp').style.strokeDashoffset=100-A.currentTime/A.duration*100}};
}
bindAudio(A);bindAudio(B);
const seekEnd=()=>{seekHold=false};$('#seek').addEventListener('pointerdown',()=>{seekHold=true});addEventListener('pointerup',seekEnd);addEventListener('pointercancel',seekEnd);
$('#seek').oninput=e=>{if(xf.active)cancelXF();e.target.style.setProperty('--p',(+e.target.value/10)+'%');if(A.duration){A.currentTime=e.target.value/1000*A.duration;$('#rp').style.strokeDashoffset=100-e.target.value/10;$('#cu').textContent=fmt(A.currentTime)}vsync(true)};
$('#vol').oninput=e=>{e.target.style.setProperty('--p',e.target.value+'%');volume=e.target.value/100;A.volume=B.volume=volume;try{localStorage.setItem('mm-vol',volume)}catch(x){}};
{const v=$('#vol');if(v)v.style.setProperty('--p',v.value+'%');const s=$('#seek');if(s)s.style.setProperty('--p','0%')}
$('#pp').onclick=$('#mpp').onclick=e=>{e.stopPropagation();tg()};$('#next').onclick=$('#mnx').onclick=e=>{e.stopPropagation();nx(false)};$('#prev').onclick=pv;
$('#shuf').onclick=e=>{shuf=!shuf;e.currentTarget.classList.toggle('on',shuf);sv()};
$('#rep').onclick=e=>{rep=(rep+1)%3;e.currentTarget.classList.toggle('on',rep>0);e.currentTarget.innerHTML=ic(rep===2?'repeat-1':'repeat');sv()};
$('#fav').onclick=e=>{if(cur)toggleFav(cur,e.currentTarget)};
$('#mini').onclick=()=>{$('#full').classList.add('open');if(!raf)raf=requestAnimationFrame(tick)};
$('#fclose').onclick=()=>{$('#full').classList.remove('open');$('#cust').classList.remove('open')};
$('#fmore').onclick=()=>$('#cust').classList.toggle('open');
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{view=b.dataset.v;open=null;grp=null;q='';sel=false;dupOnly=false;selS.clear();render()});
if('mediaSession' in navigator){try{const s=navigator.mediaSession;s.setActionHandler('play',tg);s.setActionHandler('pause',tg);s.setActionHandler('nexttrack',()=>nx(false));s.setActionHandler('previoustrack',pv)}catch(e){}}
