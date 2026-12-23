// Rivers, public land, special regulations and trails drawn from Reel Estate's map tiles, with the real, self-hosted
// MapLibre. Small streams, land, cpw and trails archives are built here with tippecanoe around Big South trailhead and served with byte
// ranges, as the tiles site serves them.
// - Rivers: on Topo the streams come from the archive with no names (Topo prints its own, so USGS's rivers picture printed every
//   name twice); on Satellite with names off, from the archive instead of the NHD service's nameless drawing; on Satellite with names
//   on, the USGS rivers and their names as before. Intermittent streams are dashed, pipelines left out, nothing from the archive below
//   zoom 9 (where the panel says "zoom in").
// - Public land (more in public-land.test.js), special regulations and trails: vector layers from the archives, the server pictures never
//   asked for; the special regulation end markers from zoom 11, rotated by ANGLE.
// - "zoom in" hints from where each layer really starts.
// - Without tiles.json, everything falls back to the server pictures.
// SITE defaults to the repository root; TIPPECANOE to tippecanoe on the PATH.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync} = require('child_process');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const TC = process.env.TIPPECANOE || String(require('child_process').spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
if (!fs.existsSync(TC)) { console.log(`SKIP overlays test: no tippecanoe at ${TC} (set TIPPECANOE)`); process.exit(0); }
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

// ---------- archives around Big South trailhead, as the tiles build writes them ----------
const C = [-105.80445, 40.62808];
const at = (dx, dy) => [+(C[0] + dx).toFixed(6), +(C[1] + dy).toFixed(6)];
const line = (pts, p, minzoom) => ({type: 'Feature', properties: p, ...(minzoom ? {tippecanoe: {minzoom}} : {}), geometry: {type: 'LineString', coordinates: pts.map(([x, y]) => at(x, y))}});
const box = (cx, cy, r, p) => ({type: 'Feature', properties: p, geometry: {type: 'Polygon', coordinates: [[at(cx - r, cy - r), at(cx + r, cy - r), at(cx + r, cy + r), at(cx - r, cy + r), at(cx - r, cy - r)]]}});
const pt = (dx, dy, p) => ({type: 'Feature', properties: p, geometry: {type: 'Point', coordinates: at(dx, dy)}});
const zigzag = Array.from({length: 61}, (_, i) => [-0.03 + i * 0.001, -0.006 + (i % 2) * 0.0009]);
const ARCH = {
  streams: {z: [9, 14], layers: {flowlines: [
    line([[-0.06, 0.004], [-0.02, 0.0], [0.02, 0.002], [0.06, -0.003]], {gnis_name: 'Cache la Poudre River', fcode: 46006, slope: 0.012, qama: 120, streamorde: 5}),
    line([[0.01, 0.002], [0.012, 0.03]], {fcode: 46003, slope: 0.08, qama: 0.4, streamorde: 1}, 13),
    line([[-0.03, -0.02], [-0.01, -0.025]], {gnis_name: 'Joe Wright Creek', fcode: 46006, slope: 0.03, qama: 12, streamorde: 3}),
    line([[-0.05, 0.02], [0.05, 0.022]], {fcode: 42801, streamorde: 1}),
    line([[-0.05, -0.01], [0.05, -0.012]], {gnis_name: 'Larimer County Canal', fcode: 33600, streamorde: 1})]}},
  land: {z: [5, 13], layers: {sma: [box(0.02, 0.02, 0.01, {ADMIN_AGENCY_CODE: 'USFS'}), box(-0.02, 0.03, 0.006, {ADMIN_AGENCY_CODE: 'ST'})]}},
  cpw: {z: [6, 14], layers: {
    cpw_land: [box(-0.03, 0.012, 0.008, {PropName: 'Big South SWA', PropType: 'SWA', CPW_URL: 'https://cpw.state.co.us/swa/big-south'}),
      box(0.03, -0.012, 0.006, {PropName: 'Poudre Access', PropType: 'Fishing Access'}),
      // one piece of North Sterling State Park has this type, where every other state park is SP; CPW's own map leaves it out
      box(-0.03, -0.012, 0.006, {PropName: 'North Sterling State Park', PropType: 'State Park'}),
      // a type CPW's map doesn't draw
      box(0.0, 0.03, 0.006, {PropName: 'Bellvue SFU', PropType: 'SFU'})],
    regs_streams: [line([[-0.02, 0.0], [0.02, 0.002]], {LOC_ID: 12})],
    regs_lakes: [box(0.0, -0.018, 0.004, {LOC_ID: 13})],
    regs_properties: [box(-0.012, 0.022, 0.003, {LOC_ID: 14})],
    regs_ends: [pt(-0.02, 0.0, {LOC_ID: 12, ANGLE: 80}), pt(0.02, 0.002, {LOC_ID: 12, ANGLE: 260})]}},
  trails: {z: [9, 14], layers: {
    usfs: [line([[-0.05, -0.03], [-0.04, -0.035]], {trail_name: 'BIG SOUTH', trail_no: '944'})],
    nps: [line([[-0.06, 0.03], [-0.05, 0.035]], {TRLNAME: 'Fern Lake Trail'})],
    // a winding trail in two pieces, the second stored backwards: its bends are too sharp for a name to follow the line itself
    tnm: [line(zigzag.slice(0, 31), {name: 'County Open Space Trail'}), line(zigzag.slice(30).reverse(), {name: 'County Open Space Trail'})]}}
};
const BUILT = '2026-12-11T18:00:00.000Z';
function makeArchives(dir) {
  const archives = {};
  for (const [name, A] of Object.entries(ARCH)) {
    const file = `${name}-20261211-1800.pmtiles`, args = ['-o', path.join(dir, file), '--force', '-q', '-Z', String(A.z[0]), '-z', String(A.z[1])];
    const layers = {};
    for (const [id, feats] of Object.entries(A.layers)) {
      const f = path.join(dir, `${name}-${id}.ndjson`);
      fs.writeFileSync(f, feats.map(x => JSON.stringify(x)).join('\n') + '\n');
      args.push('-L', `${id}:${f}`);
      layers[id] = {count: feats.length};
    }
    execFileSync(TC, args);
    archives[name] = {file, bytes: fs.statSync(path.join(dir, file)).size, minzoom: A.z[0], maxzoom: A.z[1], built: BUILT, layers};
  }
  return {v: 1, built: BUILT, archives, status: {}};
}

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
// opt: noTiles (no tiles.json), z (start zoom), base, names
async function open(browser, dir, manifest, opt = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: 1, timezoneId: 'America/Denver'});
  await ctx.addInitScript(s => localStorage.setItem('reel-estate-v1', JSON.stringify(s)), {base: opt.base || 'topo', open: {}, view: {c: C, z: opt.z || 12}, names: opt.names !== false});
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
        return route.fulfill({contentType: 'application/json', body: JSON.stringify(manifest)});
      }
      const f = path.join(dir, name);
      if (!fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
      const buf = fs.readFileSync(f), r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || '');
      if (!r) return route.fulfill({status: 200, contentType: 'application/octet-stream', body: buf});
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    }
    if (/USGSTopo|USGSImageryOnly/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached|\/export$|\/tile\//.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(800);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const drawn = (page, layer, prop) => page.evaluate(([l, k]) => window.__map.getLayer(l) ? [...new Set(window.__map.queryRenderedFeatures({layers: [l]}).map(f => f.properties[k]))].map(String).sort() : null, [layer, prop]);
const count = (page, layer) => page.evaluate(l => window.__map.getLayer(l) ? window.__map.queryRenderedFeatures({layers: [l]}).length : -1, layer);
const visOf = (page, ids) => page.evaluate(i => i.map(id => window.__map.getLayer(id) ? window.__map.getLayoutProperty(id, 'visibility') : 'absent'), ids);
const zoomTo = async (page, z) => { await page.evaluate(zz => window.__map.jumpTo({center: [-105.80445, 40.62808], zoom: zz}), z); await settle(page); };
const toggle = (page, k) => page.evaluate(key => document.querySelector(`[data-l="${key}"]`).click(), k);
const note = (page, k) => page.$eval(`[data-note="${k}"]`, e => e.textContent);
const HYDRO = r => /USGSHydroCached/.test(r.path), NHD = r => /\/nhd\/MapServer\/export$/.test(r.path);
const BLMPIC = r => /BLM_Natl_SMA.*\/tile\//.test(r.path);
const CPWPIC = r => /LandAccess2025\/MapServer\/export$/.test(r.path), REGSPIC = r => /FishingInfo2025\/MapServer\/export$/.test(r.path);
const TRAILPIC = r => /transportation\/MapServer\/export$/.test(r.path) && /layers=show:37&/.test(r.search);
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-overlays-'));
  const manifest = makeArchives(dir);
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const a = await open(browser, dir, manifest);
  await test('Topo: the streams come from the archive with no names, and the USGS rivers picture is switched off', async () => {
    ok(JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'riv-canal', 'hydro', 'hydro-nl'])) === '["visible","visible","visible","none","none"]', JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'riv-canal', 'hydro', 'hydro-nl'])));
    ok(JSON.stringify(await drawn(a.page, 'riv', 'gnis_name')) === '["Cache la Poudre River","Joe Wright Creek"]', 'streams ' + JSON.stringify(await drawn(a.page, 'riv', 'gnis_name')));
    ok(JSON.stringify(await drawn(a.page, 'riv-canal', 'gnis_name')) === '["Larimer County Canal"]', 'canal at 12 ' + JSON.stringify(await drawn(a.page, 'riv-canal', 'gnis_name')));
    ok(await a.page.evaluate(() => window.__map.getLayer('riv').source + '/' + window.__map.getLayer('riv').sourceLayer) === 'riv/flowlines', 'source');
    ok(await a.page.evaluate(() => window.__map.getPaintProperty('riv', 'line-color')) === '#2f7fc6', 'Topo color');
    ok(await a.page.evaluate(() => { const o = window.__map.getLayersOrder(); return o.indexOf('riv') < o.indexOf('hydro') && o.indexOf('riv-int') < o.indexOf('hydro'); }), 'rivers not where the USGS rivers were');
    await a.page.screenshot({path: path.join(__dirname, 'overlays-topo-rivers.png')});
  });
  await test('Topo: canals and ditches only from zoom 12, thinner and apart from the streams', async () => {
    await zoomTo(a.page, 11.5);
    ok((await count(a.page, 'riv-canal')) === 0 && (await drawn(a.page, 'riv', 'gnis_name')).includes('Cache la Poudre River'), 'canal below 12');
    ok(!(await drawn(a.page, 'riv', 'gnis_name')).includes('Larimer County Canal'), 'canal drawn as a stream');
    await zoomTo(a.page, 12);
  });
  await test('Topo: a pipeline is left out; a small intermittent stream shows dashed from zoom 13', async () => {
    ok(!(await drawn(a.page, 'riv', 'fcode')).includes('42801'), 'pipeline drawn');
    ok((await count(a.page, 'riv-int')) === 0, 'small stream before zoom 13');
    await zoomTo(a.page, 13.5);
    ok(JSON.stringify(await drawn(a.page, 'riv-int', 'fcode')) === '["46003"]', 'intermittent ' + JSON.stringify(await drawn(a.page, 'riv-int', 'fcode')));
    ok(JSON.stringify(await a.page.evaluate(() => window.__map.getPaintProperty('riv-int', 'line-dasharray'))) === '[3,2]', 'not dashed');
  });
  await test('Topo below zoom 9: no rivers drawn on top of Topo\'s own, and the rivers checkbox says "zoom in"', async () => {
    await zoomTo(a.page, 8.5);
    ok((await count(a.page, 'riv')) === 0 && JSON.stringify(await visOf(a.page, ['hydro'])) === '["none"]', 'rivers below 9');
    ok(await note(a.page, 'hydro') === 'zoom in', JSON.stringify(await note(a.page, 'hydro')));
    await zoomTo(a.page, 12);
    ok(await note(a.page, 'hydro') === '', 'still says zoom in');
  });
  await test('Satellite with names: the USGS rivers and their names, as before', async () => {
    await a.page.click('[data-base="sat"]');
    await settle(a.page);
    ok(JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'hydro', 'hydro-nl'])) === '["none","none","visible","none"]', JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'hydro', 'hydro-nl'])));
    ok(await a.page.evaluate(() => window.__map.getLayer('hydro').maxzoom) === 24, 'USGS rivers cut off');
  });
  await test('Satellite with names off: the archive\'s streams in a lighter blue from zoom 9, USGS rivers only below 9, the NHD service never asked', async () => {
    await a.page.click('#names');
    await settle(a.page);
    ok(JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'hydro', 'hydro-nl'])) === '["visible","visible","visible","none"]', JSON.stringify(await visOf(a.page, ['riv', 'riv-int', 'hydro', 'hydro-nl'])));
    ok(await a.page.evaluate(() => window.__map.getLayer('hydro').maxzoom) === 9, 'USGS rivers past zoom 9');
    ok(await a.page.evaluate(() => window.__map.getPaintProperty('riv', 'line-color')) === '#6cc0ff', 'Satellite color');
    ok((await drawn(a.page, 'riv', 'gnis_name')).includes('Cache la Poudre River'), 'streams not drawn');
    ok(!a.reqs.some(NHD), 'asked the NHD service');
    await a.page.click('#names');
    await a.page.click('[data-base="topo"]');
    await settle(a.page);
  });

  // the seven kinds, their style and their rows are in public-land.test.js
  await test('Public land: BLM\'s federal land and CPW\'s properties from their two archives, and no picture of either asked for', async () => {
    await toggle(a.page, 'land');
    await settle(a.page);
    const ids = ['land', 'cpw', 'land-fed', 'land-co', 'land-fed-line', 'land-co-line'];
    ok(JSON.stringify(await visOf(a.page, ids)) === '["absent","absent","visible","visible","visible","visible"]', JSON.stringify(await visOf(a.page, ids)));
    ok(JSON.stringify(await drawn(a.page, 'land-fed', 'ADMIN_AGENCY_CODE')) === '["USFS"]' && JSON.stringify(await drawn(a.page, 'land-co', 'PropType')) === '["Fishing Access","SWA","State Park"]',
      JSON.stringify([await drawn(a.page, 'land-fed', 'ADMIN_AGENCY_CODE'), await drawn(a.page, 'land-co', 'PropType')]));
    ok(!a.reqs.some(CPWPIC) && !a.reqs.some(BLMPIC), 'picture asked for');
    ok(await note(a.page, 'land') === '', 'note ' + await note(a.page, 'land'));
  });
  await test('special regulations: stretch, lake and property from the archive; end markers from zoom 11, rotated by ANGLE; no CPW picture', async () => {
    await toggle(a.page, 'regs');
    await settle(a.page);
    ok(JSON.stringify(await visOf(a.page, ['regs', 'regs-lake', 'regs-prop', 'regs-line', 'regs-end'])) === '["absent","visible","visible","visible","visible"]', JSON.stringify(await visOf(a.page, ['regs', 'regs-lake', 'regs-prop', 'regs-line', 'regs-end'])));
    for (const l of ['regs-line', 'regs-lake', 'regs-prop']) ok((await count(a.page, l)) > 0, `${l} not drawn`);
    ok(JSON.stringify(await drawn(a.page, 'regs-end', 'ANGLE')) === '["260","80"]', 'end markers ' + JSON.stringify(await drawn(a.page, 'regs-end', 'ANGLE')));
    ok(await a.page.evaluate(() => window.__map.hasImage('regs-end') && window.__map.getLayoutProperty('regs-end', 'icon-rotation-alignment') === 'map'), 'marker image or rotation');
    await zoomTo(a.page, 10.5);
    ok((await count(a.page, 'regs-end')) === 0 && (await count(a.page, 'regs-line')) > 0, 'end markers below zoom 11');
    ok(!a.reqs.some(REGSPIC), 'CPW regulations picture asked for');
    await zoomTo(a.page, 12);
  });
  await test('Trails: one switch draws all three layers of the archive in one style, with a name on a winding local trail; no USGS trails picture', async () => {
    await toggle(a.page, 'trails');
    await settle(a.page);
    ok(await a.page.evaluate(() => document.querySelectorAll('[data-l="trails"]').length === 1 && !document.querySelector('[data-l="usfs"], [data-l="nps"], [data-l="other"]')), 'more than one trails checkbox');
    const ids = ['tnm', 'nps', 'usfs'].flatMap(k => [`t-${k}-case`, `t-${k}`, `t-${k}-label`]);
    ok((await visOf(a.page, ids)).every(v => v === 'visible') && (await visOf(a.page, ['t-tnm-pic']))[0] !== 'visible', JSON.stringify(await visOf(a.page, [...ids, 't-tnm-pic'])));
    const paint = await a.page.evaluate(() => ['tnm', 'nps', 'usfs'].map(k => JSON.stringify([window.__map.getStyle().layers.find(l => l.id === `t-${k}`).paint, window.__map.getStyle().layers.find(l => l.id === `t-${k}-case`).paint])));
    ok(new Set(paint).size === 1 && /#e8590c/.test(paint[0]) && /line-dasharray/.test(paint[0]), paint.join(' '));
    ok(JSON.stringify(await drawn(a.page, 't-tnm', 'label')) === '["County Open Space Trail"]', JSON.stringify(await drawn(a.page, 't-tnm', 'label')));
    ok((await count(a.page, 't-tnm-label')) === 0, 'named below zoom 12.5');
    await zoomTo(a.page, 13);
    ok(await a.page.evaluate(() => ['tnm', 'nps', 'usfs'].every(k => window.__map.getLayoutProperty(`t-${k}-label`, 'symbol-spacing') === 240)), 'names too far apart to miss an icon');
    ok(JSON.stringify(await drawn(a.page, 't-tnm-label', 'label')) === '["County Open Space Trail"]', 'no name on the winding trail: ' + JSON.stringify(await drawn(a.page, 't-tnm-label', 'label')));
    await a.page.screenshot({path: path.join(__dirname, 'overlays-trail-names.png')});
    await zoomTo(a.page, 12);
    ok(!a.reqs.some(TRAILPIC), 'USGS trails picture asked for');
    await a.page.screenshot({path: path.join(__dirname, 'overlays-topo-all.png')});
  });
  await test('"zoom in" where a layer really starts: regulations below 7, Trails below 9, Public land nowhere, and not above; other agencies\' trails wait for zoom 12', async () => {
    await zoomTo(a.page, 11.5);
    ok((await count(a.page, 't-tnm')) === 0 && (await count(a.page, 't-usfs')) > 0 && await note(a.page, 'trails') === '', `at 11.5: ${await count(a.page, 't-tnm')} ${await count(a.page, 't-usfs')} ${await note(a.page, 'trails')}`);
    await zoomTo(a.page, 8.5);
    ok(await note(a.page, 'trails') === 'zoom in' && await note(a.page, 'regs') === '' && await note(a.page, 'land') === '', 'at 8.5: ' + JSON.stringify([await note(a.page, 'trails'), await note(a.page, 'regs'), await note(a.page, 'land')]));
    await zoomTo(a.page, 6.5);
    ok(await note(a.page, 'regs') === 'zoom in' && await note(a.page, 'land') === '', 'at 6.5: ' + JSON.stringify([await note(a.page, 'regs'), await note(a.page, 'land')]));
    // the map's Colorado bounds may not let it zoom out this far in this window
    await zoomTo(a.page, 5.5);
    const z = await a.page.evaluate(() => window.__map.getZoom());
    ok(await note(a.page, 'land') === '', `at ${z}: ` + JSON.stringify(await note(a.page, 'land')));
    ok(await a.page.evaluate(() => [window.__map.getSource('pmo-land').minzoom, window.__map.getSource('pmo-cpw').minzoom].join()) === '0,0', 'public land draws at every zoom, below 6 from the zoom 6 tiles');
    await zoomTo(a.page, 12);
    ok([await note(a.page, 'trails'), await note(a.page, 'regs'), await note(a.page, 'land')].every(t => t === ''), 'notes at 12');
  });
  await test('the archives are read in byte ranges; the section switches hide the new layers; no page errors', async () => {
    const files = a.reqs.filter(r => r.path.endsWith('.pmtiles'));
    ok(files.length >= 3 && files.every(r => /^bytes=\d+-\d+$/.test(r.range || '')), files.map(r => r.range).join());
    await a.page.evaluate(() => document.querySelector('[data-g="access"]').click());
    ok((await visOf(a.page, ['land-fed', 'land-co', 'land-fed-line', 'land-co-line', 't-tnm', 't-usfs', 't-nps-label'])).every(v => v === 'none'), JSON.stringify(await visOf(a.page, ['land-fed', 'land-co', 'land-fed-line', 'land-co-line', 't-tnm', 't-usfs', 't-nps-label'])));
    await a.page.evaluate(() => document.querySelector('[data-g="fish"]').click());
    ok((await visOf(a.page, ['regs-lake', 'regs-prop', 'regs-line', 'regs-end'])).every(v => v === 'none'), 'regulations still shown');
    ok(!a.errors.length, a.errors.join(' | '));
  });
  await a.ctx.close();

  // without tiles.json: the server pictures, as before
  const b = await open(browser, dir, manifest, {noTiles: true});
  await test('without the tiles: Topo keeps the USGS rivers, and public land, regulations and other agencies\' trails come as server pictures', async () => {
    ok(JSON.stringify(await visOf(b.page, ['hydro', 'riv'])) === '["visible","absent"]', JSON.stringify(await visOf(b.page, ['hydro', 'riv'])));
    ok(b.reqs.some(HYDRO), 'no USGS rivers');
    for (const k of ['land', 'regs', 'trails']) await toggle(b.page, k);
    await settle(b.page);
    ok(JSON.stringify(await visOf(b.page, ['land', 'cpw', 'regs', 't-tnm-pic', 'land-fed', 'regs-line'])) === '["visible","visible","visible","visible","absent","absent"]',
      JSON.stringify(await visOf(b.page, ['land', 'cpw', 'regs', 't-tnm-pic', 'land-fed', 'regs-line'])));
    ok(b.reqs.some(BLMPIC) && b.reqs.some(CPWPIC) && b.reqs.some(REGSPIC) && b.reqs.some(TRAILPIC), 'pictures not asked for');
    // the same trails as the archive's: not the Forest Service's or Park Service's, and no snow routes
    const defs = b.reqs.filter(TRAILPIC).map(r => JSON.parse(/layerDefs=(\{.*?\})&/.exec(r.search)[1])['37']);
    ok(defs.every(d => /^sourceoriginator NOT IN \('.*Forest Service.*'\) AND trailtype <> 'Snow Trail'$/.test(d) && /National Park Service/.test(d)), defs[0]);
    const asked = b.reqs.filter(r => /\/query$/.test(r.path));
    ok(asked.some(r => /EDW_TrailNFSPublish_01/.test(r.path) && /trail_type='TERRA'/.test(r.search)) && asked.some(r => /National_Park_Service_Trails/.test(r.path)), 'the Forest Service and Park Service lines not asked for');
    await toggle(b.page, 'trails');
    ok((await visOf(b.page, ['t-tnm-pic', 't-usfs', 't-nps'])).every(v => v === 'none'), 'still shown when switched off');
    await toggle(b.page, 'trails');
    await b.page.click('[data-base="sat"]');
    await b.page.click('#names');
    await settle(b.page);
    ok(JSON.stringify(await visOf(b.page, ['hydro-nl'])) === '["visible"]' && b.reqs.some(NHD), 'Satellite without names: the NHD drawing');
    ok(!b.errors.length, b.errors.join(' | '));
  });
  await b.ctx.close();

  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
