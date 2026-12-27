// The Aerial base map, a test on the development copy (dev.topotrout.com), with the real, self-hosted MapLibre. The page is loaded as
// dev.topotrout.com and as topotrout.com. The tiles site is a stand-in that answers byte ranges, with a small made-up county near
// Poudre Park: zoom 17 photos (red) all over it, zooms 18 (green) and 19 (blue) only along a strip, as the real archives are. The
// archives are written here, with a leaf directory in the deepest one, and so is a streams archive with a river across every tile. USGS's imagery is plain gray and its Topo plain tan, so a pixel
// says which map is showing. SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { const t0 = Date.now(); try { await fn(); console.log('PASS', name, process.env.TIMES ? `${(Date.now() - t0) / 1000} s` : ''); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

// ---------- the made-up county, its photos and its archives ----------
const COUNTY = [-105.32, 40.675, -105.28, 40.705], STRIP = [-105.302, 40.675, -105.296, 40.705];
const IN = [-105.299, 40.69], DRY = [-105.312, 40.69], OUT = [-105.24, 40.69], HOLE = [-105.287, 40.68];  // in the strip, in the county off the strip, outside it, and where the zoom 17 photos have a gap
const ring = ([w, s, e, n]) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
const area = (b, properties) => ({type: 'Feature', properties, geometry: {type: 'Polygon', coordinates: [ring(b)]}});
const fc = (...features) => ({type: 'FeatureCollection', features});
// two photos that overlap from -105.310 to -105.300; there the nearer middle decides (-105.311 or -105.289)
const PHOTOS = fc(area([-105.322, 40.67, -105.30, 40.71], {id: 'west', date: '2023-08-21'}), area([-105.31, 40.67, -105.268, 40.71], {id: 'east', date: '2023-09-25'}));
const COLOR = {17: '#c03030', 18: '#30a040', 19: '#3050c0', sat: '#505860', topo: '#e8dcc0'};
const WEBP = Object.fromEntries(Object.entries({17: 'AAdQmAIXpv8BAEX6/58i+p/6338=', 18: 'AAdQ0MIUqP8BAEX6/58i+p/6338=', 19: 'AAdQqMIUuP8BAEX6/58i+p/6338='})
  .map(([z, end]) => [z, Buffer.from('UklGRiQAAABXRUJQVlA4TBgAAAAv/8A/' + end, 'base64')]));
const tx = (lng, z) => Math.floor((lng + 180) / 360 * 2 ** z);
const ty = (lat, z) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** z);
// PMTiles: a tile's place along the Hilbert curve, after every tile of the zooms above
function tileId(z, x, y) {
  let d = 0;
  for (let s = 2 ** (z - 1); s >= 1; s /= 2) {
    const rx = Math.floor(x / s) % 2, ry = Math.floor(y / s) % 2;
    d += s * s * (rx ? (ry ? 2 : 3) : ry);
    x %= s; y %= s;
    if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; }
  }
  return (4 ** z - 1) / 3 + d;
}
const varint = n => { const o = []; while (n > 127) { o.push(n % 128 + 128); n = Math.floor(n / 128); } o.push(n); return Buffer.from(o); };
const directory = es => zlib.gzipSync(Buffer.concat([varint(es.length), ...es.map((e, i) => varint(e.id - (i ? es[i - 1].id : 0))), ...es.map(e => varint(e.run)), ...es.map(e => varint(e.len)), ...es.map(e => varint(e.off + 1))]));
function archive(z, [w, s, e, n], data, leaves, gap) {
  const ids = [];
  for (let x = tx(w, z); x <= tx(e, z); x++) for (let y = ty(n, z); y <= ty(s, z); y++) if (!gap || x !== tx(gap[0], z) || y !== ty(gap[1], z)) ids.push(tileId(z, x, y));
  const entries = ids.sort((a, b) => a - b).map((id, i) => ({id, run: 1, len: data.length, off: i * data.length}));
  let root = directory(entries), leaf = Buffer.alloc(0);
  if (leaves) {
    const top = [], parts = [];
    for (let i = 0, off = 0; i < entries.length; i += 200) { const d = directory(entries.slice(i, i + 200)); top.push({id: entries[i].id, run: 0, len: d.length, off}); parts.push(d); off += d.length; }
    root = directory(top); leaf = Buffer.concat(parts);
  }
  const h = Buffer.alloc(127), put = (o, v) => h.writeBigUInt64LE(BigInt(v), o), body = Buffer.concat(entries.map(() => data)), dataOff = 127 + root.length + leaf.length;
  h.write('PMTiles'); h[7] = 3;
  [127, root.length, 0, 0, 127 + root.length, leaf.length, dataOff, body.length, entries.length, entries.length, entries.length].forEach((v, i) => put(8 + i * 8, v));
  h[96] = 1; h[97] = 2; h[98] = 1; h[99] = 4; h[100] = h[101] = z;  // clustered, gzipped directories, tiles as they are, WebP
  return Object.assign(Buffer.concat([h, root, leaf, body]), {dataOff, tiles: entries.length});
}
const FILES = Object.fromEntries([17, 18, 19].map(z => [`aerial-test-z${z}-20261225-0442.pmtiles`, archive(z, z === 17 ? COUNTY : STRIP, WEBP[z], z === 19, z === 17 && HOLE)]));
const nameOf = z => Object.keys(FILES).find(f => f.includes(`z${z}-`));
const MANIFEST = {built: '2026-12-25T04:42:00Z', area: 'Larimer County', imagery: 'USDA NAIP 2023', resolution_m: 0.3, flown: ['2023-08-21', '2023-09-25'], credit: 'USDA NAIP 2023 imagery', bounds: COUNTY,
  archives: Object.fromEntries([17, 18, 19].map(z => [z, {file: nameOf(z), bytes: FILES[nameOf(z)].length, tiles: FILES[nameOf(z)].tiles}])), outline: 'larimer.geojson', photos: 'photos-larimer.geojson'};

// a vector tile with one perennial stream from its west side to its east side, and tiles.json naming the archive full of it
const pb = (field, v) => Buffer.isBuffer(v) ? Buffer.concat([varint(field * 8 + 2), varint(v.length), v]) : Buffer.concat([varint(field * 8), varint(v)]);
const RIVER = pb(3, Buffer.concat([pb(15, 2), pb(1, Buffer.from('flowlines')), pb(2, Buffer.concat([pb(2, Buffer.from([0, 0, 1, 1])), pb(3, 2), pb(4, Buffer.concat([9, 0, 4096, 10, 8192, 0].map(varint)))])),
  pb(3, Buffer.from('fcode')), pb(3, Buffer.from('streamorde')), pb(4, pb(5, 46006)), pb(4, pb(5, 4)), pb(5, 4096)]));
const STREAMS = 'streams-20261205-1725.pmtiles', STREAMTILES = archive(14, [-105.4, 40.6, -105.2, 40.8], RIVER);
const TILESJSON = {v: 1, built: '2026-12-05T17:25:00Z', archives: {streams: {file: STREAMS, built: '2026-12-05T17:25:00Z', minzoom: 14, maxzoom: 14}}};

// a plain 256 px PNG
function png(hex) {
  const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; } return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const head = Buffer.from([0, 0, 1, 0, 0, 0, 1, 0, 8, 2, 0, 0, 0]), row = Buffer.concat([Buffer.from([0]), ...Array(256).fill(Buffer.from(hex.slice(1), 'hex'))]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(256).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}
const SAT = png(COLOR.sat), TOPO = png(COLOR.topo), FLAT = png('#87d000');  // FLAT: ground at 2,000 m, for 3D terrain (the shared fixture's hills repeat in every tile)

// ---------- the page, on a given host ----------
// mode (srv.mode, changeable while the page is open): 'ok', 'no-json' (aerial.json is missing), 'no-ranges' (whole files instead of ranges),
// 'no-outline', 'no-photos', 'no-topo' (USGS's Topo tiles are missing) or 'flat' (level ground)
async function open(browser, host, {saved, hash = '', phone, size = {width: 660, height: 420}, mode = 'ok'} = {}) {
  const ctx = await browser.newContext({viewport: phone ? {width: 390, height: 844} : size, isMobile: !!phone, hasTouch: !!phone, deviceScaleFactor: 1, timezoneId: 'America/Denver'});
  await ctx.addInitScript(s => {
    if (location.protocol === 'about:') return;  // visit() goes by way of an empty page, which has no storage
    if (s && !localStorage.getItem('reel-estate-v1')) localStorage.setItem('reel-estate-v1', JSON.stringify(s));
    window.__clip = null;
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async t => { window.__clip = t; }}});
  }, saved && {open: {}, names: true, ...saved});
  const page = await ctx.newPage(), srv = {mode}, reqs = [], errors = [], warns = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); if (m.type() === 'warning') warns.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname), range = route.request().headers().range, rec = {host: u.host, path: p, href: decodeURIComponent(u.href), range};
    reqs.push(rec);
    const answer = o => { rec.status = o.status || 200; return route.fulfill(o); };
    const file = (f, extra) => fs.existsSync(f) && fs.statSync(f).isFile() ? answer({contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: Buffer.concat([fs.readFileSync(f), Buffer.from(extra || '')])}) : answer({status: 404, body: ''});
    if (u.host === host) return file(path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : '');
    const cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Range'}, json = j => answer({contentType: 'application/json', headers: cors, body: JSON.stringify(j)});
    const part = (buf, whole) => {
      const r = /^bytes=(\d+)-(\d+)$/.exec(range || '');
      if (!r || whole) return answer({status: 200, headers: {...cors, 'Content-Type': 'application/octet-stream'}, body: buf});
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return answer({status: 206, headers: {...cors, 'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    };
    if (u.host === 'tiles.topotrout.com' && p.startsWith('/aerial/')) {
      const name = p.slice(8), gone = answer.bind(null, {status: 404, headers: cors, body: 'not found'});
      if (name === 'aerial.json') return srv.mode === 'no-json' ? gone() : json(MANIFEST);
      if (name === 'larimer.geojson') return srv.mode === 'no-outline' ? gone() : json(fc(area(COUNTY, {})));
      if (name === 'photos-larimer.geojson') return srv.mode === 'no-photos' ? gone() : json(PHOTOS);
      return FILES[name] ? part(FILES[name], srv.mode === 'no-ranges') : gone();
    }
    if (u.host === 'tiles.topotrout.com' && p === '/tiles.json') return json(TILESJSON);
    if (u.host === 'tiles.topotrout.com' && p === `/${STREAMS}`) return part(STREAMTILES);
    if (/USGSTopo/.test(p)) return srv.mode === 'no-topo' ? answer({status: 404, headers: cors, body: ''}) : answer({contentType: 'image/png', body: TOPO});
    if (/USGSImageryOnly/.test(p)) return answer({contentType: 'image/png', body: SAT});
    if (/USGSHydroCached|\/export$/.test(p)) return file(path.join(FIX, 'empty.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return srv.mode === 'flat' ? answer({contentType: 'image/png', body: FLAT}) : file(path.join(FIX, 'dem.png'));
    if (/\/query$/.test(p)) return json(fc());
    return answer({status: 404, contentType: 'application/json', body: '{}'});
  });
  const P = {ctx, page, srv, reqs, errors, warns, host};
  await visit(P, hash);
  return P;
}
async function visit({page, host}, hash) {
  await page.goto('about:blank');
  await page.goto(`https://${host}/${hash}`);
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  // no shaded relief: drawing it in software takes a fifth of every move, and nothing here depends on it
  await page.evaluate(() => { const b = document.querySelector('[data-l="hill"]'); if (b.checked) b.click(); });
  await settle(page);
}
async function settle(page) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const go = async (page, center, zoom) => { await page.evaluate(v => window.__map.jumpTo(v), {center, zoom}); await settle(page); };
const pick = async (page, base) => { await page.click(`[data-base="${base}"]`); await settle(page); };
const label = page => page.evaluate(() => { const t = document.querySelector('#aertag'); return t && !t.hidden ? [...t.children].map(e => e.textContent).join(' | ') : null; });
const says = async (page, want) => { await page.waitForFunction(w => { const t = document.querySelector('#aertag'); return (t && !t.hidden ? [...t.children].map(e => e.textContent).join(' | ') : null) === w; }, want, {timeout: 5000}).catch(() => {}); const l = await label(page); ok(l === want, `label: ${l}`); };
const aerial = reqs => reqs.filter(r => r.host === 'tiles.topotrout.com' && r.path.startsWith('/aerial/'));
const photos = (reqs, z) => aerial(reqs).filter(r => r.path.endsWith(z ? nameOf(z) : '.pmtiles'));
// USGS tiles as [z, y, x], and whether one lies wholly inside the county
const tilesOf = (reqs, what) => usgs(reqs, what).map(r => r.path.split('/').slice(-3).map(Number));
const inside = ([z, y, x]) => x > tx(COUNTY[0], z) && x < tx(COUNTY[2], z) && y > ty(COUNTY[3], z) && y < ty(COUNTY[1], z);
const usgs = (reqs, what) => reqs.filter(r => r.path.includes(what));
// the share of pixels of a color in a box of 2r around a point on the ground (or dx px beside it)
function share(page, ll, hex, r = 12, dx = 0) {
  return page.evaluate(([ll, hex, r, dx]) => {
    const m = window.__map, c = m.getCanvas(), p = m.project(ll), cv = document.createElement('canvas');
    cv.width = cv.height = 2 * r;
    const x = cv.getContext('2d');
    x.drawImage(c, Math.round(p.x + dx - r), Math.round(p.y - r), 2 * r, 2 * r, 0, 0, 2 * r, 2 * r);
    const d = x.getImageData(0, 0, 2 * r, 2 * r).data, t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    let near = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.hypot(d[i] - t[0], d[i + 1] - t[1], d[i + 2] - t[2]) < 45) near++;
    return near / (d.length / 4);
  }, [ll, hex, r, dx]);
}
// the county's east edge: imagery just inside it, the Topo map just outside, though the tiles there hold both
const EDGE = [COUNTY[2], 40.69], FAR = 'USGS imagery · 2017–2021 | Zoom in for the 2023 photos', BEYOND = 'Topo map | Aerial covers Larimer County only';
const cutAtEdge = async (page, what) => { for (const [dx, w] of [[-14, what], [14, 'topo']]) { const s = await share(page, EDGE, COLOR[w], 6, dx); ok(s > 0.8, `${dx} px from the edge ${Math.round(s * 100)}% is the ${w} color`); } };
const isColor = async (page, ll, what) => { const s = await share(page, ll, COLOR[what]); ok(s > 0.8, `${Math.round(s * 100)}% of the pixels are the ${what} color`); };
// what the map draws, apart from the base imagery itself: each layer's visibility and the colors that depend on the base map
const drawn = page => page.evaluate(() => {
  const m = window.__map, P = (id, k) => m.getLayer(id) && JSON.stringify(m.getPaintProperty(id, k));
  return {vis: Object.fromEntries(m.getLayersOrder().filter(id => !/^b-(aer-.*|sat|topo)$/.test(id)).map(id => [id, m.getLayoutProperty(id, 'visibility') || 'visible'])),
    look: [P('hill', 'hillshade-exaggeration'), P('land', 'raster-opacity'), P('contour-line', 'line-color'), P('contour-label', 'text-color'), P('contour-label', 'text-halo-color')],
    hydro: m.getLayer('hydro').maxzoom, names: [document.querySelector('#namesw').hidden, document.querySelector('#names').checked]};
});
const shown = page => page.evaluate(() => window.__map.getLayersOrder().filter(id => /^b-(aer-.*|sat|topo)$/.test(id) && window.__map.getLayoutProperty(id, 'visibility') !== 'none'));
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`);
const ROADPIC = /transportation\/MapServer\/export\?.*layers=show:2,3,16,17/;

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  // ---------- topotrout.com ----------
  const T = await open(browser, 'topotrout.com', {saved: {base: 'aerial', view: {c: IN, z: 16}}});
  await test('not on dev: no Aerial button, a saved "aerial" opens as Satellite, and nothing is asked for from aerial/', async () => {
    const b = await T.page.$$eval('[data-base]', bs => bs.map(x => `${x.textContent.trim()}:${x.getAttribute('aria-checked')}`));
    same(b, ['Topo:false', 'Satellite:true'], 'buttons');
    same(await shown(T.page), ['b-sat'], 'base layers');
    ok(await T.page.evaluate(() => !window.__map.getLayer('b-aer-sat') && !window.__map.getSource('aer-sat') && !document.querySelector('#aertag')), 'something of Aerial is on the page');
    await isColor(T.page, IN, 'sat');
    ok(!aerial(T.reqs).length, JSON.stringify(aerial(T.reqs)[0]));
  });
  await test('not on dev: a linked "aerial" opens as Satellite, Copy link says Satellite, and About the data has no Aerial entry', async () => {
    await visit(T, `#16/${IN[1]}/${IN[0]}&on=none&base=aerial&names=off`);
    same(await shown(T.page), ['b-sat'], 'base layers');
    await T.page.click('.copyview');
    ok(/^https:\/\/topotrout\.com\/#.*&base=sat&names=off$/.test(await T.page.evaluate(() => window.__clip)), await T.page.evaluate(() => window.__clip));
    await T.page.evaluate(() => document.querySelector('#about-link').click());
    ok(!/Aerial \(test\)/.test(await T.page.$eval('#about', d => d.textContent)), 'the entry is there');
    ok(!aerial(T.reqs).length && !T.errors.length, T.errors.join('\n') || 'asked for aerial/');
  });
  await T.ctx.close();

  // ---------- dev.topotrout.com ----------
  const D = await open(browser, 'dev.topotrout.com', {saved: {base: 'topo', view: {c: IN, z: 13}}}), {page, reqs} = D, before = {};
  await test('on dev: Topo, Satellite and Aerial in one row; nothing is asked for from aerial/ before Aerial is chosen', async () => {
    const b = await page.$$eval('[data-base]', bs => bs.map(x => ({t: x.textContent.trim(), on: x.getAttribute('aria-checked'), top: x.getBoundingClientRect().top, cut: x.scrollWidth > x.clientWidth})));
    same(b.map(x => `${x.t}:${x.on}`), ['Topo:true', 'Satellite:false', 'Aerial:false'], 'buttons');
    ok(new Set(b.map(x => x.top)).size === 1 && !b.some(x => x.cut), JSON.stringify(b));
    before.topo = {d: await drawn(page), s: await shown(page)};
    await pick(page, 'sat');
    before.sat = {d: await drawn(page), s: await shown(page)};
    await go(page, IN, 16);
    ok(!aerial(reqs).length && await label(page) === null, 'aerial/ asked for, or the label is there');
    await go(page, IN, 13);
  });
  await test('zoomed out: aerial.json, the outline and the footprints come once; USGS\'s imagery shows in the county only, over Topo, with no photo tiles', async () => {
    await pick(page, 'topo');
    const n = reqs.length;
    await pick(page, 'aerial');
    await says(page, FAR);
    await go(page, [IN[0] + 0.01, IN[1]], 13); await go(page, IN, 14.9); await go(page, IN, 13);
    same(aerial(reqs).map(r => r.path.slice(8)), ['aerial.json', 'larimer.geojson', 'photos-larimer.geojson'], 'asked for');
    const pics = tilesOf(reqs.slice(n), 'USGSImageryOnly');
    ok(pics.length && pics.every(([z, y, x]) => x >= tx(COUNTY[0], z) && x <= tx(COUNTY[2], z) && y >= ty(COUNTY[3], z) && y <= ty(COUNTY[1], z)), 'USGS imagery asked for: ' + JSON.stringify(pics));
    await isColor(page, IN, 'sat');
    await go(page, EDGE, 13);
    await cutAtEdge(page, 'sat');
    await go(page, EDGE, 10);
    await isColor(page, OUT, 'topo');
    await go(page, IN, 13);
    await says(page, FAR);
  });
  await test('the county line is drawn over the imagery and land shading and under contours, labels and points', async () => {
    const at = [COUNTY[0], 40.69];
    ok(await share(page, at, '#ffe066', 4) > 0.1, 'no light line');
    ok(await share(page, at, '#14201b', 6) > 0.05, 'no dark casing');
    const o = await page.evaluate(() => window.__map.getLayersOrder()), i = id => o.indexOf(id);
    ok(['b-topo', 'b-aer-sat', 'b-aer-topo', 'b-aer-17', 'b-aer-18', 'b-aer-19', 'hill', 'b-roads', 'land', 'cpw', 'b-aer-case', 'b-aer-line', 'contour-line', 'contour-label', 'hydro', 'b-place1', 'gauges'].every((id, k, a) => i(id) >= 0 && (!k || i(id) > i(a[k - 1]))), o.join());
  });
  await test('from zoom 15.5 in the county: zoom 17 photos by 206 byte ranges, over the strip and beside it', async () => {
    const n = reqs.length;
    await go(page, IN, 16);
    const got = photos(reqs.slice(n));
    ok(photos(got, 17).length > 5 && got.every(r => r.range && r.status === 206), JSON.stringify(got.filter(r => r.status !== 206)[0] || got.length));
    ok(!photos(got, 18).length, 'zoom 18 asked for at zoom 16');
    await isColor(page, IN, 17);
    await go(page, EDGE, 16);
    await cutAtEdge(page, 17);
    await go(page, IN, 16);
    ok(/USDA NAIP 2023/.test(await page.$eval('.maplibregl-ctrl-attrib', e => e.textContent)), 'no credit');
  });
  await test('close up where there is no zoom 17 photo: USGS\'s imagery, not Topo; and no Topo tile wholly inside the county is asked for', async () => {
    const n = reqs.length;
    for (const z of [16, 17]) { await go(page, HOLE, z); await isColor(page, HOLE, 'sat'); }
    await go(page, IN, 17);
    await go(page, EDGE, 14);
    const topo = tilesOf(reqs.slice(n), 'USGSTopo');
    ok(topo.length && !topo.some(inside), 'Topo tiles: ' + JSON.stringify(topo.filter(inside)[0] || topo.length));
  });
  await test('a Topo tile across the county line is clear inside it', async () => {
    const only = on => page.evaluate(on => {
      const m = window.__map, was = window.__was = window.__was || Object.fromEntries(['b-aer-sat', 'b-aer-17', 'b-aer-18', 'b-aer-19'].map(id => [id, m.getLayoutProperty(id, 'visibility')])), bg = window.__bg = window.__bg || m.getPaintProperty('bg', 'background-color');
      for (const id in was) m.setLayoutProperty(id, 'visibility', on ? 'none' : was[id]);
      m.setPaintProperty('bg', 'background-color', on ? '#ff00ff' : bg);
    }, on);
    await go(page, EDGE, 16);
    await only(true); await settle(page);
    const clear = await share(page, EDGE, '#ff00ff', 6, -14), topo = await share(page, EDGE, COLOR.topo, 6, 14);
    await only(false); await settle(page);
    ok(clear > 0.8 && topo > 0.8, `clear inside ${clear}, Topo outside ${topo}`);
    await cutAtEdge(page, 17);
  });
  await test('rivers: from zoom 15.5 the archive\'s lines, thin and see-through, instead of USGS\'s picture; below it, and on Satellite, the picture', async () => {
    const rivers = () => page.evaluate(() => {
      const m = window.__map, z = m.getZoom(), L = m.getLayer('hydro');
      return {usgs: m.getLayoutProperty('hydro', 'visibility') !== 'none' && z < L.maxzoom, lines: m.queryRenderedFeatures({layers: ['riv', 'riv-int', 'riv-canal']}).length > 0};
    });
    await go(page, IN, 15);
    same(await rivers(), {usgs: true, lines: false}, 'zoom 15');
    await go(page, IN, 16);
    const n = reqs.length;
    same(await rivers(), {usgs: false, lines: true}, 'zoom 16');
    await go(page, [IN[0], IN[1] + 0.004], 16); await go(page, IN, 16);
    ok(!usgs(reqs.slice(n), 'USGSHydroCached').length, "USGS's rivers asked for");
    const look = await page.evaluate(() => { const p = window.__map.getLayer('riv').paint; return p.get('line-opacity').constantOr(null); });
    ok(look === 0.6, `opacity ${look}`);
    await pick(page, 'sat');
    same(await rivers(), {usgs: true, lines: false}, 'Satellite, zoom 16');
    await pick(page, 'topo');
    same(await rivers(), {usgs: false, lines: true}, 'Topo, zoom 16');
    ok(await page.evaluate(() => window.__map.getLayer('riv').paint.get('line-opacity').constantOr(null)) === 1, 'see-through on Topo');
    await pick(page, 'aerial');
  });
  await test('shaded relief: as on Satellite up to zoom 15, gone from 15.5; Satellite and Topo keep their own', async () => {
    const hill = () => page.evaluate(() => Math.round(window.__map.getLayer('hill').paint.get('hillshade-exaggeration') * 100) / 100);
    await page.evaluate(() => { const b = document.querySelector('[data-l="hill"]'), g = document.querySelector('[data-g="elev"]'); window.__elev = g.checked; if (!g.checked) g.click(); if (!b.checked) b.click(); });
    const got = [];
    for (const z of [13, 15, 15.25, 15.5, 16]) { await go(page, IN, z); got.push(await hill()); }
    ok(JSON.stringify(got.filter((_, i) => i !== 2)) === '[0.45,0.45,0,0]' && got[2] > 0.15 && got[2] < 0.3, got.join());
    for (const [b, v] of [['sat', 0.45], ['topo', 0.2]]) { await pick(page, b); ok(await hill() === v, `${b}: ${await hill()}`); await pick(page, 'aerial'); }
    await isColor(page, IN, 17);
    await page.evaluate(() => { document.querySelector('[data-l="hill"]').click(); if (!window.__elev) document.querySelector('[data-g="elev"]').click(); });
    await settle(page);
  });
  await test('a Topo tile that is missing leaves its place empty, with nothing in the console', async () => {
    const w = D.warns.length;
    D.srv.mode = 'no-topo';
    await go(page, [-105.26, 40.66], 15);
    D.srv.mode = 'ok';
    await go(page, IN, 16);
    ok(reqs.some(r => /USGSTopo/.test(r.path) && r.status === 404), 'none was missing');
    ok(!D.errors.length && D.warns.length === w, [...D.errors, ...D.warns.slice(w)].join('\n'));
  });
  await test('its label gives the flight date of the photo under the middle, and whether there is full detail, from the directory alone', async () => {
    await says(page, 'USDA aerial photo · 2023 · flown Sep 25 | Full detail here');
    const deep = photos(reqs, 19);
    ok(deep.length && deep.every(r => +/=(\d+)/.exec(r.range)[1] < FILES[nameOf(19)].dataOff), 'a zoom 19 tile was downloaded for the label: ' + deep.map(r => r.range));
    await go(page, DRY, 16);
    await isColor(page, DRY, 17);
    await says(page, 'USDA aerial photo · 2023 · flown Aug 21 | Less detail here (outside the fishing strips)');
    // both photos hold this point; the west one's middle is nearer
    await go(page, [-105.3035, 40.69], 16);
    await says(page, 'USDA aerial photo · 2023 · flown Aug 21 | Less detail here (outside the fishing strips)');
  });
  await test('closer in: zoom 18 and then 19 along the strip, and zoom 17 showing through beside it, with nothing in the console', async () => {
    const w = D.warns.length;
    await go(page, IN, 17);
    await isColor(page, IN, 18);
    const edge = tx(STRIP[0], 18) / 2 ** 18 * 360 - 180;  // the west side of the strip's first zoom 18 tile
    await go(page, [edge, 40.69], 18);
    await isColor(page, [edge + 0.0008, 40.69], 19);
    await isColor(page, [edge - 0.0006, 40.69], 17);
    ok(!D.errors.length && !D.warns.slice(w).filter(t => /aerial|tile/i.test(t)).length, [...D.errors, ...D.warns.slice(w)].join('\n'));
  });
  await test('outside the county: the Topo map at every zoom, with no imagery asked for', async () => {
    const n = reqs.length;
    await go(page, OUT, 16);
    await isColor(page, OUT, 'topo');
    await says(page, BEYOND);
    ok(usgs(reqs.slice(n), 'USGSTopo').length && !usgs(reqs.slice(n), 'USGSImageryOnly').length && !photos(reqs.slice(n)).length, 'the wrong tiles were asked for');
    for (const z of [14, 12]) { await go(page, OUT, z); await says(page, BEYOND); await isColor(page, OUT, 'topo'); }
  });
  await test('Aerial shows what Satellite shows: the same layers, colors, names switch and road labels, with names on and off', async () => {
    const look = async base => {
      const n = reqs.length;
      await pick(page, base); await page.waitForTimeout(300); await settle(page);
      const on = await drawn(page), pics = reqs.slice(n).filter(r => ROADPIC.test(r.href)).length;
      await page.click('#names'); await settle(page);
      const off = await drawn(page);
      await page.click('#names'); await settle(page);
      return {on, off, pics};
    };
    await pick(page, 'topo');
    const sat = await look('sat');
    await pick(page, 'topo');
    const aer = await look('aerial');
    // apart from the rivers and the relief, which change close up (tested above)
    same([aer.on.hydro, sat.on.hydro, aer.off.hydro, sat.off.hydro], [15.5, 24, 9, 9], "how far in USGS's rivers go");
    for (const l of [aer, sat]) { for (const id of ['riv', 'riv-int', 'riv-canal']) delete l.on.vis[id]; for (const d of [l.on, l.off]) d.look[0] = null; l.on.hydro = null; }
    same(aer, sat, 'aerial / satellite');
    ok(aer.on.vis['b-roads'] === 'visible' && aer.on.vis['b-rlbl'] === 'visible' && aer.on.vis['b-place1'] === 'visible' && aer.off.vis['b-place1'] === 'none' && aer.off.vis.riv === 'visible' && !aer.on.names[0], JSON.stringify(aer));
  });
  await test('About the data describes the test on dev', async () => {
    await page.evaluate(() => document.querySelector('#about-link').click());
    const t = await page.$$eval('#about li', l => l.map(e => e.textContent).find(x => /^Aerial/.test(x)));
    ok(/^Aerial \(test\): USDA NAIP 2023 aerial photos, 30 cm, flown August 21 to September 25, 2023, Larimer County only\. Full detail within about 100 m of mapped streams and lakes;.*via Microsoft Planetary Computer\.$/.test(t), t);
    await page.click('#about-x');
  });
  await test('Copy link and the saved settings remember Aerial on dev', async () => {
    await go(page, IN, 16);
    await page.click('.copyview');
    const url = await page.evaluate(() => window.__clip);
    ok(/^https:\/\/dev\.topotrout\.com\/#16\/40\.69\/-105\.299&on=.*&base=aerial$/.test(url), url);
    await page.waitForTimeout(400);
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('reel-estate-v1')).base) === 'aerial', 'not saved');
    let n = reqs.length;
    await visit(D, '');
    same(await page.$$eval('[data-base]', bs => bs.map(x => x.getAttribute('aria-checked'))), ['false', 'false', 'true'], 'saved');
    ok(aerial(reqs.slice(n)).filter(r => /aerial\.json$/.test(r.path)).length === 1, 'aerial.json');
    await isColor(page, IN, 17);
    await says(page, 'USDA aerial photo · 2023 · flown Sep 25 | Full detail here');
    n = reqs.length;
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('reel-estate-v1')); s.base = 'topo'; localStorage.setItem('reel-estate-v1', JSON.stringify(s)); });
    await visit(D, url.split('/').slice(3).join('/'));
    await isColor(page, IN, 17);
    ok(aerial(reqs.slice(n)).filter(r => /aerial\.json$/.test(r.path)).length === 1, 'aerial.json, linked');
  });
  await test('back on Satellite and Topo: no aerial layers, line or label, and both are as they were', async () => {
    await go(page, IN, 13);
    for (const b of ['sat', 'topo']) {
      await pick(page, 'aerial'); await pick(page, b);
      same(await shown(page), before[b].s, `${b}: base layers`);
      same(await drawn(page), before[b].d, `${b}: the other layers`);
      ok(await label(page) === null, 'the label is still there');
      const n = reqs.length;
      await go(page, IN, 16);
      await isColor(page, IN, b);
      ok(!photos(reqs.slice(n)).length && !usgs(reqs.slice(n), b === 'sat' ? 'USGSTopo' : 'USGSImageryOnly').length, `${b}: the wrong tiles were asked for`);
      await go(page, IN, 13);
    }
    ok(!D.errors.length, D.errors.join('\n'));
  });
  await D.ctx.close();

  // ---------- tilted, with 3D terrain ----------
  const G = await open(browser, 'dev.topotrout.com', {hash: '#16/40.678/-105.3/0/60&on=hydro,t3d&base=aerial', mode: 'flat'});
  await test('tilted, with 3D terrain: USGS\'s imagery in the distance inside the county, no Topo there, and no errors', async () => {
    const far = [-105.3, 40.6855], at = await G.page.evaluate(ll => { const m = window.__map, p = m.project(ll); return {p, pitch: m.getPitch(), terrain: !!m.getTerrain()}; }, far);
    await G.page.screenshot({path: path.join(__dirname, 'aerial-tilted.png')});
    ok(at.pitch > 55 && at.terrain && at.p.y > 5 && at.p.y < 150, JSON.stringify(at));
    const sat = await share(G.page, far, COLOR.sat, 4), topo = await share(G.page, far, COLOR.topo, 4), near = await share(G.page, [-105.3, 40.678], COLOR[17], 6);
    ok(sat > 0.6 && topo < 0.05 && near > 0.6, `in the distance: imagery ${sat}, Topo ${topo}; in the middle: photo ${near}`);
    ok(!G.errors.length, G.errors.join('\n'));
  });
  await G.ctx.close();

  // ---------- when the files can't be read ----------
  const F = await open(browser, 'dev.topotrout.com', {saved: {base: 'aerial', view: {c: IN, z: 13}}, mode: 'no-json'});
  const GONE = "Topo map · the Aerial photos couldn't load";
  // the Topo map at every zoom, the label that says so, and no line or photo layers
  const topoOnly = async () => {
    for (const z of [16, 13]) {
      await go(F.page, IN, z);
      await isColor(F.page, IN, 'topo');
      await says(F.page, GONE);
    }
    same(await shown(F.page), ['b-topo'], 'layers');
    ok(!F.errors.length, F.errors.join('\n'));
  };
  // choosing Aerial again, once the files are in another state, tries them again
  const again = async mode => { F.srv.mode = mode; await pick(F.page, 'topo'); await pick(F.page, 'aerial'); };
  await test('without aerial.json: the Topo map at every zoom and a label that says so, with no errors', async () => {
    ok(!photos(F.reqs).length, 'archives asked for');
    await topoOnly();
  });
  await test('without the outline: the same', async () => { await again('no-outline'); await topoOnly(); });
  await test('from a tiles site that ignores byte ranges: the same, as soon as a photo is needed', async () => {
    await again('no-ranges');
    await go(F.page, IN, 16);
    ok(photos(F.reqs).length && photos(F.reqs).every(r => r.status === 200), 'no archive was tried');
    await topoOnly();
  });
  await test('without the footprints the photos still show; the label only leaves out the date. Choosing Aerial again got them back', async () => {
    await again('no-photos');
    await go(F.page, IN, 16);
    await isColor(F.page, IN, 17);
    await says(F.page, 'USDA aerial photo · 2023 | Full detail here');
    ok(!F.errors.length, F.errors.join('\n'));
  });
  await F.ctx.close();

  // ---------- where the label sits ----------
  for (const phone of [false, true]) {
    const L = await open(browser, 'dev.topotrout.com', {saved: {base: 'aerial', view: {c: DRY, z: 16}}, phone, size: {width: 1000, height: 700}});
    await test(`on a ${phone ? 'phone' : 'laptop'} the label is clear of the panel, the buttons and the scale`, async () => {
      await says(L.page, 'USDA aerial photo · 2023 · flown Aug 21 | Less detail here (outside the fishing strips)');
      const hit = await L.page.evaluate(() => {
        const r = e => e.getBoundingClientRect(), t = r(document.querySelector('#aertag'));
        const over = [...document.querySelectorAll('#panel, #status, .maplibregl-ctrl')].filter(e => { const b = r(e); return b.width && b.left < t.right && b.right > t.left && b.top < t.bottom && b.bottom > t.top; });
        return [...over.map(e => e.id || e.className), ...(t.left < 0 || t.right > innerWidth || t.top < 0 || t.bottom > innerHeight ? ['off the screen'] : [])];
      });
      await L.page.screenshot({path: path.join(__dirname, `aerial-${phone ? 'phone' : 'laptop'}.png`)});
      ok(!hit.length, hit.join(', '));
    });
    await L.ctx.close();
  }
  await browser.close();
  console.log(failures ? `${failures} failed` : 'all aerial tests passed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('FAIL setup:', e.message); process.exit(1); });
