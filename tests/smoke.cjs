const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');
const os = require('os');
const BROWSER = process.env.BROWSER || 'chromium';
let chromium;
try { chromium = require('playwright')[BROWSER]; } catch (e) { chromium = require('playwright-core')[BROWSER]; }
if (!chromium) { console.error('Navegador no soportado o no instalado: ' + BROWSER); process.exit(1); }

const repo = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mi-musica-test-'));
const site = path.join(tmp, 'site');
const wavPath = path.join(tmp, 'test.wav');
const longWavPath = path.join(tmp, 'long.wav');
const mp4Path = path.join(tmp, 'clip.mp4');
const APP_FILES = ['index.html','styles.css','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','IDEAS.md','README.md'];

function copySite() {
  if (fs.existsSync(site)) fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(site, { recursive: true });
  for (const f of APP_FILES) {
    if (fs.existsSync(path.join(repo, f))) fs.copyFileSync(path.join(repo, f), path.join(site, f));
  }
  const jsSrc = path.join(repo, 'js'), jsDst = path.join(site, 'js');
  if (fs.existsSync(jsSrc)) {
    fs.mkdirSync(jsDst, { recursive: true });
    for (const f of fs.readdirSync(jsSrc)) fs.copyFileSync(path.join(jsSrc, f), path.join(jsDst, f));
  }
}
const CACHE_RE = /const CACHE='([^']+)'/;
function cacheName() { return fs.readFileSync(path.join(repo, 'sw.js'), 'utf8').match(CACHE_RE)[1]; }

function makeWavFile(file, seconds) {
  const sampleRate = 8000, n = sampleRate * seconds;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(i / 20) * 3000), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
function makeWavBuf(seconds) {
  const sampleRate = 8000, n = sampleRate * seconds, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(i / 20) * 3000), 44 + i * 2);
  return buf;
}
function makeWav() {
  makeWavFile(wavPath, 1); makeWavFile(longWavPath, 4);
  fs.writeFileSync(mp4Path, Buffer.from([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 2, 0, 105, 115, 111, 109, 109, 112, 52, 49, 0, 0, 0, 0]));
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.md': 'text/plain; charset=utf-8' };

function startServer() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p === '/') p = '/index.html';
      const file = path.join(site, p);
      if (!file.startsWith(site) || !fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

const pass = m => console.log('PASS  ' + m);
const waitReady = p => p.waitForFunction(() => typeof appReady !== 'undefined' && appReady === true, null, { timeout: 15000 });

(async () => {
  copySite(); makeWav();
  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}/`;
  const launchOpts = { headless: true };
  if (BROWSER === 'chromium') launchOpts.args = ['--autoplay-policy=no-user-gesture-required'];
  if (BROWSER === 'firefox') launchOpts.firefoxUserPrefs = { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 };
  if (process.env.CHROME_PATH && BROWSER === 'chromium') launchOpts.executablePath = process.env.CHROME_PATH;
  const browser = await chromium.launch(launchOpts);
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 860 } });
    await ctx.addInitScript(() => {
      const orig = URL.createObjectURL.bind(URL);
      URL.createObjectURL = function (o) { window.__cu = (window.__cu || 0) + 1; return orig(o); };
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.log('PAGEERROR:', e.message); });
    page.on('console', m => { if (m.type() === 'error' && !/InvalidStateError: Navigated away from page/.test(m.text())) errors.push('console: ' + m.text()); });

    await page.goto(base, { waitUntil: 'load' });
    await page.waitForSelector('.tab[data-v="set"]'); await waitReady(page);
    pass('La app carga sin errores de JS (' + errors.length + ')');

    // 1) IDs duplicados
    await page.click('.tab[data-v="set"]');
    await page.waitForSelector('#rtTags');
    const ids = await page.evaluate(() => ({
      rtTag: document.querySelector('#rt').tagName.toLowerCase(),
      rtInFull: !!document.querySelector('#full #rt'),
      rtInMain: !!document.querySelector('#main #rt'),
      dmTag: document.querySelector('#dm').tagName.toLowerCase(),
      dmInMain: !!document.querySelector('#main #dm'),
      xsTag: document.querySelector('#xs').tagName.toLowerCase(),
      xsInMain: !!document.querySelector('#main #xs'),
      rtTags: typeof document.querySelector('#rtTags').onclick,
      dupInfo: !!document.querySelector('#dupInfo'),
      xsSend: typeof document.querySelector('#xsSend').onclick,
      dupStatic: (() => { const h = document.documentElement.outerHTML; return false; })()
    }));
    assert.strictEqual(ids.rtTag, 'path'); assert(ids.rtInFull && !ids.rtInMain);
    assert.strictEqual(ids.dmTag, 'input'); assert(!ids.dmInMain);
    assert.strictEqual(ids.xsTag, 'select'); assert(!ids.xsInMain);
    assert.strictEqual(ids.rtTags, 'function'); assert(ids.dupInfo); assert.strictEqual(ids.xsSend, 'function');
    pass('IDs únicos: anillo (#rt), oscurecer (#dm) y pegatina (#xs) siguen siendo los del reproductor con Ajustes abierto');

    // 2) Añadir canción, personalizar y guardar en IndexedDB
    await page.setInputFiles('#file', wavPath);
    await page.waitForSelector('.card');
    const id = await page.evaluate(() => tracks[0].id);
    assert(id);
    await page.evaluate(() => { const orig = window.drawGrid; window.__dg = 0; window.drawGrid = function () { window.__dg++; return orig.apply(this, arguments); }; });
    const dgAfterEdit = await page.evaluate(() => { const e = document.querySelector('#cn'); e.value = 'Mi canción'; e.dispatchEvent(new Event('input', { bubbles: true })); return window.__dg; });
    await page.waitForTimeout(900);
    const editPerf = await page.evaluate(() => ({ dg: window.__dg, card: document.querySelector('.card .cn') && document.querySelector('.card .cn').textContent }));
    assert.strictEqual(dgAfterEdit, 0);
    assert(editPerf.card.includes('Mi canción'));
    pass('Editar el nombre actualiza solo su tarjeta sin redibujar toda la biblioteca');
    const stored = await page.evaluate(async () => {
      const db = await new Promise((res, rej) => { const r = indexedDB.open('mi-musica'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const stores = [...db.objectStoreNames], version = db.version;
      const rec = await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('meta'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
      db.close();
      return { stores, version, meta: rec && rec.v, lsMeta: localStorage.getItem('mm-meta') };
    });
    assert(stored.meta && stored.meta[id]); assert.strictEqual(stored.version, 5);
    assert(stored.stores.includes('kv') && stored.stores.includes('t') && stored.stores.includes('c') && stored.stores.includes('i') && stored.stores.includes('ci') && stored.stores.includes('v'));
    assert.strictEqual(stored.lsMeta, null);
    assert.strictEqual(stored.meta[id].n, 'Mi canción');
    pass('Personalización guardada en IndexedDB (kv) y ya no en localStorage');

    // 3) Anillo sigue respondiendo con Ajustes abierto + slider #dm se actualiza
    await page.click('.tab[data-v="set"]');
    await page.waitForSelector('#dupInfo');
    const ring = await page.evaluate(() => {
      const t = tracks[0]; meta[t.id].sh = 'hexagon'; meta[t.id].dm = .5; skin(false); fill(t); sv(); saveMetaNow();
      return { rt: document.querySelector('#rt').getAttribute('d'), rp: document.querySelector('#rp').getAttribute('d'), dmVal: document.querySelector('#dm').value, dupText: document.querySelector('#dupInfo').textContent, lsMeta: localStorage.getItem('mm-meta') };
    });
    assert(ring.rt.startsWith('M50 6L73 6L98 50'));
    assert.strictEqual(ring.rt, ring.rp);
    assert.strictEqual(ring.dmVal, '50');
    assert(ring.dupText.length > 0);
    assert.strictEqual(ring.lsMeta, null);
    pass('Con Ajustes abierto, el anillo adopta la forma hexagonal y el control Oscurecer muestra su valor');
    await page.waitForTimeout(500);

    // 4) Recargar: persiste desde IndexedDB
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.card .cn');
    await page.waitForFunction(() => document.querySelector('.card .cn') && document.querySelector('.card .cn').textContent.includes('Mi canción'));
    const lazy = await page.evaluate(() => ({ cu: window.__cu || 0, tab: document.querySelector('.card').tabIndex, role: document.querySelector('.card').getAttribute('role'), label: document.querySelector('.card').getAttribute('aria-label') }));
    assert.strictEqual(lazy.cu, 0);
    assert.strictEqual(lazy.tab, 0); assert.strictEqual(lazy.role, 'button'); assert(lazy.label.includes('Mi canción'));
    pass('Carga inicial sin crear URLs de audio/portadas por adelantado, y tarjetas accesibles por teclado');
    await page.evaluate(() => { const orig = window.drawGrid; window.__dg = 0; window.drawGrid = function () { window.__dg++; return orig.apply(this, arguments); }; });
    await page.evaluate(() => { const el = document.querySelector('#sq'); for (const v of ['a', 'ab', 'abc']) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } });
    await page.waitForTimeout(250);
    const dg1 = await page.evaluate(() => window.__dg);
    assert.strictEqual(dg1, 1);
    await page.fill('#sq', '');
    await page.waitForTimeout(250);
    const dg2 = await page.evaluate(() => window.__dg);
    assert.strictEqual(dg2, 2);
    pass('La búsqueda espera a que dejes de escribir y redibuja una sola vez');
    await page.click('.card'); await page.waitForTimeout(600);
    await page.waitForFunction(() => document.querySelector('#dm').value === '50');
    await page.evaluate(() => { const v = document.querySelector('#vol'); v.value = 42; v.dispatchEvent(new Event('input', { bubbles: true })); });
    const afterReload = await page.evaluate(() => ({ id: tracks[0].id, name: document.querySelector('.card .cn').textContent, lsMeta: localStorage.getItem('mm-meta'), dm: document.querySelector('#dm').value, rt: document.querySelector('#rt').getAttribute('d'), cu: window.__cu || 0 }));
    assert.strictEqual(afterReload.id, id); assert(afterReload.name.includes('Mi canción')); assert.strictEqual(afterReload.lsMeta, null); assert.strictEqual(afterReload.dm, '50'); assert(afterReload.rt.startsWith('M50 6L73 6L98 50')); assert(afterReload.cu >= 1);
    pass('Tras recargar, el nombre y la personalización se recuperan desde IndexedDB; el audio crea su URL al reproducir');

    // 5) Migración desde localStorage antiguo
    await page.waitForTimeout(500);
    await page.evaluate(async (id) => {
      await new Promise((res, rej) => { const r = indexedDB.open('mi-musica'); r.onsuccess = () => { const db = r.result; const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete('meta'); tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
      localStorage.setItem('mm-meta', JSON.stringify({ [id]: { n: 'Nombre legado', s: 'neon', ly: '[00:01.00]Hola' } }));
    }, id);
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('.card .cn') && document.querySelector('.card .cn').textContent.includes('Nombre legado'));
    await page.waitForTimeout(400);
    const migrated = await page.evaluate(async (id) => {
      const db = await new Promise((res, rej) => { const r = indexedDB.open('mi-musica'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      const rec = await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('meta'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
      db.close();
      return { lsMeta: localStorage.getItem('mm-meta'), m: rec && rec.v && rec.v[id], vol: A.volume, volUi: document.querySelector('#vol').value };
    }, id);
    assert.strictEqual(migrated.lsMeta, null);
    assert.strictEqual(migrated.m.n, 'Nombre legado'); assert.strictEqual(migrated.m.ly, '[00:01.00]Hola');
    assert(Math.abs(migrated.vol - 0.42) < 0.001); assert.strictEqual(migrated.volUi, '42');
    pass('Los datos antiguos de localStorage (mm-meta) se migran a IndexedDB y se libera el espacio; el volumen se recuerda');

    // 6) Service worker: activo, caché y offline
    const sw = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const keys = await caches.keys();
      const c = await caches.open(keys.find(k => k.startsWith('mi-musica-')) || keys[0]);
      const reqs = (await c.keys()).map(r => new URL(r.url).pathname);
      return { active: !!reg.active, controller: !!navigator.serviceWorker.controller, keys, reqs };
    });
    const curCache = cacheName();
    assert(sw.active); assert(sw.keys.includes(curCache)); assert(sw.reqs.some(p => p.endsWith('/index.html'))); assert(sw.reqs.some(p => p.endsWith('/js/core.js'))); assert(sw.reqs.some(p => p.endsWith('/styles.css')));
    pass('Service worker activo y caché ' + curCache + ' con index.html, módulos JS y styles.css');

    await ctx.setOffline(true);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.card .cn');
    await page.waitForFunction(() => document.querySelector('.card .cn') && document.querySelector('.card .cn').textContent.includes('Nombre legado'));
    pass('Sin conexión: la app abre desde la caché y conserva la biblioteca');
    await ctx.setOffline(false);

    // 7) Actualización: cambia index y sw en el servidor, se dispara aviso y recarga
    fs.writeFileSync(path.join(site, 'index.html'), fs.readFileSync(path.join(site, 'index.html'), 'utf8').replace('<title>Mi música</title>', '<title>Mi música TEST20</title><meta name="x-test" content="v20">'));
    const curCacheNow = cacheName();
    fs.writeFileSync(path.join(site, 'sw.js'), fs.readFileSync(path.join(site, 'sw.js'), 'utf8').replace("const CACHE='" + curCacheNow + "';", "const CACHE='mi-musica-next';"));
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
    await page.waitForFunction(() => { const t = document.querySelector('#toast'); return t && t.classList.contains('on') && t.classList.contains('act') && /Nueva versión/.test(t.textContent); }, null, { timeout: 15000 });
    const toastTxt = await page.textContent('#toast');
    pass('Aviso de versión nueva mostrado: "' + toastTxt + '"');
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#toast')]);
    await page.waitForFunction(() => { const m = document.querySelector('meta[name="x-test"]'); return m && m.content === 'v20'; }, null, { timeout: 15000 });
    const keys2 = await page.evaluate(() => caches.keys());
    assert.deepStrictEqual(keys2, ['mi-musica-next']);
    pass('Al tocar el aviso recarga y ya sirve la versión nueva (caché mi-musica-next)');

    // 8) Fallo de IndexedDB: aviso visible
    const ctx2 = await browser.newContext();
    await ctx2.addInitScript(() => { try { Object.defineProperty(window, 'indexedDB', { configurable: true, get() { return { open() { throw new Error('fallo simulado'); } }; } }); } catch (e) {} });
    const page2 = await ctx2.newPage();
    const errs2 = []; page2.on('pageerror', e => errs2.push(e.message));
    await page2.goto(base, { waitUntil: 'load' });
    await page2.waitForSelector('#bkb:not([hidden])');
    const st = await page2.evaluate(() => ({ txt: document.querySelector('#bkt').textContent, expHidden: document.querySelector('#bke').hidden, cancel: document.querySelector('#bkx').textContent, main: !!document.querySelector('#main') }));
    assert(/no se pudo abrir el almacenamiento/i.test(st.txt)); assert.strictEqual(st.expHidden, true); assert.strictEqual(st.cancel, 'Entendido'); assert(st.main);
    assert.strictEqual(errs2.length, 0);
    pass('Si IndexedDB falla, se muestra un aviso claro y persistente (sin errores de JS)');
    await ctx2.close();

    // 9) Fallo de localStorage: aviso
    const ctx3 = await browser.newContext();
    await ctx3.addInitScript(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (k === 'mm-prefs') throw new DOMException('lleno', 'QuotaExceededError'); return orig.call(this, k, v); };
    });
    const page3 = await ctx3.newPage();
    await page3.goto(base, { waitUntil: 'load' });
    await page3.waitForSelector('.tab[data-v="songs"]');
    await page3.evaluate(() => sv());
    await page3.waitForFunction(() => /No se pudo guardar/.test(document.querySelector('#toast').textContent));
    pass('Si localStorage está lleno, se avisa al usuario');
    await ctx3.close();

    // 10) Funciones nuevas: álbumes/artistas, videos, panel de audio, portada, etiquetas y copia inválida
    const ctx4 = await browser.newContext({ viewport: { width: 412, height: 860 } });
    const page4 = await ctx4.newPage();
    const errs4 = []; page4.on('pageerror', e => errs4.push(e.message)); page4.on('console', m => { if (m.type() === 'error') errs4.push('console: ' + m.text()); });
    await page4.goto(base, { waitUntil: 'load' });
    await page4.waitForSelector('.tab[data-v="songs"]'); await waitReady(page4);
    await page4.setInputFiles('#file', wavPath);
    await page4.waitForSelector('.card');
    const id4 = await page4.evaluate(() => tracks[0].id);
    await page4.evaluate((id) => { const m = meta[id] || (meta[id] = {}); m.al = 'Álbum Test'; m.ar = 'Artista Test'; sv(); }, id4);
    await page4.click('.tab[data-v="albums"]'); await page4.waitForSelector('.gcard');
    const albumTxt = await page4.textContent('.gcard'); assert(albumTxt.includes('Álbum Test') && albumTxt.includes('1 canción'));
    await page4.click('.gcard'); await page4.waitForSelector('.card'); assert((await page4.textContent('#main')).includes('Álbum Test'));
    pass('Vista de Álbumes agrupa y abre el álbum');
    await page4.click('.tab[data-v="artists"]'); await page4.waitForSelector('.gcard'); assert((await page4.textContent('.gcard')).includes('Artista Test'));
    pass('Vista de Artistas agrupa por artista');
    await page4.click('.tab[data-v="videos"]'); await page4.waitForFunction(() => document.querySelector('#main h3') && /Mis videos/.test(document.querySelector('#main h3').textContent));
    await page4.setInputFiles('#vfile', mp4Path); await page4.waitForSelector('.vcard');
    let vinfo = null;
    for (let i = 0; i < 50; i++) {
      vinfo = await page4.evaluate(async () => {
        const v = videos[0]; const db = await new Promise((res, rej) => { const r = indexedDB.open('mi-musica'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
        const rec = await new Promise(res => { const q = db.transaction('v').objectStore('v').get(v.id); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); db.close();
        return { n: videos.length, name: v.name, stored: !!rec, size: rec && rec.blob.size };
      });
      if (vinfo.stored) break;
      await page4.waitForTimeout(150);
    }
    assert.strictEqual(vinfo.n, 1); assert(vinfo.stored); assert.strictEqual(vinfo.name, 'clip');
    pass('Pestaña Videos añade y guarda videos');
    await page4.click('.tab[data-v="songs"]'); await page4.waitForSelector('.card'); await page4.click('.card'); await page4.waitForSelector('#full.open');
    await page4.click('#qfxBtn'); await page4.waitForSelector('#cust.open');
    const ui = await page4.evaluate(() => ({ cards: document.querySelectorAll('#fxGrid .fx-card').length, tab: document.querySelector('#stabs button.on') && document.querySelector('#stabs button.on').textContent, qfxHidden: document.querySelector('#qfx').hidden }));
    assert(ui.cards >= 16); assert.strictEqual(ui.tab, 'Audio'); assert.strictEqual(ui.qfxHidden, true);
    const moreUi = await page4.evaluate(() => ({ styles: document.querySelectorAll('#cs option').length, screens: document.querySelectorAll('#z2 option').length, looks: document.querySelectorAll('#lkg .lkb').length }));
    assert(moreUi.styles >= 14); assert(moreUi.screens >= 16); assert(moreUi.looks >= 12);
    await page4.click('.fx-card[data-fx="slow"]'); await page4.waitForTimeout(100);
    const fx = await page4.evaluate((id) => ({ fx: meta[id].fx, lbl: document.querySelector('#qfxLbl').textContent, now: document.querySelector('#fxNow').textContent, out: document.querySelector('#cfiOut').textContent }), id4);
    assert.strictEqual(fx.fx, 'slow'); assert.strictEqual(fx.lbl, 'Slowed + reverb'); assert.strictEqual(fx.now, 'Slowed + reverb'); assert.strictEqual(fx.out, '100%');
    pass('Panel de efectos de audio rediseñado selecciona y sincroniza el efecto');
    await page4.evaluate(() => { const r = document.querySelector('#cfi'); r.value = 75; r.dispatchEvent(new Event('input', { bubbles: true })); });
    const fi = await page4.evaluate((id) => ({ fi: meta[id].fi, out: document.querySelector('#cfiOut').textContent }), id4);
    assert.strictEqual(fi.fi, 75); assert.strictEqual(fi.out, '75%');
    pass('Intensidad del efecto muestra su porcentaje');
    await page4.fill('#fxn', 'Mi preset'); await page4.click('#fxsv');
    const preset = await page4.evaluate(() => ({ name: fxTpl['Mi preset'] && fxTpl['Mi preset'].fx, fi: fxTpl['Mi preset'] && fxTpl['Mi preset'].fi, opts: document.querySelectorAll('#fxsel option').length }));
    assert.strictEqual(preset.name, 'slow'); assert.strictEqual(preset.fi, 75); assert(preset.opts >= 1);
    await page4.click('#fxAB'); assert(await page4.evaluate(() => fxBypass === true && document.querySelector('#fxAB').getAttribute('aria-pressed') === 'true'));
    await page4.click('#fxAB'); assert(await page4.evaluate(() => fxBypass === false));
    pass('Presets de audio guardados y comparación A/B');
    await page4.click("#stabs button:has-text('Disco')");
    await page4.evaluate(() => { const ar = document.querySelector('#car'), al = document.querySelector('#cal'); ar.value = 'Artista Editado'; ar.dispatchEvent(new Event('input', { bubbles: true })); al.value = 'Álbum Editado'; al.dispatchEvent(new Event('input', { bubbles: true })); });
    const metaEdit = await page4.evaluate((id) => ({ ar: meta[id].ar, al: meta[id].al, card: document.querySelector('.card .cn') && document.querySelector('.card .cn').textContent }), id4);
    assert.strictEqual(metaEdit.ar, 'Artista Editado'); assert.strictEqual(metaEdit.al, 'Álbum Editado'); assert(metaEdit.card.includes('Artista Editado'));
    pass('Edición de artista y álbum desde la app');
    await page4.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; document.querySelector('#rateStars button:nth-child(4)').click(); });
    const rating = await page4.evaluate((id) => ({ r: meta[id].rate, on: document.querySelectorAll('#rateStars .star.on').length }), id4);
    assert.strictEqual(rating.r, 4); assert.strictEqual(rating.on, 4);
    await page4.click('#gimg'); await page4.click('#gyt');
    const opened = await page4.evaluate(() => window.__opened);
    assert(opened[0].includes('google.com/search') && opened[0].includes('tbm=isch')); assert(opened[1].includes('youtube.com/results'));
    pass('Valoración con estrellas y enlaces a Google Imágenes y YouTube');
    const lrcPath = path.join(tmp, 'letra.lrc'); fs.writeFileSync(lrcPath, '[00:00.00]Hola\n[00:00.50]Mundo\n');
    await page4.setInputFiles('#lfile', lrcPath); await page4.waitForFunction(() => ly.length === 2);
    await page4.evaluate(() => openLyrics()); await page4.waitForSelector('#lyrSheet.open .lrow');
    const lyCount = await page4.$$eval('#lyrList .lrow', b => b.length); assert.strictEqual(lyCount, 2);
    await page4.click('#lyrList .lrow:nth-child(2)'); await page4.waitForTimeout(100);
    const lyTime = await page4.evaluate(() => A.currentTime); assert(lyTime >= 0.45);
    await page4.click('#lyrClose'); await page4.click('#fmore'); await page4.waitForSelector('#cust.open'); await page4.click("#stabs button:has-text('Audio')"); await page4.click('#lyoUp');
    const lyo = await page4.evaluate((id) => ({ off: meta[id].lyo, txt: document.querySelector('#lyoVal').textContent }), id4);
    assert.strictEqual(lyo.off, 0.5); assert.strictEqual(lyo.txt, '+0.5s');
    pass('Letras: panel con líneas, clic para saltar y ajuste de retraso');
    const plMarkup = await page4.evaluate((id) => { const m = meta[id]; m.pl = 'cassette'; buildPl2(by[id], m); const cas = document.querySelectorAll('#pl2 .cas .cwin .rl').length; m.pl = 'spk'; buildPl2(by[id], m); const spk = document.querySelectorAll('#pl2 .bx .wf').length; m.pl = ''; buildPl2(by[id], m); return { cas, spk }; }, id4);
    assert.strictEqual(plMarkup.cas, 2); assert.strictEqual(plMarkup.spk, 2);
    pass('Reproductores rediseñados (cassette y parlantes) se construyen correctamente');
    await page4.setInputFiles('#cfile', path.join(repo, 'icon-192.png')); await page4.waitForTimeout(400);
    const covState = await page4.evaluate((id) => {
      const tip = covType(id), has = hasCov(id), m = meta[id]; m.cx = 10; m.cy = -5; m.cz = 1.2; coverFx(m);
      const cv = document.querySelector('#cv');
      return { tip, has, cx: cv.style.getPropertyValue('--cx'), cy: cv.style.getPropertyValue('--cy'), cz: cv.style.getPropertyValue('--cz'), img: !!cv.querySelector('img') };
    }, id4);
    assert.strictEqual(covState.tip, 'image'); assert(covState.has); assert.strictEqual(covState.cx, '10%'); assert.strictEqual(covState.cy, '-5%'); assert.strictEqual(covState.cz, '1.2'); assert(covState.img);
    pass('Portada cargada de forma perezosa y recorte por posición/zoom aplicado');
    await page4.click("#stabs button:has-text('Disco')");
    await page4.click('#cadjb');
    assert(await page4.evaluate(() => document.querySelector('#full').classList.contains('badj') && /portada/.test(document.querySelector('#badjTxt').textContent)));
    await page4.click('#bdone'); assert(await page4.evaluate(() => document.querySelector('#cust').classList.contains('open')));
    pass('Modo de recorte de portada abre y vuelve al panel');
    await page4.click('#fclose'); await page4.waitForTimeout(150);
    await page4.click('.tab[data-v="set"]'); await page4.waitForSelector('#statsBox .stat-card');
    const stats = await page4.evaluate(() => ({ cards: document.querySelectorAll('#statsBox .stat-card').length, clear: !!document.querySelector('#statsClear'), folder: !!document.querySelector('#folder'), legal: document.querySelectorAll('.legal .btn').length }));
    assert.strictEqual(stats.cards, 4); assert(stats.clear && stats.folder); assert(stats.legal >= 5);
    pass('Estadísticas, importar carpeta y fuentes legales en Ajustes');
    await page4.evaluate(() => { window.__wrote = []; backupDir = { name: 'Respaldos', queryPermission: async () => 'granted', requestPermission: async () => 'granted', getFileHandle: async (name) => ({ createWritable: async () => { let got = null; return { write: async (b) => { got = b; }, close: async () => { window.__wrote.push({ name, size: got && got.size }); } }; } }) }; });
    await page4.evaluate(() => writeAutoBackup(true)); await page4.waitForFunction(() => window.__wrote.length === 1);
    const aw = await page4.evaluate(() => window.__wrote[0]); assert(aw.size > 200 && aw.name.startsWith('mi-musica-respaldo-'));
    pass('Copia automática a carpeta: genera y guarda el archivo de respaldo');
    await page4.click('.tab[data-v="lists"]'); await page4.waitForSelector('#main');
    await page4.click("button:has-text('Lista inteligente')"); await page4.fill('#smName', 'Mis 4 estrellas'); await page4.selectOption('#smRate', '4'); await page4.click("button:has-text('Crear lista inteligente')");
    await page4.waitForFunction(() => smartCfg.length === 1 && /Mis 4 estrellas/.test(document.querySelector('#main').textContent));
    await page4.evaluate((id) => importM3U(new File(['#EXTM3U\ntest.wav\n'], 'MiLista.m3u')), id4);
    await page4.waitForFunction(() => lists['MiLista'] && lists['MiLista'].length === 1);
    pass('Listas inteligentes personalizadas por reglas e importación M3U');
    await page4.click('.tab[data-v="songs"]'); await page4.waitForSelector('.card'); await page4.click('.card'); await page4.waitForSelector('#full.open');
    await page4.evaluate(() => $('#fclose').click()); await page4.waitForTimeout(100);
    await page4.click('.tab[data-v="set"]'); await page4.waitForSelector('#bk');
    const tags = await page4.evaluate(async () => {
      function le32(n) { return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255]; }
      const str = s => [...new TextEncoder().encode(s)];
      const comments = ['TITLE=Hola FLAC', 'ARTIST=Artista F', 'ALBUM=Album F', 'LYRICS=Letra incrustada']; let vc = [...le32(0), ...le32(comments.length)];
      for (const c of comments) { const b = str(c); vc.push(...le32(b.length), ...b); }
      const len = vc.length, bytes = new Uint8Array([102, 76, 97, 67, 0x84, (len >> 16) & 255, (len >> 8) & 255, len & 255, ...vc]);
      return await readTags(new File([bytes], 'x.flac', { type: 'audio/flac' }));
    });
    assert.strictEqual(tags.title, 'Hola FLAC'); assert.strictEqual(tags.artist, 'Artista F'); assert.strictEqual(tags.album, 'Album F'); assert.strictEqual(tags.lyrics, 'Letra incrustada');
    pass('Lector de etiquetas FLAC (título, artista, álbum y letra)');
    await page4.click('.tab[data-v="set"]'); await page4.waitForSelector('#bk');
    await page4.evaluate(() => importAll(new File(['no-es-copia'], 'malo.mmbk')));
    await page4.waitForFunction(() => /copia válida/.test(document.querySelector('#bk').textContent));
    pass('Importación rechaza un archivo de copia inválido con mensaje claro');
    const [download] = await Promise.all([page4.waitForEvent('download'), page4.evaluate(() => exportAll())]);
    const backupPath = path.join(tmp, 'backup.mmbk'); await download.saveAs(backupPath);
    assert(fs.statSync(backupPath).size > 200);
    const ctx5 = await browser.newContext(); const page5 = await ctx5.newPage(); const errs5 = []; page5.on('pageerror', e => errs5.push(e.message));
    await page5.goto(base, { waitUntil: 'load' }); await page5.waitForSelector('.tab[data-v="set"]'); await page5.click('.tab[data-v="set"]'); await page5.waitForSelector('#imf', { state: 'attached' });
    await page5.setInputFiles('#imf', backupPath);
    await page5.waitForSelector('#impBack:not([hidden])');
    const dlg5 = await page5.evaluate(() => ({ tracks: document.querySelectorAll('#impTracks input[data-t]').length, videos: document.querySelectorAll('#impList input[data-v]').length, ok: !document.querySelector('#impOk').disabled, sum: document.querySelector('#impSum').textContent }));
    assert.strictEqual(dlg5.tracks, 1); assert.strictEqual(dlg5.videos, 1); assert(dlg5.ok); assert(/1 canción/.test(dlg5.sum) && /1 video/.test(dlg5.sum));
    const nav5 = page5.waitForNavigation({ waitUntil: 'load', timeout: 20000 });
    await page5.click('#impOk'); await nav5;
    await page5.waitForFunction(() => tracks.length === 1 && videos.length === 1 && hasCov(tracks[0].id), null, { timeout: 15000 });
    const restored = await page5.evaluate(() => ({ n: tracks.length, v: videos.length, meta: meta[tracks[0].id], cov: covType(tracks[0].id), vname: videos[0].name }));
    assert.strictEqual(restored.n, 1); assert.strictEqual(restored.v, 1); assert.strictEqual(restored.meta.al, 'Álbum Editado'); assert.strictEqual(restored.meta.ar, 'Artista Editado'); assert.strictEqual(restored.meta.fx, 'slow'); assert.strictEqual(restored.meta.fi, 75); assert.strictEqual(restored.cov, 'image'); assert.strictEqual(restored.vname, 'clip');
    assert.strictEqual(errs5.length, 0, 'Errores ctx5: ' + errs5.join(' | '));
    pass('Exportar e importar copia conserva canción, portada, video y personalización');
    await ctx5.close();

    // Importación selectiva: elegir álbumes, canciones sueltas o solo nuevas
    const wavBuf = fs.readFileSync(longWavPath);
    const ctx5b = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pb = await ctx5b.newPage(); const errsb = []; pb.on('pageerror', e => errsb.push(e.message));
    await pb.goto(base, { waitUntil: 'load' }); await pb.waitForSelector('.tab[data-v="songs"]'); await waitReady(pb);
    await pb.setInputFiles('#file', ['alfa.wav', 'beta.wav', 'gamma.wav'].map(n => ({ name: n, mimeType: 'audio/wav', buffer: wavBuf })));
    await pb.waitForFunction(() => tracks.length === 3);
    await pb.evaluate(() => {
      const [a, b, c] = tracks.map(t => t.id);
      meta[a] = { n: 'Canción Alfa', ar: 'Grupo Uno', al: 'Álbum Uno' }; meta[b] = { n: 'Canción Beta', ar: 'Grupo Uno', al: 'Álbum Uno' }; meta[c] = { n: 'Canción Gamma', ar: 'Grupo Dos', al: 'Álbum Dos' };
      lists['Mix'] = [a, c]; favs.add(a); sv(); saveMetaNow();
    });
    const [dl2] = await Promise.all([pb.waitForEvent('download'), pb.evaluate(() => exportAll())]);
    const backup2 = path.join(tmp, 'backup2.mmbk'); await dl2.saveAs(backup2);
    await ctx5b.close();
    const ctx5c = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pc = await ctx5c.newPage(); const errsc = []; pc.on('pageerror', e => errsc.push(e.message));
    await pc.goto(base, { waitUntil: 'load' }); await pc.waitForSelector('.tab[data-v="songs"]'); await waitReady(pc);
    await pc.click('.tab[data-v="set"]'); await pc.waitForSelector('#imf', { state: 'attached' });
    await pc.setInputFiles('#imf', backup2); await pc.waitForSelector('#impBack:not([hidden])');
    const dlgc = await pc.evaluate(() => ({ groups: [...document.querySelectorAll('#impTracks .imp-g')].map(g => [g.querySelector('.imp-gn').textContent, g.querySelectorAll('input[data-t]').length]), checked: document.querySelectorAll('#impTracks input[data-t]:checked').length, lists: [...document.querySelectorAll('#impList input[data-l]')].map(c => c.getAttribute('data-l')), sum: document.querySelector('#impSum').textContent }));
    assert.deepStrictEqual(dlgc.groups, [['Álbum Dos', 1], ['Álbum Uno', 2]]); assert.strictEqual(dlgc.checked, 3);
    assert.deepStrictEqual(dlgc.lists, ['Mix']); assert.strictEqual(dlgc.sum, '3 canciones, 1 lista');
    await pc.click('[data-imp="none"]');
    const noneState = await pc.evaluate(() => ({ dis: document.querySelector('#impOk').disabled, sum: document.querySelector('#impSum').textContent, listDis: document.querySelector('input[data-l]').disabled }));
    assert(noneState.dis); assert.strictEqual(noneState.sum, 'Nada seleccionado'); assert(noneState.listDis);
    await pc.click('[data-imp="new"]');
    assert.strictEqual(await pc.evaluate(() => document.querySelectorAll('#impTracks input[data-t]:checked').length), 3);
    const g2 = pc.locator('#impTracks .imp-g', { hasText: 'Álbum Dos' });
    const openBefore = await g2.evaluate(d => d.open);
    await g2.locator('summary input[data-all]').click();
    const g2st = await g2.evaluate(d => ({ open: d.open, on: d.querySelectorAll('input[data-t]:checked').length, ind: d.querySelector('input[data-all]').indeterminate }));
    assert.strictEqual(g2st.open, openBefore); assert.strictEqual(g2st.on, 0); assert.strictEqual(g2st.ind, false);
    const g1 = pc.locator('#impTracks .imp-g', { hasText: 'Álbum Uno' });
    await g1.locator('.imp-row', { hasText: 'Canción Beta' }).locator('input').click();
    const g1st = await g1.evaluate(d => ({ on: d.querySelectorAll('input[data-t]:checked').length, ind: d.querySelector('input[data-all]').indeterminate, sum: document.querySelector('#impSum').textContent }));
    assert.strictEqual(g1st.on, 1); assert.strictEqual(g1st.ind, true); assert.strictEqual(g1st.sum, '1 canción, 1 lista');
    await g1.locator('.imp-row', { hasText: 'Canción Beta' }).locator('input').click();
    assert.strictEqual(await pc.evaluate(() => document.querySelector('#impSum').textContent), '2 canciones, 1 lista');
    const navc = pc.waitForNavigation({ waitUntil: 'load', timeout: 20000 });
    await pc.click('#impOk'); await navc;
    await pc.waitForFunction(() => tracks.length === 2, null, { timeout: 15000 });
    const impc = await pc.evaluate(() => ({ names: tracks.map(t => meta[t.id].n).sort(), albs: tracks.map(t => meta[t.id].al), mix: (lists['Mix'] || []).length, favs: favs.size, gamma: tracks.some(t => (meta[t.id] || {}).n === 'Canción Gamma') }));
    assert.deepStrictEqual(impc.names, ['Canción Alfa', 'Canción Beta']); assert.deepStrictEqual(impc.albs, ['Álbum Uno', 'Álbum Uno']);
    assert.strictEqual(impc.mix, 1); assert.strictEqual(impc.favs, 1); assert.strictEqual(impc.gamma, false);
    await pc.click('.tab[data-v="set"]'); await pc.waitForSelector('#imf', { state: 'attached' });
    await pc.setInputFiles('#imf', backup2); await pc.waitForSelector('#impBack:not([hidden])');
    const re = await pc.evaluate(() => ({ ex: document.querySelectorAll('#impTracks .imp-b.ex').length, on: document.querySelectorAll('#impTracks input[data-t]:checked').length }));
    assert.strictEqual(re.ex, 2); assert.strictEqual(re.on, 3);
    await pc.click('[data-imp="new"]');
    const onlyNew = await pc.evaluate(() => [...document.querySelectorAll('#impTracks input[data-t]')].filter(c => c.checked).map(c => c.closest('.imp-g').querySelector('.imp-gn').textContent));
    assert.deepStrictEqual(onlyNew, ['Álbum Dos']);
    await pc.click('#impCancel'); await pc.waitForTimeout(80);
    assert(await pc.evaluate(() => document.querySelector('#impBack').hidden && tracks.length === 2));
    await pc.setInputFiles('#imf', backup2); await pc.waitForSelector('#impBack:not([hidden])');
    await pc.selectOption('#impGroup', 'artist');
    const byArtist = await pc.evaluate(() => [...document.querySelectorAll('#impTracks .imp-g .imp-gn')].map(e => e.textContent));
    assert.deepStrictEqual(byArtist, ['Grupo Dos', 'Grupo Uno']);
    await pc.click('#impX'); await pc.waitForTimeout(80);
    assert(await pc.evaluate(() => document.querySelector('#impBack').hidden));
    assert.strictEqual(errsb.length, 0, 'Errores ctx5b: ' + errsb.join(' | ')); assert.strictEqual(errsc.length, 0, 'Errores ctx5c: ' + errsc.join(' | '));
    pass('Importación selectiva: elegir álbum, canciones sueltas o solo nuevas antes de importar');
    await ctx5c.close();
    assert.strictEqual(errs4.length, 0, 'Errores ctx4: ' + errs4.join(' | '));
    await ctx4.close();

    // 11) Crossfade real y radio infinita
    const ctx6 = await browser.newContext({ viewport: { width: 412, height: 860 } });
    const page6 = await ctx6.newPage(); const errs6 = []; page6.on('pageerror', e => errs6.push(e.message));
    await page6.goto(base, { waitUntil: 'load' }); await page6.waitForSelector('.tab[data-v="songs"]'); await waitReady(page6);
    await page6.setInputFiles('#file', [longWavPath, longWavPath]); await page6.waitForFunction(() => tracks.length === 2);
    const ids6 = await page6.evaluate(() => { fade = 2; sv(); return tracks.map(t => t.id); });
    await page6.click('.card'); await page6.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    await page6.waitForFunction((id) => cur === id, ids6[1], { timeout: 8000 });
    await page6.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    const xfState = await page6.evaluate(() => ({ cur, ids: [...ids], active: xf.active, playing: !A.paused, paused: B.paused }));
    assert.strictEqual(xfState.cur, ids6[1]); assert(xfState.playing); assert(!xfState.active); assert(xfState.paused);
    pass('Crossfade real: cambia a la siguiente canción con fundido cruzado y sin silencio');
    const radio = await page6.evaluate(() => { radioMode = true; return { r: radioPick(tracks[0].id), other: tracks[1].id }; });
    assert.strictEqual(radio.r, radio.other);
    pass('Radio infinita elige canciones parecidas de la biblioteca');
    assert.strictEqual(errs6.length, 0, 'Errores ctx6: ' + errs6.join(' | '));
    await ctx6.close();

    // 12) Share Target (archivo compartido a la app)
    const ctx7 = await browser.newContext(); const page7 = await ctx7.newPage(); const errs7 = []; page7.on('pageerror', e => errs7.push(e.message));
    await page7.goto(base, { waitUntil: 'load' }); await page7.waitForSelector('.tab[data-v="songs"]');
    await page7.waitForFunction(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
    await page7.reload({ waitUntil: 'load' }); await page7.waitForFunction(() => !!navigator.serviceWorker.controller);
    const post = await page7.evaluate(async () => { const fd = new FormData(); fd.append('files', new File([new Uint8Array([1, 2, 3, 4, 5])], 'compartido.wav', { type: 'audio/wav' })); const r = await fetch('./share-target', { method: 'POST', body: fd }); return { ok: r.ok, status: r.status }; });
    assert(post.ok);
    await page7.goto(base + 'index.html?shared=1', { waitUntil: 'load' });
    await page7.waitForFunction(() => tracks.length === 1, null, { timeout: 10000 });
    const shared = await page7.evaluate(() => ({ n: tracks.length, name: tracks[0] && tracks[0].name }));
    assert.strictEqual(shared.n, 1); assert.strictEqual(shared.name, 'compartido');
    assert.strictEqual(errs7.length, 0, 'Errores ctx7: ' + errs7.join(' | '));
    pass('Share Target: un audio compartido desde el sistema se guarda en la app');
    await ctx7.close();

    // 13) Emulación móvil táctil (y CPU 4x más lenta en Chromium)
    const mOpts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }; if (BROWSER !== 'firefox') mOpts.isMobile = true;
    const mctx = await browser.newContext(mOpts); const mp = await mctx.newPage(); const merrs = []; mp.on('pageerror', e => merrs.push(e.message));
    if (BROWSER === 'chromium') { const cdp = await mctx.newCDPSession(mp); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    await mp.goto(base, { waitUntil: 'load' }); await mp.waitForSelector('.tab[data-v="songs"]'); await waitReady(mp);
    assert(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
    await mp.setInputFiles('#file', wavPath); await mp.waitForSelector('.card'); await mp.tap('.card'); await mp.waitForSelector('#full.open'); await mp.waitForTimeout(500);
    const mok = await mp.evaluate(() => ({ cur: !!cur, full: document.querySelector('#full').classList.contains('open'), overflow: document.documentElement.scrollWidth <= window.innerWidth + 2 }));
    assert(mok.cur && mok.full && mok.overflow); assert.strictEqual(merrs.length, 0, 'Errores móvil: ' + merrs.join(' | '));
    pass('Emulación móvil táctil' + (BROWSER === 'chromium' ? ' con CPU 4× más lenta' : '') + ' sin desbordes ni errores');
    await mctx.close();

    // 14) Géneros: efectos y looks opcionales por canción, con filtros
    const ctx9 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p9 = await ctx9.newPage(); const errs9 = []; p9.on('pageerror', e => errs9.push(e.message)); p9.on('console', m => { if (m.type() === 'error') errs9.push('console: ' + m.text()); });
    await p9.goto(base, { waitUntil: 'load' }); await p9.waitForSelector('.tab[data-v="songs"]'); await waitReady(p9);
    const wbuf9 = makeWavBuf(20);
    await p9.setInputFiles('#file', ['genero uno.wav', 'genero dos.wav'].map(n => ({ name: n, mimeType: 'audio/wav', buffer: wbuf9 })));
    await p9.waitForFunction(() => tracks.length === 2);
    const g9 = await p9.evaluate(() => tracks.map(t => t.id));
    await p9.locator('.card').first().click(); await p9.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    await p9.click('#qfxBtn'); await p9.waitForSelector('#cust.open');
    const genUi = await p9.evaluate(() => ({ fx: document.querySelectorAll('#fxGrid .fx-card').length, genres: GENRES.length, cats: [...document.querySelectorAll('#fxCats .fx-cat')].map(b => b.textContent), gn: document.querySelectorAll('#gnGrid .lkb').length, looks: document.querySelectorAll('#lkg .lkb').length }));
    assert.strictEqual(genUi.fx, 46); assert.strictEqual(genUi.genres, 27); assert.strictEqual(genUi.gn, 27); assert.strictEqual(genUi.looks, 39);
    assert.deepStrictEqual(genUi.cats, ['Todos', 'Latinos', 'Urbanos', 'Rock', 'Relax', 'Clásicos']);
    await p9.click('#fxCats .fx-cat:has-text("Latinos")');
    const latFx = await p9.evaluate(() => ({ vis: document.querySelectorAll('#fxGrid .fx-card:not([hidden])').length, cats: [...new Set([...document.querySelectorAll('#fxGrid .fx-card:not([hidden])')].map(b => b.dataset.cat))] }));
    assert.strictEqual(latFx.vis, 16); assert.deepStrictEqual(latFx.cats, ['latin']);
    await p9.click('#fxCats .fx-cat:has-text("Todos")');
    await p9.click('#fxGrid .fx-card[data-fx="cumbiason"]'); await p9.waitForTimeout(150);
    const c1 = await p9.evaluate((ids) => ({ fx: meta[ids[0]].fx, now: document.querySelector('#fxNow').textContent, other: (meta[ids[1]] || {}).fx || '', delay: dly.delayTime.value, fb: fbk.gain.value, ctx: !!ctx }), g9);
    assert.strictEqual(c1.fx, 'cumbiason'); assert.strictEqual(c1.now, 'Cumbia sonidera'); assert.strictEqual(c1.other, ''); assert(c1.ctx);
    assert(Math.abs(c1.delay - .44) < .01, 'El eco de cumbia sonidera debería durar 0.44 s y dura ' + c1.delay); assert(Math.abs(c1.fb - .52) < .01, 'La repetición del eco debería ser 0.52 y es ' + c1.fb);
    await p9.click('#fxGrid .fx-card[data-fx="salsa"]'); await p9.waitForTimeout(150);
    const c2 = await p9.evaluate(() => ({ fx: meta[cur].fx, delay: dly.delayTime.value, fb: fbk.gain.value }));
    assert.strictEqual(c2.fx, 'salsa'); assert(Math.abs(c2.delay - .34) < .01); assert(Math.abs(c2.fb - .42) < .01);
    await p9.click("#stabs button:has-text('Looks')");
    await p9.click('#lkCats .fx-cat:has-text("Latinos")');
    assert.strictEqual(await p9.evaluate(() => document.querySelectorAll('#lkg .lkb').length), 16);
    await p9.click('#lkCats .fx-cat:has-text("Todos")');
    assert.strictEqual(await p9.evaluate(() => document.querySelectorAll('#lkg .lkb').length), 39);
    await p9.click("#stabs button:has-text('Géneros')");
    const vis9 = await p9.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e.closest('.r')).display !== 'none' }; return { looks: v('#lkg'), genres: v('#gnGrid'), audio: v('#fxGrid') }; });
    assert.strictEqual(vis9.looks, false); assert.strictEqual(vis9.genres, true); assert.strictEqual(vis9.audio, false);
    assert.deepStrictEqual(await p9.evaluate(() => [...document.querySelectorAll('#gnCats .fx-cat')].map(b => b.textContent)), ['Todos', 'Latinos', 'Urbanos', 'Rock', 'Relax']);
    await p9.click('#gnCats .fx-cat:has-text("Rock")');
    assert.strictEqual(await p9.evaluate(() => document.querySelectorAll('#gnGrid .lkb').length), 2);
    await p9.click('#gnCats .fx-cat:has-text("Todos")');
    await p9.click('#gnGrid .lkb[data-genre="cumbiason"]'); await p9.waitForTimeout(150);
    const gp = await p9.evaluate((ids) => { const m0 = meta[ids[0]] || {}, m1 = meta[ids[1]] || {}; const onL = document.querySelector('#lkg .lkb.on'), onG = document.querySelector('#gnGrid .lkb.on'); return { fx: m0.fx, z: m0.z, s: m0.s, k0: m0.k && m0.k[0], otherFx: m1.fx || '', otherZ: m1.z || '', now: document.querySelector('#fxNow').textContent, onLook: onL && onL.dataset.look, onGenre: onG && onG.dataset.genre }; }, g9);
    assert.strictEqual(gp.fx, 'cumbiason'); assert.strictEqual(gp.z, 'vapor'); assert.strictEqual(gp.s, 'candy'); assert.strictEqual(gp.k0, '#22c55e');
    assert.strictEqual(gp.otherFx, ''); assert.strictEqual(gp.otherZ, '');
    assert.strictEqual(gp.now, 'Cumbia sonidera'); assert.strictEqual(gp.onLook, 'Cumbia sonidera'); assert.strictEqual(gp.onGenre, 'cumbiason');
    p9.once('dialog', d => d.accept());
    await p9.click('#gna'); await p9.waitForTimeout(150);
    const all9 = await p9.evaluate((ids) => ({ fx1: (meta[ids[1]] || {}).fx || '', z1: (meta[ids[1]] || {}).z || '' }), g9);
    assert.strictEqual(all9.fx1, 'cumbiason'); assert.strictEqual(all9.z1, 'vapor');
    await p9.click('#fclose'); await p9.waitForTimeout(150);
    await p9.setInputFiles('#file', { name: 'genero tres.wav', mimeType: 'audio/wav', buffer: wbuf9 });
    await p9.waitForFunction(() => tracks.length === 3);
    const fresh9 = await p9.evaluate(() => { const m = meta[tracks[2].id] || {}; return { fx: m.fx || '', z: m.z || '', s: m.s || '' }; });
    assert.strictEqual(fresh9.fx, ''); assert.strictEqual(fresh9.z, ''); assert.strictEqual(fresh9.s, '');
    assert.strictEqual(errs9.length, 0, 'Errores géneros: ' + errs9.join(' | '));
    pass('Géneros: 27 efectos y looks opcionales por canción, con filtros y eco propio; lo nuevo entra sin efecto');
    await ctx9.close();

    // 15) Efectos visuales nuevos y reproductor reorganizado
    const ctx10 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p10 = await ctx10.newPage(); const errs10 = []; p10.on('pageerror', e => errs10.push(e.message)); p10.on('console', m => { if (m.type() === 'error') errs10.push('console: ' + m.text()); });
    await p10.goto(base, { waitUntil: 'load' }); await p10.waitForSelector('.tab[data-v="songs"]'); await waitReady(p10);
    await p10.setInputFiles('#file', { name: 'visual test.wav', mimeType: 'audio/wav', buffer: makeWavBuf(20) });
    await p10.waitForSelector('.card');
    await p10.locator('.card').first().click(); await p10.waitForSelector('#full.open'); await p10.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    await p10.setInputFiles('#cfile', path.join(site, 'icon-192.png')); await p10.waitForTimeout(350);
    await p10.evaluate(() => { A.loop = true; if ($('#toast')) $('#toast').classList.remove('on'); });
    const dock10 = await p10.evaluate(() => ({
      dock: !!document.querySelector('#full > #dock'),
      bars: !!document.querySelector('#dock > .dk-bar .sk #seek'),
      ctl: !!document.querySelector('#dock > .dk-ctl .ct #pp'),
      vol: !!document.querySelector('#dock > .dk-vol .vl #vol'),
      lyrOut: !!document.querySelector('#full > #lyr') && !document.querySelector('#dock #lyr'),
      volIcon: !!document.querySelector('.vl .vol-ic svg.ic'),
      volFill: document.querySelector('#vol').style.getPropertyValue('--p'),
      seekFill: document.querySelector('#seek').style.getPropertyValue('--p'),
      groups: [...document.querySelectorAll('#dock .dk')].map(d => d.className)
    }));
    assert(dock10.dock && dock10.bars && dock10.ctl && dock10.vol && dock10.lyrOut && dock10.volIcon);
    assert.strictEqual(dock10.volFill, '80%'); assert(/%$/.test(dock10.seekFill), 'La barra de avance no tiene relleno: ' + dock10.seekFill);
    assert.deepStrictEqual(dock10.groups, ['dk dk-bar', 'dk dk-ctl', 'dk dk-vol']);
    await p10.evaluate(() => { const v = $('#vol'); v.value = 35; v.dispatchEvent(new Event('input', { bubbles: true })); });
    assert.strictEqual(await p10.evaluate(() => document.querySelector('#vol').style.getPropertyValue('--p')), '35%');
    pass('Reproductor reorganizado: portada, letra y tarjeta con avance, controles y volumen/efecto separados; barras de avance y volumen pintadas');
    const vfx = await p10.evaluate(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const t = tracks[0], m = meta[t.id] || (meta[t.id] = {});
      const px = sel => { const c = document.querySelector(sel); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; };
      const out = {};
      for (const v of ['mirror', 'led']) { m.z = v; skin(false); await sleep(240); out['z_' + v] = px('#viz'); }
      for (const v of ['spot', 'ledframe', 'mirrorfloor']) { m.z2 = v; skin(false); await sleep(240); out['z2_' + v] = px('#fxc'); }
      m.z = 'off'; m.z2 = ''; skin(false);
      beatFx('pulse'); out.pulse = document.querySelector('#stage').classList.contains('bpl');
      beatFx('shock'); out.shock = document.querySelectorAll('#stage .shock').length;
      m.mo = 'latido'; m.be = ''; skin(false); const dsh = document.querySelector('#dsh'); dsh.style.transition = 'none'; dsh.getBoundingClientRect(); await sleep(150); out.latido = { mo: document.querySelector('#disc').dataset.mo, anim: getComputedStyle(document.querySelector('#disc')).animationName, sh: parseFloat(getComputedStyle(dsh).opacity) }; dsh.style.transition = '';
      return out;
    });
    for (const k of ['z_mirror', 'z_led', 'z2_spot', 'z2_ledframe', 'z2_mirrorfloor']) assert(vfx[k] > 0, k + ' no dibujó nada: ' + vfx[k]);
    assert.strictEqual(vfx.pulse, true); assert(vfx.shock >= 1);
    assert.strictEqual(vfx.latido.mo, 'latido'); assert.strictEqual(vfx.latido.anim, 'none'); assert(vfx.latido.sh > 0, 'Sombra del latido apagada: ' + vfx.latido.sh);
    await p10.evaluate(() => { showCustTab('Disco'); $('#cust').classList.add('open'); });
    await p10.waitForTimeout(200);
    const fit10 = await p10.evaluate(() => { const s = document.querySelector('#stabs'), c = document.querySelector('#cust'), cs = s.getBoundingClientRect(); return { stabs: s.scrollWidth <= s.clientWidth + 1, cust: c.scrollWidth <= c.clientWidth + 1, vis: [...s.querySelectorAll('button')].filter(x => { const r = x.getBoundingClientRect(); return r.left >= cs.left - 1 && r.right <= cs.right + 1; }).length }; });
    assert(fit10.stabs, 'Las pestañas de Personalizar tienen scroll horizontal en PC'); assert(fit10.cust, 'El panel Personalizar se desborda a lo ancho'); assert.strictEqual(fit10.vis, 8);
    const rowPx = await p10.evaluate(() => ({ g: document.querySelector('#cpx').closest('.r').dataset.g, vis: getComputedStyle(document.querySelector('#cpx').closest('.r')).display !== 'none' }));
    assert.strictEqual(rowPx.g, 'Disco'); assert(rowPx.vis);
    await p10.click('#cpx'); await p10.waitForTimeout(150);
    const px1 = await p10.evaluate(() => { const f = $('#full'); f.dispatchEvent(new PointerEvent('pointermove', { clientX: 1100, clientY: 150, pointerType: 'mouse', bubbles: true })); return { px: meta[cur].px, ds: f.dataset.px, x: f.style.getPropertyValue('--px'), tr: getComputedStyle($('#bgm')).transform }; });
    assert.strictEqual(px1.px, 1); assert.strictEqual(px1.ds, '1'); assert(px1.x && px1.x !== '0.000', 'Sin --px: ' + px1.x); assert(px1.tr && px1.tr !== 'none', 'Fondo sin transform: ' + px1.tr);
    const px2 = await p10.evaluate(() => { $('#full').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse', bubbles: true })); return { x: $('#full').style.getPropertyValue('--px'), g: (() => { const ev = new Event('deviceorientation'); ev.gamma = 20; ev.beta = 55; window.dispatchEvent(ev); return $('#full').style.getPropertyValue('--px'); })() }; });
    assert.strictEqual(px2.x, '0'); assert(px2.g && px2.g !== '0', 'Giro sin --px: ' + px2.g);
    const tg10 = await p10.evaluate(() => {
      const f = $('#full'), t = by[cur], m = meta[cur], L = h => { const n = parseInt(h.slice(1), 16); const q = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]; };
      const read = () => { const cs = getComputedStyle($('#ft')); return { g1: f.style.getPropertyValue('--tg1'), g2: f.style.getPropertyValue('--tg2'), light: f.dataset.tgLight, bg: cs.backgroundImage, clip: cs.backgroundClip || cs.webkitBackgroundClip }; };
      m.k = ['#22c55e', '#3b82f6', '#facc15']; m.b = 'grad'; m.dm = .8; sv(); skin(false); const a = read(), ea = titleColors(cols(t), m);
      $('#k0').value = '#ef4444'; $('#k0').dispatchEvent(new Event('input', { bubbles: true })); const b2 = read(), eb = titleColors(cols(t), meta[cur]);
      $('#sur').click(); const c3 = read(), ec = titleColors(cols(t), meta[cur]);
      const lightOnDark = titleColors(['#22c55e', '#3b82f6', '#facc15'], { b: 'grad', dm: .8 });
      const darkOnLight = titleColors(['#fde047', '#f472b6', '#ffffff'], { b: 'grad', dm: 0 });
      return { a, b: b2, c: c3, ea, eb, ec, ld: lightOnDark, dl: darkOnLight, Lu: [L(ea[0]), L(ea[1])], Ld: [L(darkOnLight[0]), L(darkOnLight[1])] };
    });
    assert(/linear-gradient/.test(tg10.a.bg), 'El título no usa degradado: ' + tg10.a.bg);
    assert(/text/.test(tg10.a.clip || ''), 'El degradado no se recorta al texto: ' + tg10.a.clip);
    assert.strictEqual(tg10.a.g1, tg10.ea[0]); assert.strictEqual(tg10.a.g2, tg10.ea[1]); assert.strictEqual(tg10.a.light, '1');
    assert(tg10.Lu[0] > .55 && tg10.Lu[1] > .55, 'Colores del título poco claros sobre fondo oscuro: ' + tg10.Lu.join(','));
    assert.notStrictEqual(tg10.b.g1, tg10.a.g1, 'El título no cambió al cambiar el color 1'); assert.strictEqual(tg10.b.g1, tg10.eb[0]);
    assert.strictEqual(tg10.c.g1, tg10.ec[0], 'El título no se actualizó con Sorpréndeme'); assert.strictEqual(tg10.c.g2, tg10.ec[1]);
    assert.strictEqual(tg10.dl[2], false, 'Con fondo claro debería elegir tonos oscuros'); assert(tg10.Ld[0] < .25 && tg10.Ld[1] < .25, 'Colores del título poco oscuros sobre fondo claro: ' + tg10.Ld.join(','));
    assert.strictEqual(tg10.ld[2], true);
    pass('Título degradado: usa colores 1 y 2 aclarados u oscurecidos según el fondo y cambia con los colores y Sorpréndeme');
    await p10.evaluate(() => { $('#cust').classList.remove('open'); document.documentElement.dataset.tr = 'flip'; meta[cur].mo = 'spin'; skin(true); });
    assert.strictEqual(await p10.evaluate(() => getComputedStyle(document.querySelector('#ft')).animationName), 'tinflip');
    await p10.evaluate(() => { document.documentElement.dataset.tr = ''; });
    const vv10 = await p10.evaluate(async () => {
      const f = $('#full'), v = document.createElement('video'); let paused = true; v.muted = true;
      Object.defineProperties(v, { duration: { get: () => A.duration || 20, configurable: true }, readyState: { get: () => 4, configurable: true }, paused: { get: () => paused, configurable: true }, currentTime: { get: () => v._t || 0, set: x => { v._t = x; }, configurable: true } });
      v.play = () => { paused = false; return Promise.resolve(); }; v.pause = () => { paused = true; };
      $('#cv').appendChild(v);
      const seekTo = async t => { A.currentTime = t; await new Promise(r => { const done = () => { A.removeEventListener('seeked', done); r(); }; A.addEventListener('seeked', done); setTimeout(r, 600); }); };
      A.playbackRate = .85; await seekTo(4); vsync(true);
      const out = { rate: v.playbackRate, cur: v.currentTime, has: f.classList.contains('hasvid'), playing: !v.paused, vidOn: vidOn, fpsOn: FPS(), qNow: Q };
      await seekTo(9); vsync(true); out.seek = v.currentTime;
      A.pause(); vsync(); out.paused = v.paused; out.hasPaused = f.classList.contains('hasvid');
      v.remove(); A.playbackRate = 1; vsync(); out.hasAfter = f.classList.contains('hasvid'); out.vidOff = vidOn; out.fpsOff = FPS();
      return out;
    });
    assert(Math.abs(vv10.rate - .85) < .001, 'El video no sigue la velocidad de la canción: ' + vv10.rate);
    assert.strictEqual(vv10.playing, true); assert.strictEqual(vv10.has, true); assert.strictEqual(vv10.vidOn, true);
    assert(Math.abs(vv10.cur - 4) < .25, 'El video no se coloca al inicio de la canción: ' + vv10.cur);
    assert(Math.abs(vv10.seek - 9) < .25, 'El video no salta al adelantar la canción: ' + vv10.seek);
    assert.strictEqual(vv10.paused, true); assert.strictEqual(vv10.hasPaused, false);
    assert.strictEqual(vv10.hasAfter, false); assert.strictEqual(vv10.vidOff, false);
    const fpsBase = [30, 45, 60][vv10.qNow];
    assert.strictEqual(vv10.fpsOn, Math.min(45, fpsBase), 'Con video, los efectos deberían limitarse a 45 fps: ' + vv10.fpsOn + ' (base ' + fpsBase + ')');
    assert.strictEqual(vv10.fpsOff, fpsBase, 'Sin video los efectos deberían volver a ' + fpsBase + ' fps: ' + vv10.fpsOff);
    pass('Videos: siguen la velocidad y la posición de la canción, se pausan al salir y bajan la carga de efectos');
    await p10.click('#fclose'); await p10.waitForTimeout(150);
    await p10.click('.tab[data-v="set"]'); await p10.waitForSelector('#trs');
    assert((await p10.evaluate(() => [...document.querySelectorAll('#trs option')].map(o => o.value))).includes('flip'));
    assert.strictEqual(errs10.length, 0, 'Errores visuales: ' + errs10.join(' | '));
    pass('Efectos visuales: Anillo LED, Barras espejo, Haces, Tira LED, Reflejo, Latido 3D, Parallax mouse/giro, Pulso, Onda expansiva y Giro 3D');
    await ctx10.close();

    // 15b) Copiar y pegar solo colores
    const ctx11 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p11 = await ctx11.newPage(); const errs11 = []; p11.on('pageerror', e => errs11.push(e.message)); p11.on('console', m => { if (m.type() === 'error') errs11.push('console: ' + m.text()); });
    await p11.goto(base, { waitUntil: 'load' }); await p11.waitForSelector('.tab[data-v="songs"]'); await waitReady(p11);
    const wv11 = makeWavBuf(20);
    await p11.setInputFiles('#file', ['color uno.wav', 'color dos.wav'].map(n => ({ name: n, mimeType: 'audio/wav', buffer: wv11 })));
    await p11.waitForFunction(() => tracks.length === 2); await p11.waitForSelector('.card');
    await p11.locator('.card').first().click(); await p11.waitForSelector('#full.open'); await p11.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    await p11.evaluate(() => { A.loop = true; const m = meta[cur] || (meta[cur] = {}); m.k = ['#ff3366', '#22d3ee', '#facc15']; m.s = 'neon'; m.z = 'bars'; sv(); skin(true); fill(by[cur]); showCustTab('Disco'); $('#cust').classList.add('open'); if ($('#toast')) $('#toast').classList.remove('on'); });
    await p11.waitForTimeout(200);
    const cc0 = await p11.evaluate(() => ({ psDis: document.querySelector('#psCols').disabled, rowG: document.querySelector('#cpCols').closest('.r').dataset.g, vis: getComputedStyle(document.querySelector('#cpCols').closest('.r')).display !== 'none' }));
    assert.strictEqual(cc0.psDis, true); assert.strictEqual(cc0.rowG, 'Disco'); assert(cc0.vis);
    await p11.click('#cpCols'); await p11.waitForTimeout(120);
    const cc1 = await p11.evaluate(() => ({ clip: JSON.parse(localStorage.getItem('mm-colclip') || 'null'), dots: document.querySelectorAll('#cpPrev i').length, psDis: document.querySelector('#psCols').disabled }));
    assert.deepStrictEqual(cc1.clip, ['#ff3366', '#22d3ee', '#facc15']); assert.strictEqual(cc1.dots, 3); assert.strictEqual(cc1.psDis, false);
    await p11.evaluate(() => { $('#cust').classList.remove('open'); $('#fclose').click(); });
    await p11.waitForTimeout(200);
    await p11.locator('.card').nth(1).click(); await p11.waitForSelector('#full.open'); await p11.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    await p11.evaluate(() => { A.loop = true; const m = meta[cur] || (meta[cur] = {}); m.k = ['#111111', '#222222', '#333333']; m.s = 'rings'; m.z = 'bars'; m.z2 = 'stars'; m.fx = 'slow'; sv(); skin(true); fill(by[cur]); showCustTab('Disco'); $('#cust').classList.add('open'); if ($('#toast')) $('#toast').classList.remove('on'); });
    await p11.waitForTimeout(200);
    await p11.click('#psCols'); await p11.waitForTimeout(150);
    const cc2 = await p11.evaluate(() => { const m = meta[cur] || {}; const other = tracks.find(t => t.id !== cur); const mo = (meta[other.id] || {}); return { k: m.k, s: m.s, z: m.z, z2: m.z2, fx: m.fx, k0: document.querySelector('#k0').value, k1: document.querySelector('#k1').value, otherK: mo.k, otherS: mo.s, tg1: $('#full').style.getPropertyValue('--tg1'), exp: titleColors(cols(by[cur]), m)[0] }; });
    assert.deepStrictEqual(cc2.k, ['#ff3366', '#22d3ee', '#facc15']); assert.strictEqual(cc2.s, 'rings'); assert.strictEqual(cc2.z, 'bars'); assert.strictEqual(cc2.z2, 'stars'); assert.strictEqual(cc2.fx, 'slow');
    assert.strictEqual(cc2.k0, '#ff3366'); assert.strictEqual(cc2.k1, '#22d3ee'); assert.deepStrictEqual(cc2.otherK, ['#ff3366', '#22d3ee', '#facc15']); assert.strictEqual(cc2.otherS, 'neon');
    assert.strictEqual(cc2.tg1, cc2.exp, 'El título no tomó los colores pegados');
    assert.strictEqual(errs11.length, 0, 'Errores copiar colores: ' + errs11.join(' | '));
    pass('Copiar colores: guarda solo la paleta (3 colores) y al pegarla cambia el título y los efectos sin tocar forma ni ajustes');
    await ctx11.close();

    // 15c) Importación más fácil: modos (canciones / estilos) y buscador
    const wv12 = makeWavBuf(8);
    const src12 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const ps12 = await src12.newPage(); const errs12 = []; ps12.on('pageerror', e => errs12.push(e.message));
    await ps12.goto(base, { waitUntil: 'load' }); await ps12.waitForSelector('.tab[data-v="songs"]'); await waitReady(ps12);
    await ps12.setInputFiles('#file', ['alfa.wav', 'beta.wav'].map(n => ({ name: n, mimeType: 'audio/wav', buffer: wv12 })));
    await ps12.waitForFunction(() => tracks.length === 2);
    await ps12.evaluate(() => { const [a, b] = tracks.map(t => t.id); meta[a] = { n: 'Alfa copia', ar: 'Grupo Uno', al: 'Álbum Uno', k: ['#ff3366', '#22d3ee', '#facc15'], s: 'neon', z: 'bars', z2: 'stars', fx: 'slow' }; meta[b] = { n: 'Beta copia', ar: 'Grupo Dos', al: 'Álbum Dos', k: ['#111111', '#222222', '#333333'], s: 'rings', z: 'mirror' }; lists['Mix'] = [a, b]; sv(); saveMetaNow(); });
    const [dl12] = await Promise.all([ps12.waitForEvent('download'), ps12.evaluate(() => exportAll())]);
    const bk12 = path.join(tmp, 'modos.mmbk'); await dl12.saveAs(bk12); await src12.close();
    const tgt12 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pt12 = await tgt12.newPage(); pt12.on('pageerror', e => errs12.push(e.message)); pt12.on('console', m => { if (m.type() === 'error') errs12.push('console: ' + m.text()); });
    await pt12.goto(base, { waitUntil: 'load' }); await pt12.waitForSelector('.tab[data-v="songs"]'); await waitReady(pt12);
    await pt12.setInputFiles('#file', { name: 'alfa.wav', mimeType: 'audio/wav', buffer: wv12 }); await pt12.waitForFunction(() => tracks.length === 1);
    await pt12.evaluate(() => { const t = tracks[0]; meta[t.id] = { n: 'Alfa mía', k: ['#000000', '#444444', '#888888'], s: 'vinyl', z: 'wave' }; sv(); saveMetaNow(); });
    await pt12.waitForTimeout(300);
    const openImp12 = async () => { await pt12.click('.tab[data-v="set"]'); await pt12.waitForSelector('#imf', { state: 'attached' }); await pt12.setInputFiles('#imf', bk12); await pt12.waitForSelector('#impBack:not([hidden])'); await pt12.waitForTimeout(150); };
    await openImp12();
    const d12 = await pt12.evaluate(() => ({ modes: [...document.querySelectorAll('.imp-mode')].map(b => b.dataset.mode), on: document.querySelector('.imp-mode.on').dataset.mode, hasQ: !!document.querySelector('#impQ'), hint: document.querySelector('#impModeHint').textContent, groups: document.querySelectorAll('#impTracks .imp-g').length }));
    assert.deepStrictEqual(d12.modes, ['todo', 'songs', 'styles']); assert.strictEqual(d12.on, 'todo'); assert(d12.hasQ); assert(/Si ya tienes una canción/.test(d12.hint)); assert.strictEqual(d12.groups, 2);
    await pt12.fill('#impQ', 'beta'); await pt12.waitForTimeout(120);
    const srch = await pt12.evaluate(() => ({ groups: [...document.querySelectorAll('#impTracks .imp-gn')].map(e => e.textContent), rows: [...document.querySelectorAll('#impTracks .imp-t')].map(e => e.textContent) }));
    assert.deepStrictEqual(srch.groups, ['Álbum Dos']); assert.deepStrictEqual(srch.rows, ['Beta copia']);
    await pt12.fill('#impQ', ''); await pt12.waitForTimeout(120);
    assert.strictEqual(await pt12.evaluate(() => document.querySelectorAll('#impTracks .imp-g').length), 2);
    await pt12.click('.imp-mode[data-mode="styles"]'); await pt12.waitForTimeout(200);
    const st12 = await pt12.evaluate(() => ({ on: document.querySelector('.imp-mode.on').dataset.mode, groups: [...document.querySelectorAll('#impTracks .imp-gn')].map(e => e.textContent), rows: [...document.querySelectorAll('#impTracks .imp-t')].map(e => e.textContent), newHidden: document.querySelector('[data-imp="new"]').hidden, extras: !!document.querySelector('#impExtras'), videos: !!document.querySelector('#impList input[data-v]'), sum: document.querySelector('#impSum').textContent, listSub: document.querySelector('[data-lc="Mix"]').textContent }));
    assert.strictEqual(st12.on, 'styles'); assert.deepStrictEqual(st12.groups, ['Álbum Uno']); assert.deepStrictEqual(st12.rows, ['Alfa copia']); assert.strictEqual(st12.newHidden, true); assert(st12.extras); assert.strictEqual(st12.videos, false);
    assert.strictEqual(st12.sum, '1 estilo, 1 lista'); assert(/^1 de 2 canciones/.test(st12.listSub));
    const nav12a = pt12.waitForNavigation({ waitUntil: 'load', timeout: 20000 });
    await pt12.click('#impOk'); await nav12a;
    await pt12.waitForFunction(() => tracks.length === 1, null, { timeout: 15000 });
    const afterStyles = await pt12.evaluate(() => { const t = tracks[0], m = meta[t.id] || {}; return { n: tracks.length, mn: m.n, k: m.k, s: m.s, z: m.z, z2: m.z2, fx: m.fx, mix: (lists['Mix'] || []).length }; });
    assert.strictEqual(afterStyles.n, 1); assert.strictEqual(afterStyles.mn, 'Alfa copia'); assert.deepStrictEqual(afterStyles.k, ['#ff3366', '#22d3ee', '#facc15']); assert.strictEqual(afterStyles.s, 'neon'); assert.strictEqual(afterStyles.z, 'bars'); assert.strictEqual(afterStyles.z2, 'stars'); assert.strictEqual(afterStyles.fx, 'slow'); assert.strictEqual(afterStyles.mix, 1);
    await openImp12();
    await pt12.click('.imp-mode[data-mode="songs"]'); await pt12.waitForTimeout(200);
    const sg12 = await pt12.evaluate(() => ({ on: document.querySelector('.imp-mode.on').dataset.mode, groups: [...document.querySelectorAll('#impTracks .imp-gn')].map(e => e.textContent), rows: [...document.querySelectorAll('#impTracks .imp-t')].map(e => e.textContent), extras: !!document.querySelector('#impExtras'), sum: document.querySelector('#impSum').textContent, hint: document.querySelector('#impModeHint').textContent }));
    assert.strictEqual(sg12.on, 'songs'); assert.deepStrictEqual(sg12.groups, ['Álbum Dos']); assert.deepStrictEqual(sg12.rows, ['Beta copia']); assert.strictEqual(sg12.extras, false); assert.strictEqual(sg12.sum, '1 canción (solo audio), 1 lista'); assert(/Solo se añaden los archivos de audio/.test(sg12.hint));
    const nav12b = pt12.waitForNavigation({ waitUntil: 'load', timeout: 20000 });
    await pt12.click('#impOk'); await nav12b;
    await pt12.waitForFunction(() => tracks.length === 2, null, { timeout: 15000 });
    const afterSongs = await pt12.evaluate(() => { const t = tracks.find(x => x.name === 'beta'); if (!t) return { found: false, names: tracks.map(x => x.name) }; const m = meta[t.id] || {}; return { found: true, mn: m.n || '', k: m.k || null, z: m.z || '', s: m.s || '', n: tracks.length, mix: (lists['Mix'] || []).length }; });
    assert(afterSongs.found, 'No se añadió la canción beta: ' + JSON.stringify(afterSongs)); assert.strictEqual(afterSongs.mn, ''); assert.strictEqual(afterSongs.k, null); assert.strictEqual(afterSongs.z, ''); assert.strictEqual(afterSongs.s, ''); assert.strictEqual(afterSongs.n, 2); assert.strictEqual(afterSongs.mix, 2);
    assert.strictEqual(errs12.length, 0, 'Errores modos importación: ' + errs12.join(' | '));
    pass('Importación por modos: solo estilos copia la personalización sin añadir música; solo canciones añade audio sin estilos; buscador y selección por álbum funcionan');
    await tgt12.close();

    // 16) Pestaña Acerca de: créditos, propósito y ayuda
    const mctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const pa = await mctx2.newPage(); const errsa = []; pa.on('pageerror', e => errsa.push(e.message)); pa.on('console', m => { if (m.type() === 'error') errsa.push('console: ' + m.text()); });
    await pa.goto(base + 'index.html?tab=about', { waitUntil: 'load' }); await pa.waitForSelector('.tab[data-v="about"].on'); await waitReady(pa);
    const about = await pa.evaluate(() => ({ view, tabs: document.querySelectorAll('.tab').length, tabOn: document.querySelector('.tab.on').dataset.v, hero: document.querySelector('.ab-hero') ? document.querySelector('.ab-hero').textContent.replace(/\s+/g, ' ') : '', faqs: document.querySelectorAll('.ab-faq').length, hasSettings: !!document.querySelector('#abSet'), hasSongs: !!document.querySelector('#abSongs'), gh: (document.querySelector('.ab a[href*="github.com"]') || {}).href || '', overflow: document.documentElement.scrollWidth <= innerWidth + 2, fine: (document.querySelector('.ab-fine') || {}).textContent || '', author: typeof APP_AUTHOR !== 'undefined' && APP_AUTHOR, comm: typeof APP_COMMUNITY !== 'undefined' && APP_COMMUNITY, icons: document.querySelectorAll('.ab svg.ic').length }));
    assert.strictEqual(about.view, 'about'); assert.strictEqual(about.tabs, 8); assert.strictEqual(about.tabOn, 'about');
    assert(/Creado por David/.test(about.hero) && /POR DFCC/.test(about.hero)); assert(about.faqs >= 16); assert(about.hasSettings && about.hasSongs);
    assert(about.gh.includes('github.com/davidf-ai/mi-musica')); assert(about.overflow); assert.strictEqual(about.author, 'David'); assert.strictEqual(about.comm, 'DFCC');
    assert(/Versión v35/.test(about.fine)); assert(about.icons >= 5);
    const helpTxt = await pa.textContent('#main');
    assert(/Videos que se traban/.test(helpTxt) && /Copiar colores/.test(helpTxt), 'La ayuda no menciona videos o copiar colores');
    assert(/Estilos \(solo personalización/.test(helpTxt) && /buscador/.test(helpTxt), 'La ayuda no explica los modos de importación');
    await pa.locator('.ab-faq summary').first().click();
    assert(await pa.locator('.ab-faq').first().evaluate(d => d.open));
    assert(/Añadir música y videos/.test(await pa.textContent('.ab-faq')));
    await pa.click('#abSet'); await pa.waitForFunction(() => view === 'set' && !!document.querySelector('#goAbout'));
    const goTxt = await pa.evaluate(() => document.querySelector('#goAbout').textContent.replace(/\s+/g, ' '));
    assert(/Creado por David/.test(goTxt) && /POR DFCC/.test(goTxt));
    await pa.click('#goAbout'); await pa.waitForFunction(() => view === 'about' && document.querySelectorAll('.ab-faq').length >= 16);
    const tabVis = await pa.evaluate(() => { const b = document.querySelector('.tab[data-v="about"]').getBoundingClientRect(); return b.left >= -1 && b.right <= innerWidth + 1; });
    assert(tabVis, 'La pestaña Acerca de no quedó visible en la barra');
    await pa.click('#abSongs'); await pa.waitForFunction(() => view === 'songs');
    await pa.click('.tab[data-v="about"]'); await pa.waitForFunction(() => view === 'about' && document.querySelectorAll('.ab-faq').length >= 16);
    assert(/Propósito de la app/.test(await pa.textContent('#main'))); assert(/Comunidad/.test(await pa.textContent('#main')));
    assert.strictEqual(errsa.length, 0, 'Errores acerca de: ' + errsa.join(' | '));
    pass('Pestaña Acerca de: créditos Creado por David / POR DFCC, propósito, ayuda completa y navegación sin desbordes en móvil');
    await mctx2.close();

    // 17) Auditoría de todos los estilos, efectos, reproductores, looks y temas
    const ctx8 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p8 = await ctx8.newPage(); const errs8 = []; p8.on('pageerror', e => errs8.push(e.message)); p8.on('console', m => { if (m.type() === 'error') errs8.push('console: ' + m.text()); });
    await p8.goto(base, { waitUntil: 'load' }); await p8.waitForSelector('.tab[data-v="songs"]'); await waitReady(p8);
    await p8.setInputFiles('#file', longWavPath); await p8.waitForSelector('.card');
    await p8.click('.card'); await p8.waitForFunction(() => !A.paused, null, { timeout: 8000 });
    const audit = await p8.evaluate(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms)); A.loop = true;
      const id = tracks[0].id, m = meta[id] || (meta[id] = {});
      const lists = { styles: [...document.querySelectorAll('#cs option')].map(o => o.value), z: [...document.querySelectorAll('#cz option')].map(o => o.value), z2: [...document.querySelectorAll('#z2 option')].map(o => o.value), be: [...document.querySelectorAll('#ce option')].map(o => o.value), pl: [...document.querySelectorAll('#pl option')].map(o => o.value), fx: [...document.querySelectorAll('#cx option')].map(o => o.value), looks: Object.keys(LOOKS), themes: ['', ...Object.keys(THEMES)] };
      const errs = [];
      for (const s of lists.styles) { try { m.s = s; skin(false); buildPl2(by[id], m); await sleep(25); } catch (e) { errs.push('style ' + s + ': ' + e.message); } }
      for (const v of lists.z) { try { m.z = v; skin(false); await sleep(50); } catch (e) { errs.push('z ' + v + ': ' + e.message); } }
      for (const v of lists.z2) { try { m.z2 = v; skin(false); await sleep(50); } catch (e) { errs.push('z2 ' + v + ': ' + e.message); } }
      for (const v of lists.be) { try { m.be = v; skin(false); await sleep(40); } catch (e) { errs.push('be ' + v + ': ' + e.message); } }
      for (const v of lists.pl) { try { m.pl = v; skin(false); buildPl2(by[id], m); await sleep(25); } catch (e) { errs.push('pl ' + v + ': ' + e.message); } }
      for (const v of lists.fx) { try { m.fx = v; skin(false); await sleep(20); } catch (e) { errs.push('fx ' + v + ': ' + e.message); } }
      for (const n of lists.looks) { try { applyLook(id, n); skin(true); await sleep(30); } catch (e) { errs.push('look ' + n + ': ' + e.message); } }
      for (const th of lists.themes) { try { localStorage.setItem('mm-th', th); applyUI(); tc(); await sleep(20); const cs = getComputedStyle(document.documentElement); if (!cs.getPropertyValue('--ac').trim()) errs.push('theme ' + th + ' sin --ac'); } catch (e) { errs.push('theme ' + th + ': ' + e.message); } }
      localStorage.setItem('mm-th', ''); applyUI(); A.loop = false;
      m.k = ['#ffffff', '#dddddd', '#bbbbbb']; m.a = 1; skin(false); const ink = getComputedStyle(document.querySelector('#add')).color; m.a = ''; delete m.k; skin(false);
      return { ink, errs, counts: { styles: lists.styles.length, z: lists.z.length, z2: lists.z2.length, be: lists.be.length, pl: lists.pl.length, fx: lists.fx.length, themes: lists.themes.length - 1, looks: lists.looks.length }, gridCards: document.querySelectorAll('#csGrid .fx-card, #zGrid .fx-card, #z2Grid .fx-card, #beGrid .fx-card, #plGrid .fx-card').length, fxPerf: document.querySelectorAll('#z2Grid .fx-perf').length };
    });
    assert.strictEqual(audit.errs.length, 0, 'Auditoría errores: ' + audit.errs.join(' | '));
    assert(audit.counts.styles >= 14 && audit.counts.fx >= 46 && audit.counts.themes >= 8 && audit.counts.looks >= 39);
    assert(audit.counts.z >= 11 && audit.counts.z2 >= 20 && audit.counts.be >= 10, 'Faltan efectos visuales: ' + JSON.stringify(audit.counts));
    assert(audit.gridCards >= 53); assert(audit.fxPerf >= 17);
    assert.notStrictEqual(audit.ink, 'rgb(255, 255, 255)');
    assert.strictEqual(errs8.length, 0, 'Errores auditoría: ' + errs8.join(' | '));
    pass('Contraste automático: con acento blanco los botones usan texto oscuro visible');
    const icons = await p8.evaluate(() => {
      const textIcons = ['#pp', '#mpp', '#next', '#prev', '#shuf', '#rep', '#fav', '#mfv', '#fclose', '#fmore', '#fq', '#mnx', '#flk'].filter(s => { const e = document.querySelector(s); return !e || e.textContent.trim() !== ''; });
      const bare = [...document.querySelectorAll('.ib')].filter(b => !b.querySelector('svg.ic')).map(b => b.id || b.getAttribute('aria-label'));
      const emptySvg = [...document.querySelectorAll('svg.ic')].filter(s => s.childElementCount === 0).length;
      return { fn: typeof ic === 'function', tabs: document.querySelectorAll('.tab svg.ic').length, textIcons, bare, emptySvg, exp: !!document.querySelector('#exp svg.ic'), pp: !!document.querySelector('#pp svg.ic.fl') };
    });
    assert(icons.fn); assert.strictEqual(icons.tabs, 8); assert.deepStrictEqual(icons.textIcons, []); assert.deepStrictEqual(icons.bare, []); assert.strictEqual(icons.emptySvg, 0); assert(icons.exp); assert(icons.pp);
    await p8.click('#rep'); await p8.click('#rep');
    assert(await p8.evaluate(() => !!document.querySelector('#rep svg.ic-repeat-1')), 'El icono de repetir una canción no cambió');
    await p8.click('#rep');
    assert(await p8.evaluate(() => !!document.querySelector('#rep svg.ic-repeat')), 'El icono de repetir no volvió al estado normal');
    pass('Iconos vectoriales: todos los botones tienen icono, las 8 pestañas también y repetir cambia de icono');
    pass('Auditoría completa: ' + audit.counts.styles + ' estilos, ' + audit.counts.fx + ' efectos de audio, ' + audit.counts.z + ' de sonido, ' + audit.counts.z2 + ' de pantalla, ' + audit.counts.be + ' al ritmo, ' + audit.counts.pl + ' reproductores, ' + audit.counts.themes + ' temas y ' + audit.counts.looks + ' looks sin errores');
    await ctx8.close();

    await ctx.close();
    assert.strictEqual(errors.length, 0, 'Errores inesperados: ' + errors.join(' | '));
    console.log('\nTODAS LAS PRUEBAS PASARON');
  } finally {
    await browser.close();
    server.close();
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
  }
})().catch(e => { console.error('\nFALLO:', e && e.stack || e); process.exitCode = 1; });
