// Offline test of the satellite snow map: the shared code in the page's <script id="reel-data"> block, the data build that makes the
// map twice a day (build/build.mjs), and the page reading it, against stand-in NASA GIBS tiles (fixtures/gibs.js). The build's tiles
// must match a composite worked out here independently and read back by Pillow. The page must draw the same tiles from the build's copy
// as from GIBS directly, without asking GIBS; past the state line, and when the copy is missing, too old, of another version, unreadable
// or short a tile, it asks GIBS itself. Since Rev 1 the spot card has no Snow row, so a click asks GIBS nothing.
// Runs in Colorado time, like the build. SITE defaults to the repository root (this folder's parent). Needs Playwright and Python with Pillow.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const {execFileSync} = require('child_process');
const {make, service} = require('./fixtures/services.js');
const gibs = require('./fixtures/gibs.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }
const H = 36e5, DAY = 864e5;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dt = s => `${MON[+s.slice(5, 7) - 1]} ${+s.slice(8, 10)}`;

// a fetch answering from the stand-in services, GIBS included, and from a folder standing in for the published site; logs requests
function fakeFetch(respond, siteDir, log) {
  return async (url, init) => {
    log.push({url, ua: init && init.headers && init.headers['User-Agent']});
    let status = 404, buf = Buffer.from('{}');
    if (url.startsWith('https://site.test/')) {
      const f = siteDir && path.join(siteDir, url.slice('https://site.test/'.length));
      if (f && fs.existsSync(f)) { status = 200; buf = fs.readFileSync(f); }
    } else {
      const a = respond(url, init && init.body);
      if (a) { status = a.status; buf = a.bin ? Buffer.from(a.bin) : Buffer.from(JSON.stringify(a.body)); }
    }
    return {ok: status >= 200 && status < 300, status, json: async () => JSON.parse(buf.toString('utf8')),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
}
const gibsAsked = log => log.filter(x => service(x.url) === 'gibs').length;

// the composite worked out independently from the stand-in tiles: per pixel the first clear look, newest day first (today's image is
// still blank) and NOAA-20 before NOAA-21 on a day. Returns the snow values followed by the looks they came from, as the build stores them.
function reference(key, {skipSat} = {}) {
  const [z, x, y] = key.split('/').map(Number), val = Buffer.alloc(65536, 255), from = Buffer.alloc(65536, 255), looks = [];
  for (let d = 1; d < 6; d++) for (let s = 0; s < 2; s++) if (s !== skipSat) looks.push([d * 2 + s, s, gibs.indexes(s, d, z, x, y)]);
  for (let i = 0; i < 65536; i++) for (const [k, s, idx] of looks) { const c = gibs.classOf(s, idx[i]); if (c !== 255) { val[i] = c; from[i] = k; break; } }
  return Buffer.concat([val, from]);
}
// PNG files decoded by Pillow, not by Reel Estate's own code: "mode width height sha256-of-pixels" each
const pillow = files => execFileSync('python3', ['-c', 'import sys,hashlib\nfrom PIL import Image\nfor f in sys.argv[1:]:\n  im = Image.open(f)\n  print(im.mode, im.size[0], im.size[1], hashlib.sha256(im.tobytes()).hexdigest())', ...files], {encoding: 'utf8'}).trim().split('\n');

// the map stand-in, as in prebuilt.test.js, except that it keeps the tile protocols the page adds so the test can call them
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.vis = {}; this.qrf = []; this.style = o.style;
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      for (const l of o.style.layers) this.vis[l.id] = (l.layout && l.layout.visibility) || 'visible';
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty(id, p, v) { if (p === 'visibility') this.vis[id] = v; } setPaintProperty() {}
    getLayoutProperty(id, p) { return p === 'visibility' ? this.vis[id] : undefined; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol(name, fn) { (window.__proto = window.__proto || {})[name] = fn; }};
})();`;

(async () => {
  const {run, loadReelData, snowSlot, grayPng, SNOW_HOURS} = await import(path.join(SITE, 'build', 'build.mjs'));
  const RD = loadReelData(HTML);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-snow-'));
  const NOW = Date.parse('2026-12-04T19:30:00-07:00');   // 02:30 UTC on December 5
  const gibsUrl = (s, date, key) => { const [z, x, y] = key.split('/'); return RD.gibsUrl(RD.SNOWSATS[s][0], date, z, x, y); };

  await test('shared code: PNG decoding, GIBS classes found by color, blank days and other files left out', async () => {
    const respond = make(NOW, {gibs: true});
    for (const s of [0, 1]) for (const [d, date] of [[1, '2026-12-04'], [3, '2026-12-02']]) {
      const t = await RD.snowClasses(respond(gibsUrl(s, date, '8/52/96')).bin), idx = gibs.indexes(s, d, 8, 52, 96);
      ok(t && t.length === 65536 && t.every((v, i) => v === gibs.classOf(s, idx[i])), `satellite ${s}, day ${d}`);
      ok(t.includes(200) && t.includes(255) && t.includes(0) && t.some(v => v > 0 && v <= 100), `satellite ${s}: water, cloud, bare ground and snow`);
    }
    ok(await RD.snowClasses(respond(gibsUrl(0, '2026-12-05', '8/52/96')).bin) === null, 'today: GIBS sends a blank image');
    ok(await RD.snowClasses(Buffer.from('<html>Not found</html>')) === null, 'not a PNG');
    ok(await RD.snowClasses(grayPng(256, 256, new Uint8Array(65536).fill(7))) === null, 'a grayscale PNG is not a GIBS tile');
    // the build's encoder, the shared decoder and Pillow agree, over a pattern that makes the encoder pick several filters
    const px = new Uint8Array(256 * 512);
    for (let i = 0; i < px.length; i++) px[i] = i < 65536 ? ((i & 255) * 3 + (i >> 8) * 5) % 101 : (i >> 13) % 3 === 0 ? 255 : (i >> 9) % 12;
    const f = path.join(tmp, 'gray.png');
    fs.writeFileSync(f, grayPng(256, 512, px));
    const back = await RD.png8(fs.readFileSync(f));
    ok(back && back.ct === 0 && back.w === 256 && back.h === 512 && Buffer.from(back.px).equals(Buffer.from(px)), 'round trip');
    ok(pillow([f])[0] === `L 256 512 ${sha(px)}`, 'Pillow: ' + pillow([f])[0]);
  });

  await test('shared code: the latest clear look wins, newest day first and NOAA-20 first on a day; asking stops once every pixel is clear', async () => {
    const N = 65536, mk = fn => { const a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = fn(i); return a; };
    const looks = {2: mk(i => i % 4 === 0 ? 40 : 255), 3: mk(i => i % 4 === 0 ? 90 : i % 4 === 1 ? 200 : 255), 4: mk(i => i % 4 === 2 ? 0 : 255), 5: mk(() => 255)};
    const asked = [], t = await RD.snowTile(async k => { asked.push(k); return looks[k] || null; });
    ok([...t.val.slice(0, 4), ...t.from.slice(0, 4)].join() === '40,200,0,255,2,3,4,255', [...t.val.slice(0, 4), ...t.from.slice(0, 4)].join());
    ok(asked.join() === '0,1,2,3,4,5,6,7,8,9,10,11', 'a pixel cloudy every time keeps it asking through all 6 days: ' + asked.join());
    const asked2 = [];
    await RD.snowTile(async k => { asked2.push(k); return k === 1 ? mk(() => 30) : null; });
    ok(asked2.join() === '0,1', 'every pixel clear on the first day: ' + asked2.join());
    ok(await RD.snowTile(async () => null) === null, 'nothing arrived');
    ok(JSON.stringify(RD.snowLook(7, ['a', 'b', 'c', 'd'], ['NOAA-20', 'NOAA-21'])) === '{"date":"d","sat":"NOAA-21"}', 'look 7');
    ok(RD.snowDays(NOW).join() === '2026-12-05,2026-12-04,2026-12-03,2026-12-02,2026-12-01,2026-11-30', RD.snowDays(NOW).join());
    const list = RD.snowTileList(), by = {};
    for (const k of list) by[k.split('/')[0]] = (by[k.split('/')[0]] || 0) + 1;
    ok(list.length === 49 && JSON.stringify(by) === '{"3":2,"4":2,"5":2,"6":4,"7":9,"8":30}' && list.includes('8/52/96') && list.includes('3/1/2'), JSON.stringify(by));
    ok(RD.SNOWSATS.map(s => s[0]).join() === 'VIIRS_NOAA20_NDSI_Snow_Cover,VIIRS_NOAA21_NDSI_Snow_Cover', 'NOAA-21 instead of Terra');
  });

  await test('schedule: the snow map is due on the first run after 5 am and after 7 pm in Colorado, winter and summer', async () => {
    const slot = s => new Date(snowSlot(Date.parse(s))).toISOString();
    ok(slot('2026-12-05T04:59:00-07:00') === '2026-12-05T02:00:00.000Z' && slot('2026-12-05T05:00:00-07:00') === '2026-12-05T12:00:00.000Z', 'morning');
    ok(slot('2026-12-05T18:59:00-07:00') === '2026-12-05T12:00:00.000Z' && slot('2026-12-05T19:17:00-07:00') === '2026-12-06T02:00:00.000Z', 'evening');
    ok(slot('2026-07-05T05:10:00-06:00') === '2026-07-05T11:00:00.000Z' && slot('2026-07-05T21:00:00-06:00') === '2026-07-06T01:00:00.000Z', 'July');
    ok(SNOW_HOURS.join() === '5,19', SNOW_HOURS.join());
  });

  let sites = 0, outs = 0;
  const siteOf = dir => { const s = path.join(tmp, `site-${++sites}`); fs.mkdirSync(s, {recursive: true}); fs.cpSync(dir, path.join(s, 'data'), {recursive: true}); return s; };
  async function build(now, {site = null, down, daily = false} = {}) {
    const out = path.join(tmp, `out-${++outs}`), log = [];
    const st = await run({out, site: 'https://site.test/', now, daily, html: HTML, fetchFn: fakeFetch(make(now, {gibs: true, down}), site, log), log: () => {}, quiet: true, retryMs: 0});
    const man = fs.existsSync(path.join(out, 'snow.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'snow.json'), 'utf8')) : null;
    return {st: st.snow, out, log, man, tiles: man ? man.tiles.map(k => path.join(out, 'snow', man.id, `${k}.png`)) : []};
  }
  const tileOf = (b, key) => b.tiles[b.man.tiles.indexOf(key)];

  let first, pub1;
  await test('build, first evening run: 49 tiles, each matching the composite worked out here, read back by Pillow', async () => {
    first = await build(NOW);
    const {st, man, tiles, log} = first;
    ok(st.state === 'built' && st.n === 49 && st.kb > 0, JSON.stringify(st));
    ok(man.v === 1 && man.built === new Date(NOW).toISOString() && man.id === '20261205023000' && man.days.join() === RD.snowDays(NOW).join() &&
      man.sats.join() === 'NOAA-20,NOAA-21' && man.newest === '2026-12-04' && man.partial === false && man.tiles.join() === RD.snowTileList().join(), JSON.stringify({...man, tiles: man.tiles.length}));
    const got = pillow(tiles);
    man.tiles.forEach((k, i) => ok(got[i] === `L 256 512 ${sha(reference(k))}`, `tile ${k}: ${got[i]}`));
    const asked = log.filter(x => service(x.url) === 'gibs');
    ok(asked.length > 49 && asked.length <= 49 * 12 && asked.every(x => /^ReelEstate-data-build/.test(x.ua)) && !asked.some(x => /MODIS_Terra/.test(x.url)), `${asked.length} GIBS requests`);
    ok(JSON.parse(fs.readFileSync(path.join(first.out, 'status.json'), 'utf8')).sets.snow.state === 'built', 'status.json');
    pub1 = siteOf(first.out);
  });

  await test('build, an hour later: the map is copied from the site byte for byte, without asking GIBS', async () => {
    const b = await build(NOW + H, {site: pub1});
    ok(b.st.state === 'current' && b.st.built === first.man.built && b.st.n === 49, JSON.stringify(b.st));
    ok(fs.readFileSync(path.join(b.out, 'snow.json'), 'utf8') === fs.readFileSync(path.join(first.out, 'snow.json'), 'utf8'), 'snow.json');
    ok(b.tiles.length === 49 && b.tiles.every((f, i) => fs.readFileSync(f).equals(fs.readFileSync(first.tiles[i]))), 'tiles');
    ok(!gibsAsked(b.log), `${gibsAsked(b.log)} GIBS requests`);
  });

  await test('build, the next day: rebuilt after 5 am and after 7 pm, copied in between, and rebuilt when started by hand', async () => {
    const b1 = await build(Date.parse('2026-12-05T05:17:00-07:00'), {site: pub1});
    ok(b1.st.state === 'built' && b1.man.id === '20261205121700' && b1.man.days[0] === '2026-12-05' && gibsAsked(b1.log) > 0, JSON.stringify(b1.st));
    const pub2 = siteOf(b1.out);
    const b2 = await build(Date.parse('2026-12-05T16:30:00-07:00'), {site: pub2});
    ok(b2.st.state === 'current' && b2.man.id === b1.man.id && !gibsAsked(b2.log), JSON.stringify(b2.st));
    const b3 = await build(Date.parse('2026-12-05T19:17:00-07:00'), {site: pub2});
    ok(b3.st.state === 'built' && b3.man.days[0] === '2026-12-06' && b3.man.newest === '2026-12-05', JSON.stringify(b3.st) + ' ' + b3.man.days.join());
    ok(pillow([tileOf(b3, '8/52/96')])[0] === `L 256 512 ${sha(reference('8/52/96'))}`, 'a tile of the evening map');
    const b4 = await build(NOW + H, {site: pub1, daily: true});
    ok(b4.st.state === 'built' && gibsAsked(b4.log) > 0, JSON.stringify(b4.st));
  });

  await test('build, GIBS down when the map is due: the published map is kept with its own time; with none published, none is written', async () => {
    const t = Date.parse('2026-12-05T05:17:00-07:00');
    const b = await build(t, {site: pub1, down: {gibs: true}});
    ok(b.st.state === 'kept' && b.st.built === first.man.built && b.man.id === first.man.id && /GIBS did not answer/.test(b.st.note), JSON.stringify(b.st));
    ok(b.tiles.length === 49 && b.tiles.every((f, i) => fs.readFileSync(f).equals(fs.readFileSync(first.tiles[i]))), 'tiles copied');
    ok(gibsAsked(b.log) < 60, `gave up after ${gibsAsked(b.log)} GIBS requests`);
    const e = await build(t, {down: {gibs: true}});
    ok(e.st.state === 'missing' && !e.man && !fs.existsSync(path.join(e.out, 'snow')), JSON.stringify(e.st));
  });

  await test('build, some images failing: a complete map from the last 12 hours is kept, otherwise the partial map goes out', async () => {
    const b = await build(Date.parse('2026-12-05T05:17:00-07:00'), {site: pub1, down: {gibs21: true}});
    ok(b.st.state === 'kept' && b.st.built === first.man.built && /satellite images did not load/.test(b.st.note), JSON.stringify(b.st));
    const late = Date.parse('2026-12-05T19:17:00-07:00');
    const b2 = await build(late, {site: pub1, down: {gibs21: true}});
    ok(b2.st.state === 'partial' && b2.man.partial === true && b2.man.tiles.length === 49 && /satellite images did not load/.test(b2.st.note), JSON.stringify(b2.st));
    ok(pillow([tileOf(b2, '8/52/96')])[0] === `L 256 512 ${sha(reference('8/52/96', {skipSat: 1}))}`, 'NOAA-20 alone');
    const b2b = await build(late + H, {site: siteOf(b2.out)});
    ok(b2b.st.state === 'built' && b2b.man.partial === false, 'a partial map is tried again on the next run: ' + JSON.stringify(b2b.st));
    const b3 = await build(late, {down: {gibsTile: '8/52/96'}});
    ok(b3.st.state === 'partial' && b3.man.tiles.length === 48 && !b3.man.tiles.includes('8/52/96') && /; 1 tile left out/.test(b3.st.note), JSON.stringify(b3.st));
  });

  await test('build: a published map short a tile is rebuilt rather than copied short, and one from another format version is ignored', async () => {
    const s = siteOf(first.out);
    fs.rmSync(path.join(s, 'data', 'snow', first.man.id, '8', '52', '96.png'));
    const b = await build(NOW + H, {site: s});
    ok(b.st.state === 'built' && b.man.tiles.length === 49 && b.man.id !== first.man.id, JSON.stringify(b.st));
    ok(fs.readdirSync(path.join(b.out, 'snow')).join() === b.man.id, 'left over: ' + fs.readdirSync(path.join(b.out, 'snow')).join());
    const s2 = siteOf(first.out), f = path.join(s2, 'data', 'snow.json');
    fs.writeFileSync(f, JSON.stringify({...JSON.parse(fs.readFileSync(f, 'utf8')), v: 99}));
    const b2 = await build(NOW + H, {site: s2});
    ok(b2.st.state === 'built', JSON.stringify(b2.st));
  });

  // ---------- the page ----------
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  // a build from the last half hour on today's UTC date, so the page's own days match the copy's
  const now = Date.now(), at = Math.max(now - 30 * 60e3, Math.floor(now / DAY) * DAY + 60e3);
  const data = (await build(at)).out, man = JSON.parse(fs.readFileSync(path.join(data, 'snow.json'), 'utf8'));
  async function open({dir = data, tweak} = {}) {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver'});
    await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.8, 40.62], z: 8}})));
    const page = await ctx.newPage(), respond = make(Date.now(), {gibs: true});
    const log = {gibs: [], files: [], errors: []};
    page.on('pageerror', e => log.errors.push(String(e)));
    await page.route('**/*', async route => {
      const u = route.request().url();
      if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: HTML});
      if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
      if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
      let m;
      if ((m = /^https:\/\/reel\.test\/data\/(.+)$/.exec(u))) {
        log.files.push(m[1]);
        const f = dir && path.join(dir, m[1]);
        if (!f || !fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
        let body = fs.readFileSync(f);
        if (tweak && m[1] === 'snow.json') body = Buffer.from(tweak(body.toString('utf8')));
        return route.fulfill({contentType: m[1].endsWith('.png') ? 'image/png' : 'application/json', body});
      }
      if (service(u) === 'gibs') log.gibs.push(u);
      const a = respond(u, route.request().postData());
      if (a) return route.fulfill({status: a.status, contentType: a.bin ? 'image/png' : 'application/json', body: a.bin ? Buffer.from(a.bin) : JSON.stringify(a.body)});
      return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
    });
    await page.goto('https://reel.test/');
    await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10 && window.__proto && window.__proto.cbsnow);
    return {ctx, page, log};
  }
  // what the layer's tile protocol hands MapLibre for a tile, as a hash of the PNG
  const tile = (page, key) => page.evaluate(async key => {
    const r = await window.__proto.cbsnow({url: `cbsnow://${key}`}, new AbortController());
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', r.data))].map(b => b.toString(16).padStart(2, '0')).join('');
  }, key);

  await test("page with the build's copy: the same snow tiles as from GIBS, without asking GIBS; a click on the map asks GIBS nothing", async () => {
    const live = await open({dir: null}), pre = await open();
    for (const key of ['8/52/96', '8/53/97', '7/26/48', '5/6/12', '3/1/2']) ok(await tile(pre.page, key) === await tile(live.page, key), `tile ${key}`);
    ok(!pre.log.gibs.length, `GIBS asked ${pre.log.gibs.length} times: ${pre.log.gibs[0]}`);
    ok(live.log.gibs.length > 0 && !live.log.files.some(f => f.endsWith('.png')), 'the page without a copy asked GIBS');
    ok(pre.log.files.filter(f => f === 'snow.json').length === 1 && pre.log.files.includes(`snow/${man.id}/8/52/96.png`), pre.log.files.join());
    // past the state line the copy has no tile, so the page asks GIBS, with the same result
    ok(await tile(pre.page, '8/45/97') === await tile(live.page, '8/45/97') && pre.log.gibs.some(u => /\/8\/97\/45\.png$/.test(u)), 'Utah');
    // Rev 1: the spot card has no Snow row, so a click reads no snow tile and asks GIBS nothing
    const asked = live.log.gibs.length, files = live.log.files.length;
    await live.page.evaluate(() => { window.__map.qrf = []; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: -105.86, lat: 40.25}}); });
    await live.page.waitForFunction(() => !/Checking land status/.test(document.querySelector('#r-land').innerText));
    await live.page.waitForTimeout(300);
    ok(live.log.gibs.length === asked && live.log.files.length === files && !(await live.page.$('#r-ssat')), 'a click asked for snow');
    ok(!pre.log.errors.length && !live.log.errors.length, pre.log.errors.concat(live.log.errors).join('\n'));
    await pre.ctx.close(); await live.ctx.close();
  });

  await test('page: a copy too old, of another version or unreadable is ignored, and a tile missing from the copy comes from GIBS', async () => {
    const live = await open({dir: null}), want = await tile(live.page, '8/52/96');
    for (const [label, tweak] of [['30 hours old', s => JSON.stringify({...JSON.parse(s), built: new Date(Date.now() - 30 * H).toISOString()})],
      ['version 99', s => JSON.stringify({...JSON.parse(s), v: 99})], ['unreadable', s => s.slice(0, 40)]]) {
      const p = await open({tweak});
      ok(await tile(p.page, '8/52/96') === want && p.log.gibs.length > 0 && !p.log.files.some(f => f.endsWith('.png')), label);
      await p.ctx.close();
    }
    const short = path.join(tmp, 'short');
    fs.cpSync(data, short, {recursive: true});
    fs.rmSync(path.join(short, 'snow', man.id, '8', '52', '96.png'));
    const p = await open({dir: short});
    ok(await tile(p.page, '8/53/97') === await tile(live.page, '8/53/97') && !p.log.gibs.length, 'the rest from the copy');
    ok(await tile(p.page, '8/52/96') === want && p.log.gibs.some(u => /\/8\/96\/52\.png$/.test(u)), 'the missing tile from GIBS');
    await p.ctx.close(); await live.ctx.close();
  });

  await test('page: the note and key name NOAA-20 and NOAA-21, and the note gives the newest pass and when the copy was made', async () => {
    const pre = await open(), live = await open({dir: null});
    for (const p of [pre, live]) await tile(p.page, '8/52/96');
    const note = async page => {
      await page.evaluate(() => document.querySelector('button[aria-controls="about-satsnow"]').click());
      return page.$eval('#about-satsnow', el => el.innerText.replace(/\s+/g, ' ').trim());
    };
    const a = await note(pre.page), b = await note(live.page);
    ok(/NOAA-20 and NOAA-21/.test(a) && !/Terra/.test(a) && /every morning and evening/.test(a), a);
    ok(a.includes(`Right now: Newest pass in TopoTrout's copy: ${dt(man.newest)}. TopoTrout updated its copy `), a);
    ok(!/Right now/.test(b), b);
    const cap = await pre.page.$eval('[data-key="satsnow"] .cap', el => el.textContent);
    ok(/NOAA-20 and NOAA-21/.test(cap) && !/Terra/.test(cap) && !/Click a spot/.test(cap), cap);
    const attr = await pre.page.evaluate(() => window.__map.style.sources.satsnow);
    ok(attr.attribution === 'NASA GIBS (VIIRS NOAA-20 and NOAA-21 snow cover)' && attr.minzoom === 3 && attr.maxzoom === 8, JSON.stringify(attr));
    await pre.page.screenshot({path: path.join(__dirname, 'snow-note.png')});
    await pre.ctx.close(); await live.ctx.close();
  });

  await browser.close();
  fs.rmSync(tmp, {recursive: true, force: true});
  process.exitCode = failures ? 1 : 0;
})();
