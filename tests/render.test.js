// Rendering test with the real, self-hosted MapLibre. Serves the site folder (index.html plus vendor/) at https://reel.test/,
// with stand-in base map tiles and a fixture fishing closure, then checks that the closure draws on the map, that labels and the page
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
// hand the map to the test: wrap maplibregl.Map so a new map lands on window.__map
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

const C = [-105.62, 40.45];
// a closed stretch across the map, as CPW lists one: long enough for its name to fit along it
const CLOSED = {type: 'Feature', id: 1, geometry: {type: 'LineString', coordinates: [[-106.0, 40.52], [-105.75, 40.47], [-105.5, 40.45], [-105.25, 40.4]]},
  properties: {Water: 'Test Creek', Location: 'All of it', Dates: '10/2/25 - current', Type: 'Mandatory', URL: 'https://cpw.state.co.us/news/example', Reason: 'CPW Fishing Closure', End_: null}};

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
async function open(browser, opts = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: opts.dpr || 1.25, colorScheme: opts.dark ? 'dark' : 'light'});
  await ctx.addInitScript(v => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {fish: true}, view: v})), {c: C, z: 10.2});
  const page = await ctx.newPage();
  const reqs = [], errors = [];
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
      const f = path.join(SITE, p === '/' ? 'index.html' : p);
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
    // the closures service: points in 0 and 1, stretches in 2
    const m = /Drought_Related_Fishing_Regulations\/FeatureServer\/(\d)\/query$/.exec(p);
    if (m) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: m[1] === '2' ? [CLOSED] : []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto(opts.url || 'https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(400);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const rendered = (page, layer) => page.evaluate(l => window.__map.queryRenderedFeatures({layers: [l]}).length, layer);
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
// switch the closures on and wait for the stretch to be on the map: it can be idle before the service answers
async function closures(page) {
  await page.click('[data-l="closures"]');
  await page.waitForFunction(() => { const d = window.__map.getStyle().sources.closures.data; return d && d.features && d.features.length === 1; }, null, {timeout: 60000});
  await settle(page);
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
  await test('a closed stretch and its label draw on Topo and on Satellite, with glyphs from the site', async () => {
    await closures(a.page);
    await a.page.click('#ptoggle');
    await settle(a.page);
    for (const base of ['topo', 'sat']) {
      if (base === 'sat') { await a.page.click('#ptoggle'); await a.page.click('[data-base="sat"]'); await a.page.click('#ptoggle'); await settle(a.page); }
      ok(await rendered(a.page, 'clos-line') >= 1, base + ': line not drawn');
      ok(await rendered(a.page, 'clos-label') >= 1, base + ': label not placed');
      await shot(a.page, `map-closure-${base}.png`);
    }
    ok(a.reqs.some(r => r.host === 'reel.test' && r.path === '/vendor/glyphs/Open Sans Semibold/0-255.pbf'), 'label glyphs not loaded from the site');
    const off = a.reqs.filter(r => /unpkg\.com|demotiles\.maplibre\.org|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(r.host));
    ok(!off.length, 'third-party requests: ' + off.map(r => r.host + r.path).join(', '));
  });
  await test('no page errors (real MapLibre)', async () => ok(!a.errors.length, a.errors.join(' | ')));
  await a.ctx.close();

  // the site without its vendor folder falls back to unpkg and Google Fonts; MapLibre draws the labels itself
  const c = await open(browser, {noVendor: true});
  await test('without vendor/: MapLibre and contours come from unpkg, the stylesheets switch, labels still draw', async () => {
    ok(c.reqs.some(r => r.host === 'unpkg.com' && r.path === '/maplibre-gl@5.24.1/dist/maplibre-gl.js'), 'MapLibre not loaded from unpkg');
    ok(c.reqs.some(r => r.host === 'unpkg.com' && r.path === '/maplibre-contour@0.1.1/dist/index.min.js'), 'contours not loaded from unpkg');
    ok(await c.page.$eval('link[href*="maplibre-gl.css"]', l => l.href) === 'https://unpkg.com/maplibre-gl@5.24.1/dist/maplibre-gl.css', 'CSS not switched');
    ok(/^https:\/\/fonts\.googleapis\.com\/css2\?family=Public\+Sans/.test(await c.page.$eval('link[href*="Public"], link[href*="public-sans"]', l => l.href)), 'font CSS not switched');
    await closures(c.page);
    ok(await rendered(c.page, 'clos-line') >= 1 && await rendered(c.page, 'clos-label') >= 1, 'map and labels without vendor glyphs');
    ok(!c.errors.length, c.errors.join(' | '));
  });
  await c.ctx.close();

  // a copy of index.html on its own, double-clicked: everything from the CDNs, labels from the demo server
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lone-'));
  fs.copyFileSync(path.join(SITE, 'index.html'), path.join(dir, 'index.html'));
  const d = await open(browser, {url: 'file://' + path.join(dir, 'index.html')});
  await test('the lone file opened from disk still runs, with labels from MapLibre\'s demo server', async () => {
    ok(d.reqs.some(r => r.host === 'unpkg.com' && /maplibre-gl\.js$/.test(r.path)), 'MapLibre not loaded from unpkg');
    ok(await d.page.evaluate(() => window.__map.getGlyphs()) === 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf', 'glyph URL');
    await closures(d.page);
    ok(d.reqs.some(r => r.host === 'demotiles.maplibre.org'), 'no glyphs from the demo server');
    ok(await rendered(d.page, 'clos-label') >= 1, 'labels');
    ok(!d.errors.length, d.errors.join(' | '));
  });
  await d.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
