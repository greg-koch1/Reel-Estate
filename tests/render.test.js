// Rendering test with the real, self-hosted MapLibre. Serves the site folder (index.html plus vendor/) at https://reel.test/hunt (the
// Wildlife section is on /hunt only),
// with stand-in base map tiles and fixture CPW wildlife areas, then checks the hatching on the map, that labels and the page
// font come from the site, and that nothing loads from unpkg, Google Fonts or MapLibre's demo server. It also checks the
// fallbacks: the page served without its vendor folder, and the lone file opened from disk.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
// stand-in map tiles, made once by make-fixtures.py (Python with Pillow and NumPy)
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
// hand the map to the test: wrap maplibregl.Map so a new map lands on window.__map, and keep its pixels readable
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

const C = [-105.62, 40.45];
const circ = (x, y, r) => { const k = Math.cos(y * Math.PI / 180), ring = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * 2 * Math.PI; ring.push([+(x + r * Math.cos(a) / k).toFixed(5), +(y + r * Math.sin(a)).toFixed(5)]); } return {type: 'Polygon', coordinates: [ring]}; };
const rect = (w, s, e, n) => ({type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]]});
// elk, overlapping the way CPW's ranges do: summer and winter meet in the middle, severe winter sits inside winter range
const ELK = {44: rect(-106.3, 40.33, -104.9, 40.8), 36: circ(-105.80, 40.47, 0.13), 43: circ(-105.45, 40.45, 0.13), 41: circ(-105.43, 40.40, 0.06),
  37: circ(-105.86, 40.55, 0.045), 34: rect(-105.66, 40.392, -105.56, 40.401), 33: {type: 'LineString', coordinates: [[-106.0, 40.63], [-105.75, 40.57], [-105.55, 40.53], [-105.3, 40.5]]}};
// one column per animal, two of its layers in each
const col = i => [-106.02 + i * 0.135, -106.02 + i * 0.135 + 0.11];
const ANIMALS = {83: rect(col(0)[0], 40.47, col(0)[1], 40.60), 82: rect(col(0)[0], 40.30, col(0)[1], 40.43),
  35: rect(col(1)[0], 40.47, col(1)[1], 40.60), 42: rect(col(1)[0], 40.30, col(1)[1], 40.43),
  19: rect(col(2)[0], 40.47, col(2)[1], 40.60), 20: rect(col(2)[0], 40.30, col(2)[1], 40.43),
  94: rect(col(3)[0], 40.47, col(3)[1], 40.60), 93: rect(col(3)[0], 40.30, col(3)[1], 40.43),
  200: rect(col(4)[0], 40.47, col(4)[1], 40.60), 202: rect(col(4)[0], 40.30, col(4)[1], 40.43), 199: circ(col(4)[0] + 0.055, 40.365, 0.012),
  147: rect(col(5)[0], 40.47, col(5)[1], 40.60), 148: rect(col(5)[0], 40.30, col(5)[1], 40.43)};
const COL = {moose: '#0b7285', elk: '#c2410c', bear: '#343a40', lion: '#a16207', turkey: '#7e22ce', rattle: '#4d7c0f'};

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
async function open(browser, opts = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: opts.dpr || 1.25, colorScheme: opts.dark ? 'dark' : 'light'});
  await ctx.addInitScript(v => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {wild: true}, view: v})), opts.view || {c: C, z: 10.2});
  const page = await ctx.newPage();
  const reqs = [], errors = [], geom = opts.geom || ELK;
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url.startsWith('file:')) return route.continue();
    const u = new URL(url), p = decodeURIComponent(u.pathname);
    reqs.push({host: u.host, path: p});
    if (u.host === 'reel.test') {
      if (opts.noVendor && p.startsWith('/vendor/')) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
      const f = path.join(SITE, p === '/' || p === '/hunt' ? 'index.html' : p);
      return sendFile(route, f, /maplibre-gl\.js$/.test(f) ? EXPOSE : null);
    }
    // stand-ins for the CDNs the page falls back to, serving the same files
    if (u.host === 'unpkg.com') {
      const m = /^\/maplibre-gl@5\.24\.1\/dist\/(maplibre-gl\.(?:js|css))$/.exec(p), n = /^\/maplibre-contour@0\.1\.1\/dist\/index\.min\.js$/.test(p);
      if (m) return sendFile(route, path.join(SITE, 'vendor/maplibre-gl/5.24.1', m[1]), /js$/.test(m[1]) ? EXPOSE : null);
      if (n) return sendFile(route, path.join(SITE, 'vendor/maplibre-contour/0.1.1/index.min.js'));
    }
    if (u.host === 'demotiles.maplibre.org' && p.startsWith('/font/')) return sendFile(route, path.join(SITE, 'vendor/glyphs', p.slice(6)));
    if (u.host === 'fonts.googleapis.com') return route.fulfill({contentType: 'text/css', body: '/* stand-in */'});
    if (/USGSTopo|World_Street_Map/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/World_Imagery|USGSImageryOnly/.test(p)) return sendFile(route, path.join(FIX, 'sat.png'));
    if (/\/Reference\//.test(p)) return sendFile(route, path.join(FIX, 'empty.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    let m;
    if ((m = /CPWSpeciesData\/FeatureServer\/(\d+)\/query$/.exec(p))) {
      const g = geom[+m[1]] || rect(-104.2, 39.0, -104.1, 39.1);
      return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, geometry: g, properties: {FID: 1}}]})});
    }
    if (/CPWSpeciesData\/FeatureServer\/\d+$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({editingInfo: {dataLastEditDate: Date.UTC(2026, 4, 7)}})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  // the wildlife layers are on topotrout.com/hunt only
  await page.goto(opts.url || 'https://reel.test/hunt');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
// share of pixels in a box around a point that are close to a color, and that are near white. The hatching's white edges are about a
// pixel wide, so they blend with the map under them: the cutoff is 160, still above anything on the stand-in satellite tiles
function sample(page, ll, r, hex) {
  return page.evaluate(([ll, r, hex]) => {
    const m = window.__map, c = m.getCanvas(), k = c.width / c.clientWidth, p = m.project(ll);
    const cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height;
    const x = cv.getContext('2d'); x.drawImage(c, 0, 0);
    const d = x.getImageData(Math.round((p.x - r) * k), Math.round((p.y - r) * k), Math.round(2 * r * k), Math.round(2 * r * k)).data;
    const t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    let near = 0, white = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.hypot(d[i] - t[0], d[i + 1] - t[1], d[i + 2] - t[2]) < 70) near++;
      if (d[i] > 160 && d[i + 1] > 160 && d[i + 2] > 160) white++;
    }
    const n = d.length / 4;
    return {near: near / n, white: white / n};
  }, [ll, r, hex]);
}
// the stand-in stream crosses the severe winter sample and covers some of its hatching, so it is hidden while colors are measured
const streams = async (page, on) => { await page.evaluate(v => { for (const id of ['hydro', 'hydro-nl']) window.__map.setPaintProperty(id, 'raster-opacity', v); }, on ? 1 : 0); await settle(page); };
const rendered = (page, layer) => page.evaluate(l => window.__map.queryRenderedFeatures({layers: [l]}).length, layer);
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
async function pick(page, sp, ids, drop = []) {
  await page.click(`[data-l="${sp}"]`);
  for (const id of [...ids, ...drop]) await page.click(`[data-wv="${id}"]`);
  // each layer's areas are asked for as it is picked, and the map can be idle before they arrive: wait until every picked one is on it
  await page.waitForFunction(() => { const d = window.__map.getStyle().sources.wild.data, got = new Set((d && d.features || []).map(f => f.properties.v));
    return [...document.querySelectorAll('[data-wv]')].filter(x => x.checked).every(x => got.has(+x.dataset.wv)); }, null, {timeout: 60000});
}
const shot = (page, name) => page.screenshot({path: path.join(__dirname, name)});

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const a = await open(browser);
  await test('self-hosted: MapLibre, contours, the page font and label glyphs all load from the site', async () => {
    const got = p => a.reqs.some(r => r.host === 'reel.test' && r.path === p);
    for (const p of ['/vendor/maplibre-gl/5.24.1/maplibre-gl.js', '/vendor/maplibre-gl/5.24.1/maplibre-gl.css', '/vendor/maplibre-contour/0.1.1/index.min.js', '/vendor/public-sans/public-sans.css']) ok(got(p), 'not requested: ' + p);
    ok(a.reqs.some(r => /^\/vendor\/public-sans\/public-sans-latin-\d00-normal\.woff2$/.test(r.path)), 'no Public Sans font file requested');
    const off = a.reqs.filter(r => /unpkg\.com|demotiles\.maplibre\.org|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(r.host));
    ok(!off.length, 'third-party requests: ' + off.map(r => r.host + r.path).join(', '));
    const fonts = await a.page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.family.replace(/"/g, '') === 'Public Sans' && f.status === 'loaded').map(f => f.weight); });
    ok(fonts.length >= 2, 'Public Sans weights loaded: ' + fonts.join(','));
    ok(await a.page.evaluate(() => window.__map.getGlyphs()) === 'https://reel.test/vendor/glyphs/{fontstack}/{range}.pbf', 'glyph URL');
    ok(await a.page.evaluate(() => typeof window.mlcontour === 'object'), 'contour plugin missing');
    ok(await a.page.$eval('link[href*="maplibre-gl.css"]', l => l.getAttribute('href')) === 'vendor/maplibre-gl/5.24.1/maplibre-gl.css', 'CSS did not stay local');
  });
  await test('elk on topo: hatched areas, solid crossing, dashed migration line and labels render', async () => {
    await pick(a.page, 'elk', [36, 43, 41, 37, 34, 33]);
    await a.page.click('#ptoggle');
    await settle(a.page);
    for (const id of ['wp-elk-dots', 'wp-elk-fwd', 'wp-elk-back', 'wp-elk-cross', 'wp-elk-plus']) ok(await a.page.evaluate(i => window.__map.hasImage(i), id), 'missing image ' + id);
    ok(await rendered(a.page, 'wild-hatch') >= 5, 'hatched areas: ' + await rendered(a.page, 'wild-hatch'));
    ok(await rendered(a.page, 'wild-fill') >= 1, 'solid crossing not drawn');
    ok(await rendered(a.page, 'wild-mig') >= 1, 'migration line not drawn');
    ok(await rendered(a.page, 'wild-label') >= 3, 'labels placed: ' + await rendered(a.page, 'wild-label'));
    ok(a.reqs.some(r => r.host === 'reel.test' && r.path === '/vendor/glyphs/Open Sans Semibold/0-255.pbf'), 'label glyphs not loaded from the site');
    const off = a.reqs.filter(r => /unpkg\.com|demotiles\.maplibre\.org|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(r.host));
    ok(!off.length, 'third-party requests: ' + off.map(r => r.host + r.path).join(', '));
    await shot(a.page, 'map-elk-topo.png');
    await streams(a.page, false);
    const severe = await sample(a.page, [-105.43, 40.40], 14, COL.elk), summer = await sample(a.page, [-105.86, 40.43], 14, COL.elk), base = await sample(a.page, [-105.27, 40.36], 14, COL.elk);
    await streams(a.page, true);
    console.log('   elk-colored share: severe winter', severe.near.toFixed(2), '| summer', summer.near.toFixed(2), '| overall range only', base.near.toFixed(2));
    ok(severe.near > 0.2 && severe.near > summer.near && summer.near > base.near && base.near > 0.02, 'hatch density order ' + JSON.stringify({severe, summer, base}));
  });
  await test('elk on satellite: the hatching still shows, with its white edges', async () => {
    await a.page.click('#ptoggle');
    await a.page.click('[data-base="sat"]');
    await a.page.click('#ptoggle');
    await settle(a.page);
    await shot(a.page, 'map-elk-satellite.png');
    const s = await sample(a.page, [-105.43, 40.40], 14, COL.elk), bg = await sample(a.page, [-105.7, 40.29], 14, COL.elk);
    console.log('   satellite, severe winter: elk-colored', s.near.toFixed(2), 'white', s.white.toFixed(2), '| outside the range: white', bg.white.toFixed(2));
    ok(s.near > 0.15 && s.white > bg.white + 0.05, JSON.stringify({s, bg}));
  });
  await test('zoomed out, the overall range stays light and the seasonal ranges still read', async () => {
    await a.page.evaluate(() => { location.hash = '#7.6/40.3/-105.6'; });
    await settle(a.page);
    await shot(a.page, 'map-elk-satellite-z7.png');
    ok(await rendered(a.page, 'wild-hatch') >= 3, 'hatching at zoom 7.6');
  });
  await test('no page errors (real MapLibre)', async () => ok(!a.errors.length, a.errors.join(' | ')));
  await a.ctx.close();

  const b = await open(browser, {geom: ANIMALS});
  await test('six animals side by side: each in its own color, each kind in its own hatching', async () => {
    await pick(b.page, 'moose', [83, 82], [85]);
    await pick(b.page, 'elk', [35, 42], [44]);
    await pick(b.page, 'bear', [19, 20], [22]);
    await pick(b.page, 'lion', [94, 93], [95]);
    await pick(b.page, 'turkey', [200, 202, 199], [203]);
    await pick(b.page, 'rattle', [148], [160]);
    await b.page.click('#ptoggle');
    await settle(b.page);
    await shot(b.page, 'map-animals-topo.png');
    const sps = ['moose', 'elk', 'bear', 'lion', 'turkey', 'rattle'];
    for (let i = 0; i < 6; i++) {
      const [w, e] = col(i), top = await sample(b.page, [(w + e) / 2, 40.535], 12, COL[sps[i]]), bottom = await sample(b.page, [(w + e) / 2, 40.33], 12, COL[sps[i]]);
      ok(top.near > 0.08 && bottom.near > 0.08, `${sps[i]}: ${JSON.stringify({top, bottom})}`);
    }
    ok(await rendered(b.page, 'wild-label') >= 8, 'labels: ' + await rendered(b.page, 'wild-label'));
  });
  await test('no page errors (six animals)', async () => ok(!b.errors.length, b.errors.join(' | ')));
  await b.ctx.close();

  // the site without its vendor folder falls back to unpkg and Google Fonts; MapLibre draws the labels itself
  const c = await open(browser, {noVendor: true});
  await test('without vendor/: MapLibre and contours come from unpkg, the stylesheets switch, labels still draw', async () => {
    ok(c.reqs.some(r => r.host === 'unpkg.com' && r.path === '/maplibre-gl@5.24.1/dist/maplibre-gl.js'), 'MapLibre not loaded from unpkg');
    ok(c.reqs.some(r => r.host === 'unpkg.com' && r.path === '/maplibre-contour@0.1.1/dist/index.min.js'), 'contours not loaded from unpkg');
    ok(await c.page.$eval('link[href*="maplibre-gl.css"]', l => l.href) === 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css', 'CSS not switched');
    ok(/^https:\/\/fonts\.googleapis\.com\/css2\?family=Public\+Sans/.test(await c.page.$eval('link[href*="Public"], link[href*="public-sans"]', l => l.href)), 'font CSS not switched');
    await pick(c.page, 'elk', [41]);
    await settle(c.page);
    ok(await rendered(c.page, 'wild-hatch') >= 2 && await rendered(c.page, 'wild-label') >= 1, 'map and labels without vendor glyphs');
    ok(!c.errors.length, c.errors.join(' | '));
  });
  await c.ctx.close();

  // a copy of index.html on its own, double-clicked: everything from the CDNs, labels from the demo server
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lone-'));
  // saved as hunt.html, a copy opened from disk shows the Wildlife section, as topotrout.com/hunt does
  fs.copyFileSync(path.join(SITE, 'index.html'), path.join(dir, 'hunt.html'));
  const d = await open(browser, {url: 'file://' + path.join(dir, 'hunt.html')});
  await test('the lone file opened from disk still runs, with labels from MapLibre\'s demo server', async () => {
    ok(d.reqs.some(r => r.host === 'unpkg.com' && /maplibre-gl\.js$/.test(r.path)), 'MapLibre not loaded from unpkg');
    ok(await d.page.evaluate(() => window.__map.getGlyphs()) === 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf', 'glyph URL');
    await pick(d.page, 'elk', [41]);
    await settle(d.page);
    ok(d.reqs.some(r => r.host === 'demotiles.maplibre.org'), 'no glyphs from the demo server');
    ok(await rendered(d.page, 'wild-label') >= 1, 'labels');
    ok(!d.errors.length, d.errors.join(' | '));
  });
  await d.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
