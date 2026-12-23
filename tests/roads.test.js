// Satellite road labels with the real, self-hosted MapLibre: route shields, highway names, local road names and Forest Service road
// numbers drawn by Reel Estate from the roads archive on the tiles site (a small archive built here with tippecanoe and served with
// byte ranges), instead of USGS's label picture, which repeats a shield or name on every road segment. Checks what's drawn at which
// zoom, that USGS's picture is no longer asked for, the names switch and Topo, and the fallbacks to USGS's picture: no roads archive in
// tiles.json, and no tiles.json at all. SITE defaults to the repository root; TIPPECANOE to tippecanoe on the PATH.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync} = require('child_process');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const TC = process.env.TIPPECANOE || String(require('child_process').spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
if (!fs.existsSync(TC)) { console.log(`SKIP roads test: no tippecanoe at ${TC} (set TIPPECANOE)`); process.exit(0); }
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

// ---------- a roads archive around Big South trailhead, as the tiles build writes it (each road one joined line) ----------
const C = [-105.80445, 40.62808];
const at = (dx, dy) => [+(C[0] + dx).toFixed(6), +(C[1] + dy).toFixed(6)];
const line = (pts, p, minzoom) => ({type: 'Feature', properties: p, ...(minzoom ? {tippecanoe: {minzoom}} : {}), geometry: {type: 'LineString', coordinates: pts.map(([x, y]) => at(x, y))}});
const ROADS = {
  highways: [
    line([[-0.06, 0.008], [-0.02, 0.012], [0.02, 0.010], [0.06, 0.014]], {k: 'st', ref: '14', n: 'Poudre Canyon Hwy'}),
    line([[-0.06, -0.024], [0.06, -0.022]], {k: 'us', ref: '287'}),
    line([[0.03, 0.025], [0.03, -0.02]], {n: 'Long Draw Rd'}, 9)],
  roads: [
    line([[-0.05, -0.008], [0.05, -0.006]], {n: 'Rabbit Gulch'}, 12),
    line([[-0.04, -0.015], [0.04, -0.016]], {fs: '156'}, 12)]
};
const BUILT = '2026-12-11T18:00:00.000Z';
function makeArchive(dir) {
  const file = 'roads-20261211-1800.pmtiles', args = ['-o', path.join(dir, file), '--force', '-q', '-Z', '7', '-z', '14', '--drop-densest-as-needed', '--extend-zooms-if-still-dropping'];
  for (const [id, feats] of Object.entries(ROADS)) {
    const f = path.join(dir, `roads-${id}.ndjson`);
    fs.writeFileSync(f, feats.map(x => JSON.stringify(x)).join('\n') + '\n');
    args.push('-L', `${id}:${f}`);
  }
  execFileSync(TC, args);
  return {v: 1, built: BUILT, archives: {roads: {file, bytes: fs.statSync(path.join(dir, file)).size, minzoom: 7, maxzoom: 14, built: BUILT,
    layers: {highways: {count: 3}, roads: {count: 2}}}}, status: {roads: {state: 'built'}}};
}

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
// opt: noTiles (no tiles.json), noRoads (tiles.json without a roads archive), z (start zoom), base, names
async function open(browser, dir, manifest, opt = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: 1, timezoneId: 'America/Denver'});
  await ctx.addInitScript(s => localStorage.setItem('reel-estate-v1', JSON.stringify(s)), {base: opt.base || 'sat', open: {}, view: {c: C, z: opt.z || 13}, names: opt.names !== false});
  const page = await ctx.newPage(), reqs = [], errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const url = route.request().url(), u = new URL(url), p = decodeURIComponent(u.pathname);
    reqs.push({host: u.host, path: p, search: decodeURIComponent(u.search), range: route.request().headers().range});
    if (u.host === 'reel.test') return sendFile(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (u.host === 'greg-koch1.github.io' && p.startsWith('/reel-estate-tiles/')) {
      const name = p.slice('/reel-estate-tiles/'.length);
      if (name === 'tiles.json') {
        if (opt.noTiles) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
        return route.fulfill({contentType: 'application/json', body: JSON.stringify(opt.noRoads ? {...manifest, archives: {}, status: {}} : manifest)});
      }
      const f = path.join(dir, name);
      if (!fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
      const buf = fs.readFileSync(f), r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || '');
      if (!r) return route.fulfill({status: 200, contentType: 'application/octet-stream', body: buf});
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    }
    if (/USGSTopo|USGSImageryOnly/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached|\/export$/.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  // on Satellite with names, the road labels come once tiles.json and the archive's first bytes have been read, or USGS's picture of them
  // once those can't be
  if ((opt.base || 'sat') === 'sat' && opt.names !== false) {
    if (opt.noTiles || opt.noRoads) for (const end = Date.now() + 60000; !reqs.some(RLBL) && Date.now() < end;) await page.waitForTimeout(100);
    else await page.waitForFunction(() => window.__map.getLayer('rd-shield') && window.__map.isSourceLoaded('rd'), null, {timeout: 60000});
  }
  await settle(page);
  return {ctx, page, reqs, errors};
}
// the page asks for its label pictures 0.15 s after a move or a switch
async function settle(page) {
  await page.waitForTimeout(800);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const drawn = (page, layer, prop) => page.evaluate(([l, k]) => window.__map.getLayer(l) ? [...new Set(window.__map.queryRenderedFeatures({layers: [l]}).map(f => f.properties[k]))].sort() : null, [layer, prop]);
const visOf = (page, ids) => page.evaluate(i => i.map(id => window.__map.getLayer(id) ? window.__map.getLayoutProperty(id, 'visibility') : 'absent'), ids);
const RLBL = r => /transportation\/MapServer\/export$/.test(r.path) && /layers=show:2,3,16/.test(r.search);
const ROADLINES = r => /transportation\/MapServer\/export$/.test(r.path) && /layers=show:8,9,29/.test(r.search);
const zoomTo = async (page, z) => { await page.evaluate(zz => window.__map.jumpTo({center: [-105.80445, 40.62808], zoom: zz}), z); await settle(page); };
const ROAD_IDS = ['rd-fs', 'rd-name', 'rd-hwyname', 'rd-shield'];
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-roads-'));
  const manifest = makeArchive(dir);
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const a = await open(browser, dir, manifest);
  await test('at zoom 13: the CO 14 and US 287 shields, the highway name, a local road name and a Forest Service number, all from the roads archive', async () => {
    ok(JSON.stringify(await drawn(a.page, 'rd-shield', 'ref')) === '["14","287"]', 'shields ' + JSON.stringify(await drawn(a.page, 'rd-shield', 'ref')));
    ok(JSON.stringify(await drawn(a.page, 'rd-hwyname', 'n')) === '["Long Draw Rd","Poudre Canyon Hwy"]', 'highway names ' + JSON.stringify(await drawn(a.page, 'rd-hwyname', 'n')));
    ok(JSON.stringify(await drawn(a.page, 'rd-name', 'n')) === '["Rabbit Gulch"]', 'road names ' + JSON.stringify(await drawn(a.page, 'rd-name', 'n')));
    ok(JSON.stringify(await drawn(a.page, 'rd-fs', 'fs')) === '["156"]', 'forest numbers ' + JSON.stringify(await drawn(a.page, 'rd-fs', 'fs')));
    const src = await a.page.evaluate(() => ['rd-shield', 'rd-name'].map(id => window.__map.getLayer(id).source + '/' + window.__map.getLayer(id).sourceLayer));
    ok(JSON.stringify(src) === '["rd/highways","rd/roads"]', JSON.stringify(src));
    ok(await a.page.evaluate(() => ['sh-i', 'sh-us', 'sh-st', 'sh-fs'].every(i => window.__map.hasImage(i))), 'shield images missing');
    await a.page.screenshot({path: path.join(__dirname, 'roads-sat-z13.png')});
  });
  await test('road labels go under the place names; a road\'s name and its shield are spaced apart along it', async () => {
    const order = await a.page.evaluate(() => window.__map.getLayersOrder());
    ok(ROAD_IDS.every(id => order.indexOf(id) < order.indexOf('b-placedot')), order.slice(-14).join());
    const sp = await a.page.evaluate(ids => ids.map(id => window.__map.getLayoutProperty(id, 'symbol-spacing')), ROAD_IDS);
    ok(JSON.stringify(sp) === '[800,400,400,800]', JSON.stringify(sp));
    // across the 1280 px view (2½ map tiles), CO 14 shows its shield and its name, neither more than once per tile
    const n = await a.page.evaluate(() => ['rd-shield', 'rd-hwyname'].map(l => window.__map.queryRenderedFeatures({layers: [l]}).filter(f => f.properties.ref === '14' || f.properties.n === 'Poudre Canyon Hwy').length));
    ok(n[0] >= 1 && n[1] >= 1 && n[0] <= 3 && n[1] <= 3, JSON.stringify(n));
  });
  await test('USGS\'s road label picture is never asked for; its road lines still are; the archive is read in byte ranges', async () => {
    ok(!a.reqs.some(RLBL), a.reqs.filter(RLBL).map(r => r.search.slice(0, 120)).join(' | '));
    ok(a.reqs.some(ROADLINES), 'no road lines');
    ok(JSON.stringify(await visOf(a.page, ['b-rlbl'])) === '["none"]', 'USGS road labels layer shown');
    const files = a.reqs.filter(r => r.path.endsWith('.pmtiles'));
    ok(files.length >= 2 && files.every(r => /^bytes=\d+-\d+$/.test(r.range || '')), files.map(r => r.range).join());
    ok(!a.errors.length, a.errors.join(' | '));
  });
  await test('at zoom 12: shields and highway names, Forest Service numbers, no local road names; at 11 no Forest Service numbers; at 9 shields alone', async () => {
    await zoomTo(a.page, 12);
    ok(JSON.stringify(await drawn(a.page, 'rd-hwyname', 'n')) === '["Long Draw Rd","Poudre Canyon Hwy"]', 'highway names at 12 ' + JSON.stringify(await drawn(a.page, 'rd-hwyname', 'n')));
    ok(!(await drawn(a.page, 'rd-name', 'n')).length && JSON.stringify(await drawn(a.page, 'rd-fs', 'fs')) === '["156"]', 'local roads at 12');
    await zoomTo(a.page, 11);
    ok(JSON.stringify(await drawn(a.page, 'rd-shield', 'ref')) === '["14","287"]', 'shields at 11 ' + JSON.stringify(await drawn(a.page, 'rd-shield', 'ref')));
    ok(!(await drawn(a.page, 'rd-name', 'n')).length && !(await drawn(a.page, 'rd-fs', 'fs')).length, 'local roads at 11');
    await zoomTo(a.page, 9);
    ok((await drawn(a.page, 'rd-shield', 'ref')).length >= 1 && !(await drawn(a.page, 'rd-hwyname', 'n')).length, 'zoom 9');
    await zoomTo(a.page, 13);
  });
  await test('the names switch hides the road labels with the rest, and Topo has none', async () => {
    await a.page.click('#names');
    await settle(a.page);
    ok((await visOf(a.page, ROAD_IDS)).every(v => v === 'none'), JSON.stringify(await visOf(a.page, ROAD_IDS)));
    await a.page.click('#names');
    await settle(a.page);
    ok((await visOf(a.page, ROAD_IDS)).every(v => v === 'visible'), 'not back');
    await a.page.click('[data-base="topo"]');
    ok((await visOf(a.page, [...ROAD_IDS, 'b-rlbl'])).every(v => v === 'none'), JSON.stringify(await visOf(a.page, [...ROAD_IDS, 'b-rlbl'])));
    await a.page.click('[data-base="sat"]');
    await settle(a.page);
    ok((await visOf(a.page, ROAD_IDS)).every(v => v === 'visible') && !a.reqs.some(RLBL), 'Satellite again');
    ok(!a.errors.length, a.errors.join(' | '));
  });
  await a.ctx.close();

  const b = await open(browser, dir, manifest, {base: 'topo'});
  await test('on Topo nothing asks for the roads archive', async () => {
    ok(!b.reqs.some(r => r.path.includes('roads-')), 'roads archive read on Topo');
  });
  await b.ctx.close();

  for (const [name, opt] of [['no roads archive in tiles.json', {noRoads: true}], ['no tiles.json', {noTiles: true}]]) {
    const c = await open(browser, dir, manifest, opt);
    await test(`with ${name}, Satellite falls back to USGS's road label picture, asked for once`, async () => {
      ok(c.reqs.filter(RLBL).length === 1, `${c.reqs.filter(RLBL).length} pictures`);
      ok(JSON.stringify(await visOf(c.page, ['b-rlbl', ...ROAD_IDS])) === '["visible","absent","absent","absent","absent"]', JSON.stringify(await visOf(c.page, ['b-rlbl', ...ROAD_IDS])));
      ok(!c.errors.length, c.errors.join(' | '));
    });
    await c.ctx.close();
  }

  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
