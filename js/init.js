/* Inicio */
(async()=>{
  try{const u=new URLSearchParams(location.search),vt=u.get('tab');if(['songs','albums','artists','videos','lists','favs','set','about'].includes(vt))view=vt}catch(e){}
  let legacyMeta=null;
  try{const p=JSON.parse(localStorage.getItem('mm-prefs')||'{}');if(p.theme)document.documentElement.dataset.theme=p.theme;favs=new Set(p.favs||[]);lists=p.lists||{};tpl=p.tpl||{};lic=p.lic||{};favT=p.favT||{};tags=p.tags||{};plays=p.plays||{};rec=p.rec||{};fade=p.fade||0;eqv=p.eq||eqv;sortM=p.sort||'add';shuf=!!p.shuffle;rep=p.repeat||0;radioMode=!!p.radio;smartCfg=Array.isArray(p.smart)?p.smart:[];fxTpl=p.fxt||{};
    if(p.spd){gspd=p.spd;A.defaultPlaybackRate=A.playbackRate=p.spd;B.defaultPlaybackRate=B.playbackRate=p.spd}$('#shuf').classList.toggle('on',shuf);$('#rep').classList.toggle('on',rep>0);$('#rep').innerHTML=ic(rep===2?'repeat-1':'repeat')}catch(e){}
  try{legacyMeta=localStorage.getItem('mm-meta')}catch(e){}
  try{pos=JSON.parse(localStorage.getItem('mm-pos')||'{}')}catch(e){}
  try{listen=JSON.parse(localStorage.getItem('mm-listen')||'{}')||{}}catch(e){}
  try{const v=parseFloat(localStorage.getItem('mm-vol'));if(!isNaN(v)){volume=Math.max(0,Math.min(1,v));A.volume=B.volume=volume;const ve=$('#vol');if(ve){ve.value=Math.round(volume*100);ve.style.setProperty('--p',ve.value+'%')}}}catch(e){}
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
    try{const bd=await kvGet('backupDir');if(bd&&bd.v&&bd.v.name)backupDir=bd.v}catch(e){}
  }
  render();
  ui();tc();fillTpl();applyUI();setTimeout(bkCheck,1500);setTimeout(scanDur,12000);setTimeout(checkQuota,3000);setTimeout(()=>autoBackupIfDue(false),5000);
  try{const l=localStorage.getItem('mm-last');if(l&&by[l]){try{const sq=JSON.parse(localStorage.getItem('mm-queue')||'[]').filter(x=>by[x]);ids=sq.includes(l)?sq:tracks.map(x=>x.id)}catch(e){ids=tracks.map(x=>x.id)}cur=l;skin(true)}}catch(e){}
  consumeShared();initLaunchQueue();
  appReady=true;readyResolve();
  if(pendingVideo.length)addVideos(pendingVideo.splice(0));
  if(pendingAudio.length)add(pendingAudio.splice(0));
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
