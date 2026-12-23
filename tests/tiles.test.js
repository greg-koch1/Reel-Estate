// Map tiles test with the real, self-hosted MapLibre: the per-tile layers (trails, forest roads,
// summer water temperature, stream steepness, native cutthroat waters) drawn from Reel Estate's PMTiles archives. Builds small
// archives with tippecanoe from fixtures around Big South trailhead and serves them, with tiles.json, at a stand-in tiles site that
// answers byte ranges. Checks the archives replace the per-tile queries with the same properties (labels, road classes for today,
// temperatures in °F, slopes), the (i) note names the copy, and the fallbacks to the agencies' services: no tiles.json, a site that
// ignores ranges, and an archive a newer build replaced. SITE defaults to the repository root; TIPPECANOE to tippecanoe on the PATH.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync} = require('child_process');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const TC = process.env.TIPPECANOE || String(require('child_process').spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
if (!fs.existsSync(TC)) { console.log(`SKIP tiles test: no tippecanoe at ${TC} (set TIPPECANOE)`); process.exit(0); }
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

// ---------- fixture archives around Big South trailhead (at zoom 13 the map shows about ±0.055° of longitude and ±0.028° of latitude) ----------
const C = [-105.80445, 40.62808];
const at = (dx, dy) => [+(C[0] + dx).toFixed(6), +(C[1] + dy).toFixed(6)];
const line = (pts, p) => ({type: 'Feature', properties: p, geometry: {type: 'LineString', coordinates: pts.map(([x, y]) => at(x, y))}});
const box = (x0, y0, x1, y1, p) => ({type: 'Feature', properties: p, geometry: {type: 'Polygon', coordinates: [[at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), at(x0, y0)]]}});
const LAYERS = {
  trails: {z: [9, 14], areas: false, layers: {
    usfs: [line([[-0.05, 0.012], [0, 0.014], [0.05, 0.012]], {trail_name: 'BIG SOUTH', trail_no: '944', trail_class: '3', gis_miles: 6.8})],
    nps: [line([[-0.05, -0.022], [0.05, -0.02]], {TRLNAME: 'Fern Lake Trail', TRLCLASS: 'Class 4', UNITNAME: 'Rocky Mountain National Park'})],
    mvum: [line([[-0.05, 0.022], [0.05, 0.022]], {name: 'LONG DRAW', id: '156', passengervehicle: 'open', passengervehicle_datesopen: '01/01-12/31'}),
      line([[-0.05, -0.0255], [0.05, -0.0255]], {name: 'PINGREE PARK', id: '145', passengervehicle: 'open', passengervehicle_datesopen: '07/01-07/02'})],
    tnm: [line([[-0.05, 0.026], [0.05, 0.026]], {name: 'Other Trail'})]}},
  temps: {z: [8, 13], areas: false, layers: {
    temps: [line([[-0.05, 0.005], [0, 0.005]], {s1_93_11: 8, gnis_name: 'Cache la Poudre River'}), line([[0, 0.005], [0.05, 0.005]], {s1_93_11: 16, gnis_name: 'Cache la Poudre River'})]}},
  streams: {z: [9, 14], areas: false, layers: {
    flowlines: [line([[-0.05, -0.005], [0.05, -0.005]], {gnis_name: 'Cache la Poudre River', fcode: 46006, slope: 0.012, qama: 120.5, streamorde: 5}),
      line([[-0.05, -0.012], [0.05, -0.012]], {gnis_name: 'Joe Wright Creek', fcode: 46006, slope: 0.05, qama: 20, streamorde: 3}),
      Object.assign(line([[-0.02, 0.02], [0.02, 0.022]], {fcode: 46003, slope: 0.08, qama: 0.3, streamorde: 1}), {tippecanoe: {minzoom: 13}}),
      line([[-0.05, -0.028], [0.05, -0.028]], {gnis_name: 'Bad Slope Creek', fcode: 46006, slope: -9998, streamorde: 4})]}},
  cpw: {z: [6, 14], areas: true, layers: {
    cutthroat: [box(-0.03, -0.008, 0.03, -0.002, {})],
    native: [box(-0.03, -0.015, 0.03, -0.009, {})]}}
};
const BUILT = '2026-12-07T11:17:00.000Z';
function makeArchives(dir) {
  const manifest = {v: 1, built: BUILT, archives: {}, status: {}};
  for (const [name, A] of Object.entries(LAYERS)) {
    const file = `${name}-20261207-1117.pmtiles`, args = ['-o', path.join(dir, file), '--force', '-q', '-Z', String(A.z[0]), '-z', String(A.z[1]),
      ...(A.areas ? ['--coalesce-densest-as-needed', '--detect-shared-borders'] : ['--drop-densest-as-needed']), '--extend-zooms-if-still-dropping'];
    const layers = {};
    for (const [id, feats] of Object.entries(A.layers)) {
      const f = path.join(dir, `${name}-${id}.ndjson`);
      fs.writeFileSync(f, feats.map(x => JSON.stringify(x)).join('\n') + '\n');
      args.push('-L', `${id}:${f}`);
      layers[id] = {count: feats.length};
    }
    execFileSync(TC, args);
    manifest.archives[name] = {file, bytes: fs.statSync(path.join(dir, file)).size, minzoom: A.z[0], maxzoom: A.z[1], built: BUILT, layers};
    manifest.status[name] = {state: 'built'};
  }
  return manifest;
}

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
// opt: noTiles (no tiles.json), noRanges (the site answers ranges with the whole file), replaced (the first trails file disappears
// after its first read, and tiles.json read again names a newer one)
async function open(browser, dir, manifest, opt = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: 1, timezoneId: 'America/Denver'});
  await ctx.addInitScript(c => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {trails: true, access: true, char: true}, view: {c, z: 13}})), C);
  const page = await ctx.newPage();
  const reqs = [], errors = [], seen = {};
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const url = route.request().url(), u = new URL(url), p = decodeURIComponent(u.pathname);
    reqs.push({host: u.host, path: p, search: u.search, range: route.request().headers().range});
    if (u.host === 'reel.test') return sendFile(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (u.host === 'greg-koch1.github.io' && p.startsWith('/reel-estate-tiles/')) {
      const name = p.slice('/reel-estate-tiles/'.length);
      if (name === 'tiles.json') {
        if (opt.noTiles) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
        let m = manifest;
        if (opt.replaced && u.search) m = {...manifest, archives: {...manifest.archives, trails: {...manifest.archives.trails, file: 'trails-new.pmtiles'}}};
        else if (opt.replaced) m = {...manifest, archives: {...manifest.archives, trails: {...manifest.archives.trails, file: 'trails-old.pmtiles'}}};
        return route.fulfill({contentType: 'application/json', body: JSON.stringify(m)});
      }
      let f = path.join(dir, name);
      if (opt.replaced && /^trails-(old|new)\.pmtiles$/.test(name)) {
        seen[name] = (seen[name] || 0) + 1;
        if (name === 'trails-old.pmtiles' && seen[name] > 1) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
        f = path.join(dir, manifest.archives.trails.file);
      }
      if (!fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
      const buf = fs.readFileSync(f), r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || '');
      if (!r || opt.noRanges) return route.fulfill({status: 200, contentType: 'application/octet-stream', body: buf});
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    }
    if (/USGSTopo|World_Street_Map/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/World_Imagery/.test(p)) return sendFile(route, path.join(FIX, 'sat.png'));
    if (/\/Reference\//.test(p)) return sendFile(route, path.join(FIX, 'empty.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    // the live per-tile query for Forest Service trails, used when the archive can't be read
    if (/EDW_TrailNFSPublish_01\/MapServer\/0\/query$/.test(p)) {
      const f = LAYERS.trails.layers.usfs[0];
      return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', id: 7, geometry: f.geometry, properties: {objectid: 7, ...f.properties}}]})});
    }
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(500);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
// what's drawn in a style layer, as the given property values
const drawn = (page, layer, prop) => page.evaluate(([l, k]) => [...new Set(window.__map.queryRenderedFeatures({layers: [l]}).map(f => f.properties[k]))].sort(), [layer, prop]);
// share of pixels near a color in a box around a point
function sample(page, ll, r, hex) {
  return page.evaluate(([ll, r, hex]) => {
    const m = window.__map, c = m.getCanvas(), k = c.width / c.clientWidth, p = m.project(ll);
    const cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height;
    const x = cv.getContext('2d'); x.drawImage(c, 0, 0);
    const d = x.getImageData(Math.round((p.x - r) * k), Math.round((p.y - r) * k), Math.round(2 * r * k), Math.round(2 * r * k)).data;
    const t = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    let near = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.hypot(d[i] - t[0], d[i + 1] - t[1], d[i + 2] - t[2]) < 60) near++;
    return near / (d.length / 4);
  }, [ll, r, hex]);
}
// the most of a color found along a horizontal line at dy, sampled at several points (a label can cover any one of them)
async function along(page, dy, hex) {
  let best = 0;
  for (const dx of [-0.04, -0.02, 0.02, 0.04]) best = Math.max(best, await sample(page, [C[0] + dx, C[1] + dy], 5, hex));
  return best;
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const LIVE = /apps\.fs\.usda\.gov|mapservices\.nps\.gov|hydro\.nationalmap\.gov|services5\.arcgis\.com/;
// per-tile queries (an envelope around a map tile); the statewide cutthroat dots load live here because the stand-in site has no data files
const liveQueries = reqs => reqs.filter(r => LIVE.test(r.host) && /\/query$/.test(r.path) && /geometryType=esriGeometryEnvelope/.test(r.search));
const sourceOf = (page, id) => page.evaluate(i => { const l = window.__map.getLayer(i); return l && `${l.source}/${l.sourceLayer || ''}`; }, id);

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-tiles-'));
  const manifest = makeArchives(dir);
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const a = await open(browser, dir, manifest);
  await test('before any layer is switched on, only the streams archive is read (for the rivers on Topo), not the layers\' archives', async () => {
    // since December 11, 2026 the rivers on Topo come from the streams archive, which opens as the page loads
    const files = [...new Set(a.reqs.filter(r => r.host === 'greg-koch1.github.io' && r.path.endsWith('.pmtiles')).map(r => r.path))];
    ok(JSON.stringify(files) === '["/reel-estate-tiles/streams-20261207-1117.pmtiles"]', files.join());
  });
  for (const k of ['trails', 'mvum', 'cutt']) await a.page.click(`[data-l="${k}"]`);
  await settle(a.page);
  await test('trails, forest roads and cutthroat waters come from the archives, with the live queries\' properties', async () => {
    for (const [id, src] of [['t-usfs', 'pm-usfs/usfs'], ['t-usfs-label', 'pm-usfs/usfs-names'], ['t-nps', 'pm-nps/nps'], ['t-nps-label', 'pm-nps/nps-names'], ['t-tnm', 'pm-tnm/tnm'], ['t-tnm-label', 'pm-tnm/tnm-names'], ['mvum', 'pm-mvum/mvum'], ['mvum-closed', 'pm-mvum/mvum'],
      ['mvum-label', 'pm-mvum/mvum'], ['cutt-fill', 'pm-cutt/cutthroat'], ['cutt2-line', 'pm-cutt2/native']]) ok(await sourceOf(a.page, id) === src, `${id}: ${await sourceOf(a.page, id)}`);
    ok(JSON.stringify(await drawn(a.page, 't-usfs', 'label')) === '["Big South #944"]', `usfs labels ${JSON.stringify(await drawn(a.page, 't-usfs', 'label'))}`);
    ok(JSON.stringify(await drawn(a.page, 't-nps', 'label')) === '["Fern Lake Trail"]', 'nps label');
    ok(JSON.stringify(await drawn(a.page, 't-tnm', 'label')) === '["Other Trail"]', 'other trail label');
    for (const [k, n] of [['usfs', 'Big South #944'], ['nps', 'Fern Lake Trail'], ['tnm', 'Other Trail']]) ok(JSON.stringify(await drawn(a.page, `t-${k}-label`, 'label')) === JSON.stringify([n]), `${k} not named on the map: ${JSON.stringify(await drawn(a.page, `t-${k}-label`, 'label'))}`);
    ok(JSON.stringify(await drawn(a.page, 'mvum', 'c')) === '["car"]' && JSON.stringify(await drawn(a.page, 'mvum-closed', 'c')) === '["closed"]', 'road classes for today');
    ok(await along(a.page, 0.022, '#212529') > 0.05 && await along(a.page, -0.0255, '#868e96') > 0.05, 'open and closed roads not drawn in their colors');
    ok(JSON.stringify(await drawn(a.page, 'mvum', 'label')) === '["Long Draw (156)"]', `road label ${JSON.stringify(await drawn(a.page, 'mvum', 'label'))}`);
    ok((await a.page.evaluate(() => window.__map.queryRenderedFeatures({layers: ['cutt-fill', 'cutt2-fill']}).length)) >= 2, 'habitat areas not drawn');
    ok(await along(a.page, 0.0135, '#e8590c') > 0.05, 'the Forest Service trail is not on the map');
  });
  await test('no per-tile queries go to the agencies; every read of the archives is a byte range', async () => {
    const live = liveQueries(a.reqs), t = a.reqs.filter(r => r.host === 'greg-koch1.github.io');
    ok(!live.length, 'live queries: ' + live.map(r => r.host + r.path).join(', '));
    ok(t.filter(r => r.path.endsWith('tiles.json')).length === 1, 'tiles.json read more than once');
    const files = t.filter(r => r.path.endsWith('.pmtiles'));
    ok(files.length >= 4 && files.every(r => /^bytes=\d+-\d+$/.test(r.range || '')), files.map(r => `${r.path} ${r.range}`).join(', '));
    // the streams archive (rivers on Topo), and the trails and cpw archives for the layers switched on
    ok([...new Set(files.map(r => r.path.replace(/^.*\/|-\d{8}-\d{4}\.pmtiles$/g, '')))].sort().join() === 'cpw,streams,trails', 'archives read: ' + [...new Set(files.map(r => r.path))].join());
    ok(!a.errors.length, a.errors.join(' | '));
  });
  await test('the (i) note names the map tiles and when the copy was made', async () => {
    await a.page.click('[aria-controls="about-trails"]');
    const t = await a.page.$eval('#about-trails', e => e.textContent);
    ok(/Data feeds: TopoTrout map tiles · USFS trails map service/.test(t), t);
    ok(/Right now: Drawn from TopoTrout's copy, made Dec 7, 2026\./.test(t) || /Right now: Drawn from TopoTrout's copy, made Dec 7\./.test(t), t);
    await a.page.click('[aria-controls="about-trails"]');
  });
  await a.page.click('[data-l="ntemp"]');
  await settle(a.page);
  await test('summer water temperature comes from its archive in °F', async () => {
    ok(await sourceOf(a.page, 'ntemp') === 'pm-ntemp/temps', await sourceOf(a.page, 'ntemp'));
    ok(JSON.stringify(await drawn(a.page, 'ntemp', 'tf')) === '[46.4,60.8]', JSON.stringify(await drawn(a.page, 'ntemp', 'tf')));
    ok(await sample(a.page, [C[0] - 0.025, C[1] + 0.005], 5, '#2c5aa0') > 0.02 && await sample(a.page, [C[0] + 0.025, C[1] + 0.005], 5, '#f0a32a') > 0.02, 'temperature colors not drawn');
  });
  await a.page.click('[data-l="slope"]');
  await settle(a.page);
  await test('stream steepness comes from the streams archive, named or larger streams only, bad slopes left out', async () => {
    ok(await sourceOf(a.page, 'slope') === 'pm-slope/flowlines', await sourceOf(a.page, 'slope'));
    ok(JSON.stringify(await drawn(a.page, 'slope', 's')) === '[0.012,0.05]', JSON.stringify(await drawn(a.page, 'slope', 's')));
    ok(await sample(a.page, [C[0], C[1] - 0.012], 5, '#a61e4d') > 0.02 && await sample(a.page, [C[0], C[1] - 0.005], 5, '#2f9e44') > 0.02, 'slope colors not drawn');
    ok(!liveQueries(a.reqs).length, 'live queries after temperature and slope');
    ok(!a.errors.length, a.errors.join(' | '));
  });
  await a.page.screenshot({path: path.join(__dirname, 'tiles-big-south.png')});
  await a.ctx.close();

  for (const [name, opt] of [['no tiles.json', {noTiles: true}], ['a site that ignores byte ranges', {noRanges: true}]]) {
    const b = await open(browser, dir, manifest, opt);
    await b.page.click('[data-l="trails"]');
    await settle(b.page);
    await test(`with ${name}, the trails load from the Forest Service as before`, async () => {
      ok(await sourceOf(b.page, 't-usfs') === 't-usfs/', await sourceOf(b.page, 't-usfs'));
      ok(liveQueries(b.reqs).some(r => /EDW_TrailNFSPublish_01/.test(r.path)), 'no live query');
      ok(JSON.stringify(await drawn(b.page, 't-usfs', 'label')) === '["Big South #944"]', 'live label');
      const t = await b.page.click('[aria-controls="about-trails"]').then(() => b.page.$eval('#about-trails', e => e.textContent));
      ok(!/TopoTrout map tiles|Drawn from/.test(t), t);
      if (opt.noRanges) {
        // each archive is tried once and given up on (the streams archive for the rivers, the trails archive for the layer)
        const n = {};
        for (const r of b.reqs.filter(r => r.path.endsWith('.pmtiles'))) n[r.path] = (n[r.path] || 0) + 1;
        ok(Object.values(n).length && Object.values(n).every(x => x === 1), 'kept reading a site without ranges: ' + JSON.stringify(n));
      }
    });
    await b.ctx.close();
  }

  const c = await open(browser, dir, manifest, {replaced: true});
  await c.page.click('[data-l="trails"]');
  await settle(c.page);
  await test('an archive a newer build replaced: tiles.json is read again and the tiles come from the new file', async () => {
    ok(await sourceOf(c.page, 't-usfs') === 'pm-usfs/usfs', await sourceOf(c.page, 't-usfs'));
    ok(JSON.stringify(await drawn(c.page, 't-usfs', 'label')) === '["Big South #944"]', 'label after the swap of files');
    const t = c.reqs.filter(r => r.host === 'greg-koch1.github.io');
    ok(t.filter(r => r.path.endsWith('tiles.json')).length === 2 && t.some(r => r.path.endsWith('tiles.json') && /^\?t=\d+$/.test(r.search)), t.map(r => r.path + r.search).join());
    ok(t.some(r => r.path.endsWith('trails-new.pmtiles')), 'the new file was not read');
    ok(!liveQueries(c.reqs).length, 'fell back to live queries');
  });
  await c.ctx.close();

  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
