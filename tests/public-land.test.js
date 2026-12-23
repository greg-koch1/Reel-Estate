// The one Public land layer (December 2026), which replaced "Public land" and "CPW wildlife areas and access": federal land from the land
// archive and CPW's properties from the cpw archive, seven kinds in one style, each with its own checkbox. Real, self-hosted MapLibre with
// small land and cpw archives built here with tippecanoe and served with byte ranges, as the tiles site serves them.
// - The style: one fill opacity, outline width and outline opacity for all seven, each outline in its fill's color, none below zoom 8,
//   the same on Topo and Satellite; the drawing order; what is never drawn (unleased state, local, tribal, military, private land).
// - The rows: each switches its own fill and outline, the mixed state and "5 of 7", the picks kept or reset, the caption, the keyboard.
// - Links: &land= with some rows off, and old links with land, cpw or both.
// - The fallback to BLM's and CPW's pictures when either archive is missing; the regulations and cutthroat layers, which share the cpw
//   archive, unchanged.
// SITE defaults to the repository root; TIPPECANOE to tippecanoe on the PATH.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync} = require('child_process');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const TC = process.env.TIPPECANOE || String(require('child_process').spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
if (!fs.existsSync(TC)) { console.log(`SKIP public-land test: no tippecanoe at ${TC} (set TIPPECANOE)`); process.exit(0); }
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;

// what the brief asks for: the key's rows in order, each with its short name in links, its color and its source's values
const KINDS = [
  ['fs', 'Forest Service', '#4fae3a', ['USFS']],
  ['blm', 'Bureau of Land Management', '#f7c600', ['BLM']],
  ['nps', 'National Park Service', '#8a4513', ['NPS']],
  ['fed', 'Other federal land', '#16c5cf', ['FWS', 'USFW', 'USBR', 'BOR', 'OTHFE']],
  ['sp', 'State park or recreation area', '#2a74f5', ['SP', 'State Park', 'Recreation Area']],
  ['swa', 'State wildlife area or fishing access', '#5f16ab', ['SWA', 'Fishing Access']],
  ['stl', 'Leased state trust land', '#5b6b7d', ['STL']]
];
const IDS = KINDS.map(k => k[0]), FED = new Set(['fs', 'blm', 'nps', 'fed']);
const NOTFED = ['ST', 'LG', 'BIA', 'DOD', 'PVT', 'UND'], NOTCPW = ['SFU', 'SAA', 'WWA', 'Other', 'Hunting Access (Non-STL)'];
const BLANK = 'Blank land is private or usually closed to the public.', HIDDEN = 'Some public land is hidden.';
const TRUST = 'Leased trust land is usually open only September through February, to people hunting or fishing.';

// ---------- a grid of squares around Big South trailhead, one for each value of each source ----------
const C = [-105.80445, 40.62808];
const at = (dx, dy) => [+(C[0] + dx).toFixed(6), +(C[1] + dy).toFixed(6)];
const box = (cx, cy, r, p) => ({type: 'Feature', properties: p, geometry: {type: 'Polygon', coordinates: [[at(cx - r, cy - r), at(cx + r, cy - r), at(cx + r, cy + r), at(cx - r, cy + r), at(cx - r, cy - r)]]}});
const line = (pts, p) => ({type: 'Feature', properties: p, geometry: {type: 'LineString', coordinates: pts.map(([x, y]) => at(x, y))}});
const cell = (i, y) => [-0.026 + (i % 7) * 0.012, y - Math.floor(i / 7) * 0.012];
const fedVals = [...KINDS.filter(k => FED.has(k[0])).flatMap(k => k[3]), ...NOTFED], cpwVals = [...KINDS.filter(k => !FED.has(k[0])).flatMap(k => k[3]), ...NOTCPW];
const EASE = [0.034, -0.02]; // a fishing easement on land BLM calls private
const ON = [0.046, -0.02]; // a wildlife area on national forest
const ARCH = {
  land: {z: [5, 13], layers: {sma: [...fedVals.map((v, i) => box(...cell(i, 0.03), 0.004, {ADMIN_AGENCY_CODE: v})), box(...EASE, 0.005, {ADMIN_AGENCY_CODE: 'PVT'}), box(...ON, 0.005, {ADMIN_AGENCY_CODE: 'USFS'})]}},
  cpw: {z: [6, 14], layers: {
    cpw_land: [...cpwVals.map((v, i) => box(...cell(i, -0.008), 0.004, {PropName: `The ${v}`, PropType: v})), box(...EASE, 0.002, {PropName: 'An easement', PropType: 'Fishing Access'}), box(...ON, 0.002, {PropName: 'Forest SWA', PropType: 'SWA'})],
    regs_streams: [line([[-0.03, 0.01], [0.03, 0.01]], {LOC_ID: 12})],
    regs_lakes: [box(0, 0.005, 0.002, {LOC_ID: 13})],
    regs_properties: [box(0.01, 0.005, 0.002, {LOC_ID: 14})],
    regs_ends: [{type: 'Feature', properties: {LOC_ID: 12, ANGLE: 80}, geometry: {type: 'Point', coordinates: at(-0.03, 0.01)}}],
    cutthroat: [box(-0.012, 0.005, 0.002, {})], native: [box(-0.02, 0.005, 0.002, {})]}}
};
function makeArchives(dir) {
  const archives = {}, built = `${new Date().getFullYear()}-01-05T18:00:00.000Z`;
  for (const [name, A] of Object.entries(ARCH)) {
    const file = `${name}-20260105-1800.pmtiles`, args = ['-o', path.join(dir, file), '--force', '-q', '-Z', String(A.z[0]), '-z', String(A.z[1])], layers = {};
    for (const [id, feats] of Object.entries(A.layers)) {
      const f = path.join(dir, `${name}-${id}.ndjson`);
      fs.writeFileSync(f, feats.map(x => JSON.stringify(x)).join('\n') + '\n');
      args.push('-L', `${id}:${f}`); layers[id] = {count: feats.length};
    }
    execFileSync(TC, args);
    archives[name] = {file, bytes: fs.statSync(path.join(dir, file)).size, minzoom: A.z[0], maxzoom: A.z[1], built, layers};
  }
  return {v: 1, built, archives, status: {}};
}
function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
// a key as BLM's and CPW's servers send it, in part
const PIX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const legend = l => ({layers: l.map(([layerId, layerName, labels]) => ({layerId, layerName, legend: labels.map(label => ({label, imageData: PIX, contentType: 'image/png'}))}))});
const LEGENDS = {sma: legend([[23, 'BLM', ['US Bureau of Land Management (BLM)']], [21, 'State', ['State']]]), cpw: legend([[0, 'Land access', ['SWA', 'STL']]])};
const pane = dir => path.join(__dirname, dir);
// opt: without (archives left out of tiles.json, or broken: a list, or 'all' for no tiles.json), hash, z, phone, dark, ctx, own (what the spot is: {sma, cpw})
async function open(browser, dir, manifest, opt = {}) {
  const ctx = opt.ctx || await browser.newContext({viewport: opt.phone ? {width: 390, height: 844} : {width: 1280, height: 860}, isMobile: !!opt.phone, hasTouch: !!opt.phone, deviceScaleFactor: 1, colorScheme: opt.dark ? 'dark' : 'light', timezoneId: 'America/Denver'});
  const page = await ctx.newPage(), reqs = [], errors = [];
  await page.addInitScript(s => { if (!localStorage.getItem('reel-estate-v1')) localStorage.setItem('reel-estate-v1', s); }, JSON.stringify({base: 'topo', open: {access: true}, view: {c: C, z: opt.z || 12}, names: true}));
  await page.addInitScript(() => { window.__clip = null; Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async t => { window.__clip = t; }}}); });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  const out = opt.without || [];
  await page.route('**/*', async route => {
    const url = route.request().url(), u = new URL(url), p = decodeURIComponent(u.pathname), json = (b, status = 200) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(b)});
    if (/^(data|blob):/.test(url)) return route.continue();
    reqs.push({host: u.host, path: p, search: decodeURIComponent(u.search), range: route.request().headers().range});
    if (u.host === 'reel.test') return sendFile(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (u.host === 'greg-koch1.github.io' && p.startsWith('/reel-estate-tiles/')) {
      if (p.endsWith('/tiles.json')) return out === 'all' ? json({}, 404) : json({...manifest, archives: Object.fromEntries(Object.entries(manifest.archives).filter(([k]) => !out.includes(k)))});
      const buf = fs.readFileSync(path.join(dir, path.basename(p))), r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || '');
      // broken: the file is there but doesn't read in ranges
      if (!r || (opt.broken || []).some(k => path.basename(p).startsWith(k))) return route.fulfill({status: 200, contentType: 'application/octet-stream', body: 'no ranges'});
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    }
    if (/\/legend$/.test(p)) return json(/BLM_Natl_SMA/.test(p) ? LEGENDS.sma : /LandAccess2025/.test(p) ? LEGENDS.cpw : {layers: []});
    if (/USGSTopo|USGSImageryOnly/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached|\/export$|\/tile\//.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    const spot = props => json({type: 'FeatureCollection', features: props ? [{type: 'Feature', geometry: null, properties: props}] : []});
    if (/BLM_Natl_SMA.*\/1\/query$/.test(p) && opt.own) return spot(opt.own.sma && {ADMIN_AGENCY_CODE: opt.own.sma});
    if (/LandAccess2025\/MapServer\/0\/query$/.test(p) && opt.own) return spot(opt.own.cpw && {PropName: opt.own.cpw, CPW_URL: null});
    if (/\/query$/.test(p)) return spot(null);
    return json({}, 404);
  });
  await page.goto('https://reel.test/' + (opt.hash || ''));
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  if (opt.hash) await page.waitForFunction(() => /&on=/.test(location.hash) && document.querySelector('[data-l="land"]').checked, null, {timeout: 60000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(500);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const LAYERS = ['land-fed', 'land-co', 'land-fed-line', 'land-co-line'];
const field = id => /fed/.test(id) ? 'ADMIN_AGENCY_CODE' : 'PropType';
const drawn = (page, id) => page.evaluate(([l, k]) => window.__map.getLayer(l) ? [...new Set(window.__map.queryRenderedFeatures({layers: [l]}).map(f => f.properties[k]))].sort() : null, [id, field(id)]);
const valsOf = (ids, fed) => KINDS.filter(k => ids.includes(k[0]) && FED.has(k[0]) === fed).flatMap(k => k[3]).sort();
const visOf = (page, ids) => page.evaluate(i => i.map(id => window.__map.getLayer(id) ? window.__map.getLayoutProperty(id, 'visibility') : 'absent').join(), ids);
const main = async page => { await page.evaluate(() => document.querySelector('[data-l="land"]').click()); await settle(page); };
const row = async (page, ...ids) => { for (const id of ids) await page.evaluate(k => document.querySelector(`[data-land="${k}"]`).click(), id); await settle(page); };
const panel = page => page.evaluate(() => {
  const m = document.querySelector('[data-l="land"]'), box = document.querySelector('[data-key="land"]'), seen = el => !!el && el.offsetParent !== null;
  return {on: m.checked, mixed: m.indeterminate, count: document.querySelector('#landcount').textContent.trim(), open: seen(box), rows: [...document.querySelectorAll('[data-land]')].filter(seen).map(x => x.dataset.land).join(),
    picked: [...document.querySelectorAll('[data-land]')].filter(x => x.checked).map(x => x.dataset.land).join(), cap: seen(document.querySelector('#landcap')) ? document.querySelector('#landcap').textContent : '',
    section: document.querySelector('[data-grp="access"] .gcount').textContent, note: document.querySelector('[data-note="land"]').textContent};
});
const ok = (c, m) => { if (!c) throw new Error(m); };
const same = (a, b, m = '') => ok(JSON.stringify(a) === JSON.stringify(b), `${m} ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);
// the picked kinds and nothing else are drawn, fill and outline alike
async function draws(page, ids, m) {
  for (const l of LAYERS) same(await drawn(page, l) || [], valsOf(ids, /fed/.test(l)), `${m}: ${l}`);
}
const copy = async page => { await page.evaluate(() => { window.__clip = null; document.querySelector('.copyview').click(); }); await page.waitForFunction(() => window.__clip); return page.evaluate(() => window.__clip); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-public-land-')), manifest = makeArchives(dir);
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const RD = (() => { const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'), m = /<script id="reel-data">([\s\S]*?)<\/script>/.exec(html); return m ? new Function(`${m[1]}; return ReelData;`)() : null; })();

  const A = await open(browser, dir, manifest), a = A.page;
  await test('one checkbox where Public land was, and none for CPW properties; off at first', async () => {
    same(await a.$$eval('#gb-access [data-l]', l => l.map(x => x.dataset.l)), ['closures', 'land', 'mvum', 'trails', 'rec']);
    ok(!/CPW wildlife areas/.test(await a.$eval('#panel', e => e.innerText)), 'the old name');
    const p = await panel(a);
    ok(!p.on && !p.mixed && !p.open && p.count === '' && p.section === '', JSON.stringify(p));
    ok(!A.reqs.some(r => /land-2026|cpw-2026/.test(r.path)), 'archives read before the layer is on');
  });
  await test('switched on: seven rows, all on, in order, with their names, and the caption; one layer in the section count', async () => {
    await main(a);
    const p = await panel(a);
    same([p.on, p.mixed, p.count, p.rows, p.picked, p.section, p.note], [true, false, '', IDS.join(), IDS.join(), '1 on', '']);
    same(p.cap, `${BLANK} ${TRUST}`);
    same(await a.$$eval('#landrows .wv', r => r.map(x => x.innerText.trim())), KINDS.map(k => k[1]));
    ok(await a.$eval('#landpics', e => e.hidden), "the pictures' keys are showing");
  });
  await test('every value in the table is drawn, fill and outline; unleased state, local, tribal, military and private land and CPW\'s other types are not', async () => {
    await draws(a, IDS, 'all on');
    for (const v of [...NOTFED, ...NOTCPW]) for (const l of LAYERS) ok(!(await drawn(a, l)).includes(v), `${v} in ${l}`);
    ok(!A.reqs.some(r => /\/export$|\/tile\//.test(r.path) && /BLM_Natl_SMA|LandAccess2025/.test(r.path)) && !A.reqs.some(r => /\/legend$/.test(r.path)), "BLM's or CPW's pictures or keys asked for");
    same(await visOf(a, ['land', 'cpw']), 'absent,absent');
  });
  await test('zoomed out past zoom 6, as a phone showing the whole state is, both sources are drawn from the zoom 6 tiles and nothing is read from zoom 5', async () => {
    const P = RD.pm, seen = [], bufs = {};
    for (const [k, v] of Object.entries(manifest.archives)) bufs[k] = P.archive(async (o, n) => new Uint8Array(fs.readFileSync(path.join(dir, v.file)).subarray(o, o + n)));
    for (const [z, m] of [[5, 'zoom 5'], [4, 'zoom 4']]) for (const S of [RD.FEDLAND, RD.STATES.co.land]) {
      const n = 2 ** (6 - z), t = P.spot(...C, z), types = new Set(S.kinds.flatMap(k => k.types)), parts = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) parts.push([await bufs[S.arch].tile(6, t.x * n + c, t.y * n + r), c, r]);
      const [L] = P.decode(P.join(parts, n, S.layer, p => types.has(p[S.field])));
      seen.push(...new Set(L.features.map(f => f.props[S.field])));
      ok(L.features.length && L.features.every(f => types.has(f.props[S.field])), `${m}: ${JSON.stringify(L.features.map(f => f.props))}`);
    }
    ok(seen.includes('USFS'), seen.join());
    // the page itself: the archive's own zoom 5 tile has private land in it, and the joined one doesn't
    const wide = await open(browser, dir, manifest, {phone: true, z: 5.2}), w = wide.page;
    await main(w);
    const got = await w.evaluate(() => ['pmo-land', 'pmo-cpw'].map(s => [window.__map.getSource(s).minzoom, window.__map.querySourceFeatures(s, {sourceLayer: s === 'pmo-land' ? 'sma' : 'cpw_land'}).length > 0]));
    same(got, [[0, true], [0, true]]);
    const types = await w.evaluate(() => [...new Set(window.__map.querySourceFeatures('pmo-land', {sourceLayer: 'sma'}).map(f => f.properties.ADMIN_AGENCY_CODE))]);
    ok(!types.some(t => NOTFED.includes(t)), `private or unleased land in the tiles: ${types}`);
    same(wide.errors, []);
    await wide.ctx.close();
  });
  await test('tiles joined into one are cut where they meet, keep their holes, and lose neither land nor its owner', async () => {
    const P = RD.pm, z = n => (n < 0 ? -2 * n - 1 : 2 * n), E = 4096;
    const geom = rings => { let x = 0, y = 0; return rings.flatMap(r => r.flatMap(([a, b], i) => { const d = [z(a - x), z(b - y)]; x = a; y = b; return i ? (i === 1 ? [(r.length - 1) * 8 + 2, ...d] : d) : [9, ...d]; }).concat(15)); };
    const sq = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], hole = (...q) => sq(...q).reverse();
    const tile = (...f) => P.encode([{name: 'sma', extent: E, version: 2, features: f.map(([who, ...r]) => ({type: 3, props: {who}, geom: geom(r)}))}]);
    // the same forest across the whole of both upper tiles, 80 units into the next each way as the archives' tiles are, with a hole in the left one
    const left = tile(['USFS', sq(-80, -80, E + 80, E + 80), hole(1000, 1000, 2000, 2000)], ['PVT', sq(0, 0, 500, 500)]), right = tile(['USFS', sq(-80, -80, E + 80, E + 80)], ['BLM', sq(-60, 100, -20, 140)], ['NPS', [[100, 100], [140, 100], [120, 100]]]);
    const [L] = P.decode(P.join([[left, 0, 0], [right, 1, 0], [null, 0, 1], [null, 1, 1]], 2, 'sma', p => p.who !== 'PVT'));
    same(L.features.map(f => f.props.who), ['USFS', 'USFS'], 'land past the cut, without area or not wanted');
    const hits = (x, y) => L.features.filter(f => P.covers(f.geom, x, y)).length;
    same(L.extent, 2 * E);
    same([hits(E - 0.5, 600.5), hits(E + 0.5, 600.5), hits(-40.5, 600.5), hits(2 * E + 40.5, 600.5), hits(1500.5, 1500.5), hits(999.5, 999.5), hits(600.5, E + 100.5)], [1, 1, 1, 1, 0, 1, 0]);
    same(P.join([[null, 0, 0]], 2, 'sma', () => true).length, 0);
  });
  await test('a fishing easement on land BLM calls private is drawn', async () => {
    const hit = await a.evaluate(([ll, ids]) => window.__map.queryRenderedFeatures(window.__map.project(ll), {layers: ids}).map(f => [f.layer.id, f.properties.PropType || f.properties.ADMIN_AGENCY_CODE]), [at(...EASE), LAYERS]);
    same(hit, [['land-co', 'Fishing Access']]);
  });
  await test('one style: the same fill opacity, outline width and outline opacity for all seven, each outline in its fill\'s color; no dashes or patterns', async () => {
    const S = await a.evaluate(L => L.map(id => { const s = window.__map.getStyle().layers.find(l => l.id === id); return {id, type: s.type, paint: s.paint, layout: s.layout, minzoom: s.minzoom}; }), LAYERS);
    for (const s of S.slice(0, 2)) ok(s.type === 'fill' && s.paint['fill-opacity'] === 0.3 && s.paint['fill-antialias'] === false && !('fill-pattern' in s.paint) && !('fill-outline-color' in s.paint), JSON.stringify(s));
    for (const s of S.slice(2)) {
      same([s.type, s.paint['line-opacity'], s.paint['line-width']], ['line', 0.9, ['interpolate', ['linear'], ['zoom'], 8, 0.5, 10, 1.2, 13, 1.8]], s.id);
      ok(s.minzoom === 8 && !('line-dasharray' in s.paint), JSON.stringify(s));
    }
    for (const [i, j] of [[0, 2], [1, 3]]) same(S[i].paint['fill-color'], S[j].paint['line-color'], S[i].id);
    // the colors as the map works them out, for each value of each kind
    for (const [id, , hex, vals] of KINDS) {
      const l = FED.has(id) ? 'land-fed' : 'land-co', rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      const got = await a.evaluate(([l, f, vals]) => vals.flatMap(v => [[l, 'fill-color'], [`${l}-line`, 'line-color']].map(([x, p]) => window.__map.getLayer(x).paint.get(p).evaluate({properties: {[f]: v}}, {}, {}, {zoom: 12}).toString())), [l, field(l), vals]);
      ok(got.every(c => { const m = c.match(/[\d.]+/g).map(Number); return rgb.every((v, i) => Math.round(m[i]) === v); }), `${id}: ${got} not ${rgb}`);
    }
  });
  await test('the order: federal fills, CPW fills, federal outlines, CPW outlines, all under the rivers, trails, roads and labels', async () => {
    const o = await a.evaluate(() => window.__map.getLayersOrder()), i = LAYERS.map(l => o.indexOf(l));
    ok(i.every((x, n) => x >= 0 && (!n || x === i[n - 1] + 1)), JSON.stringify(i));
    for (const l of ['hydro', 'regs', 't-usfs', 'mvum', 'gold', 'rec', 'b-place1', 'burn-fill']) ok(o.indexOf(l) > i[3], `${l} is under the land`);
    ok(o.indexOf('b-roads') < i[0] && o.indexOf('hill') < i[0], 'the land is under the base map');
    const top = await a.evaluate(([ll, ids]) => window.__map.queryRenderedFeatures(window.__map.project(ll), {layers: ids}).map(f => f.layer.id), [at(...ON), LAYERS]);
    same(top, ['land-co', 'land-fed'], 'a wildlife area on national forest, top first');
  });
  await test('no outlines below zoom 8, and the fills go on to the whole state; "zoom in" only where neither archive draws', async () => {
    const zoomTo = async z => { await a.evaluate(([c, z]) => window.__map.jumpTo({center: c, zoom: z}), [C, z]); await settle(a); };
    await zoomTo(7.9);
    same([(await drawn(a, 'land-fed-line')).length, (await drawn(a, 'land-co-line')).length], [0, 0], 'outlines at 7.9');
    ok((await drawn(a, 'land-fed')).length > 0, 'no fills at 7.9');
    await zoomTo(8.2);
    ok((await drawn(a, 'land-fed-line')).length > 0, 'no outlines at 8.2');
    ok((await panel(a)).note === '', (await panel(a)).note);
    await zoomTo(12);
  });
  await test('the same on Satellite', async () => {
    const paint = () => a.evaluate(L => JSON.stringify(window.__map.getStyle().layers.filter(l => L.includes(l.id)).map(l => [l.id, l.paint, l.filter])), LAYERS), topo = await paint();
    await a.click('[data-base="sat"]'); await settle(a);
    ok(await paint() === topo, 'another style on Satellite');
    await draws(a, IDS, 'Satellite');
    await a.screenshot({path: pane('public-land-satellite.png')});
    await a.click('[data-base="topo"]'); await settle(a);
    await a.screenshot({path: pane('public-land-topo.png')});
  });
  await test('the swatches use the map\'s fill and outline on white', async () => {
    const got = await a.$$eval('#landrows .mk', m => m.map(x => { const s = getComputedStyle(x); return [s.borderTopColor, s.backgroundImage, s.backgroundColor, s.borderTopStyle]; }));
    KINDS.forEach(([id, , hex], i) => {
      const c = [1, 3, 5].map(j => parseInt(hex.slice(j, j + 2), 16)).join(', ');
      ok(got[i][0] === `rgba(${c}, 0.9)` && got[i][1].split(`rgba(${c}, 0.3)`).length === 3 && got[i][2] === 'rgb(255, 255, 255)' && got[i][3] === 'solid', `${id}: ${got[i]}`);
    });
  });
  await test('each row hides and shows only its own land, fill and outline together', async () => {
    for (const id of IDS) {
      await row(a, id);
      await draws(a, IDS.filter(x => x !== id), `without ${id}`);
      const p = await panel(a);
      same([p.on, p.mixed, p.count, p.section], [true, true, '6 of 7', '1 on'], id);
      await row(a, id);
    }
    await draws(a, IDS, 'all back');
    same([(await panel(a)).mixed, (await panel(a)).count], [false, '']);
  });
  await test('two rows off: the mixed state, "5 of 7", the caption, and the rows dimmed but still there', async () => {
    await row(a, 'blm', 'stl');
    const p = await panel(a);
    same([p.mixed, p.count, p.rows, p.picked, p.cap], [true, '5 of 7', IDS.join(), 'fs,nps,fed,sp,swa', HIDDEN]);
    const css = await a.$$eval('#landrows .wv', r => r.map(x => [x.querySelector('input').dataset.land, getComputedStyle(x).color, getComputedStyle(x.querySelector('.mk')).opacity]));
    const on = css.find(c => c[0] === 'fs'), off = css.find(c => c[0] === 'blm');
    ok(off[1] !== on[1] && Number(off[2]) < 1 && on[2] === '1', JSON.stringify([on, off]));
    ok(await a.$eval('[data-l="land"]', e => e.matches(':indeterminate') && e.closest('label').innerText.replace(/\s+/g, ' ').trim() === 'Public land 5 of 7'), 'the checkbox\'s name');
    await row(a, 'stl');
    same((await panel(a)).cap, `${HIDDEN} ${TRUST}`, 'with leased trust land back');
    await row(a, 'stl');
    await a.screenshot({path: pane('public-land-rows.png')});
  });
  await test('clicking the mixed checkbox turns the layer off, and on again with the same picks; so does the section switch', async () => {
    await main(a);
    let p = await panel(a);
    same([p.on, p.mixed, p.open, p.count, p.section], [false, false, false, '', '']);
    same(await visOf(a, LAYERS), 'none,none,none,none');
    await main(a);
    p = await panel(a);
    same([p.on, p.mixed, p.count, p.picked], [true, true, '5 of 7', 'fs,nps,fed,sp,swa']);
    await draws(a, ['fs', 'nps', 'fed', 'sp', 'swa'], 'on again');
    await a.evaluate(() => document.querySelector('[data-g="access"]').click());
    same([await visOf(a, LAYERS), (await panel(a)).section, (await panel(a)).open], ['none,none,none,none', '1 hidden', false]);
    await a.evaluate(() => document.querySelector('[data-g="access"]').click()); await settle(a);
    same((await panel(a)).picked, 'fs,nps,fed,sp,swa');
  });
  await test('with one source\'s rows all off, its layers are off too', async () => {
    await row(a, 'fs', 'nps', 'fed');
    same(await visOf(a, LAYERS), 'none,visible,none,visible');
    await draws(a, ['sp', 'swa'], 'CPW only');
    ok(!/Leased/.test((await panel(a)).cap), 'caption');
  });
  await test('switching the last row off turns the layer off and moves the keyboard to its checkbox; on again it shows all seven', async () => {
    await row(a, 'sp');
    await a.focus('[data-land="swa"]'); await a.keyboard.press('Space'); await settle(a);
    let p = await panel(a);
    same([p.on, p.mixed, p.open, p.section], [false, false, false, '']);
    same(await visOf(a, LAYERS), 'none,none,none,none');
    ok(await a.evaluate(() => document.activeElement === document.querySelector('[data-l="land"]')), 'focus');
    await a.keyboard.press('Space'); await settle(a);
    p = await panel(a);
    same([p.on, p.mixed, p.picked, p.cap], [true, false, IDS.join(), `${BLANK} ${TRUST}`]);
    await draws(a, IDS, 'all seven');
  });
  await test('the rows work from the keyboard, in a group named "Public land"', async () => {
    await a.focus('[data-l="land"]');
    const seen = [];
    for (let i = 0; i < 9; i++) { await a.keyboard.press('Tab'); const k = await a.evaluate(() => document.activeElement.dataset.land); if (k) seen.push(k); }
    same(seen.join(), IDS.join(), 'tab order');
    await a.focus('[data-land="nps"]'); await a.keyboard.press('Space'); await settle(a);
    ok((await panel(a)).count === '6 of 7', 'Space');
    await a.keyboard.press('Space'); await settle(a);
    same(await a.$eval('[data-land]', e => { const g = e.closest('[role="group"]'); return [g.getAttribute('aria-label'), g.querySelectorAll('[data-land]').length]; }), ['Public land', 7]);
    await a.getByRole('group', {name: 'Public land'}).getByRole('checkbox', {name: 'Other federal land'}).waitFor({timeout: 2000});
  });
  await test('the (i) note: both sources with their links and schedules, what isn\'t colored, and when the copies were made', async () => {
    await a.click('[aria-controls="about-land"]');
    const t = await a.$eval('#about-land', e => e.innerText.replace(/\s+/g, ' '));
    for (const re of [/BLM national SMA dataset · CPW Fishing Atlas \(Colorado\)/, /BLM SMA map service · CPW land access map service/, /BLM updates its map as land records change, and CPW as its properties change/, /refreshes its copies of both weekly/,
      /City and county land, tribal land, military land and state land CPW doesn't lease aren't colored\. Click any spot to see what BLM's map says/, /Small private inholdings can be missing/, /Each property has its own rules/, /links to the land's page/,
      /Drawn from TopoTrout's copies, made Jan 5\./]) ok(re.test(t), `${re} not in ${t}`);
    ok(!/Reel Estate/.test(t) && t.split('TopoTrout map tiles').length === 2, t);
    ok(await a.$eval('[aria-controls="about-land"]', e => e.getAttribute('aria-label')) === 'About Public land', 'button name');
    await a.click('[aria-controls="about-land"]');
  });
  await test('special regulations and cutthroat waters, which share the cpw archive, draw as before and don\'t follow the rows', async () => {
    await a.evaluate(() => { for (const k of ['regs', 'cutt']) document.querySelector(`[data-l="${k}"]`).click(); }); await settle(a);
    const style = () => a.evaluate(() => { const o = window.__map.getStyle().layers.filter(l => /^(regs|cutt)/.test(l.id)); return o.map(l => [l.id, l['source-layer'], l.layout && l.layout.visibility, JSON.stringify(l.paint)]); }), s = await style();
    const by = id => s.find(x => x[0] === id);
    ok(['regs-lake', 'regs-prop', 'regs-line', 'regs-end', 'cutt-fill', 'cutt2-fill'].every(id => by(id) && by(id)[2] === 'visible'), JSON.stringify(s));
    ok(/#cd6666/.test(by('regs-line')[3]) && /#d79e9e/.test(by('regs-lake')[3]) && by('regs-line')[1] === 'regs_streams' && by('cutt-fill')[1] === 'cutthroat' && by('cutt2-fill')[1] === 'native', JSON.stringify(s));
    const n = () => a.evaluate(() => ['regs-lake', 'regs-prop', 'regs-line', 'regs-end', 'cutt-fill', 'cutt2-fill'].map(l => window.__map.queryRenderedFeatures({layers: [l]}).length > 0).join());
    same(await n(), 'true,true,true,true,true,true');
    await row(a, 'sp', 'swa', 'stl');
    ok(JSON.stringify(await style()) === JSON.stringify(s) && await n() === 'true,true,true,true,true,true', 'changed with the rows');
    await main(a);
    ok(await n() === 'true,true,true,true,true,true', 'gone with the layer');
    await main(a); await row(a, 'sp', 'swa', 'stl');
    ok(!A.errors.length, A.errors.join(' | '));
  });
  let some;
  await test('Copy link: all seven on leaves the setting out; some off writes the ones that are on', async () => {
    const all = await copy(a);
    ok(/&on=[^&]*\bland\b/.test(all) && !/&land=/.test(all) && !/cpw/.test(all), all);
    await row(a, ...IDS.filter(x => !['blm', 'swa'].includes(x)));
    some = await copy(a);
    ok(/&land=blm,swa(&|$)/.test(some), some);
    await main(a);
    ok(!/&land=/.test(await copy(a)), 'off, but still in the link');
    await main(a);
  });
  await test('a new visit starts with the layer off, then with all seven', async () => {
    await a.waitForTimeout(500);
    const B = await open(browser, dir, manifest, {ctx: A.ctx});
    ok(!(await panel(B.page)).on, 'on at the start');
    await main(B.page);
    same((await panel(B.page)).picked, IDS.join());
    await B.page.close();
  });
  await A.ctx.close();

  await test('links: some rows, unknown names, no known names, all seven, and old ones with land, cpw and both', async () => {
    const V = `#12/${C[1]}/${C[0]}&on=hydro,`, all = IDS.join();
    for (const [h, want, count] of [[`#${some.split('#')[1]}`, 'blm,swa', '2 of 7'], [`${V}land&land=swa,moon,fs`, 'fs,swa', '2 of 7'], [`${V}land&land=moon`, all, ''], [`${V}land&land=`, all, ''], [`${V}land&land=${all}`, all, ''],
      [`${V}land`, all, ''], [`${V}land,cpw`, all, ''], [`${V}cpw`, 'sp,swa,stl', '3 of 7']]) {
      const L = await open(browser, dir, manifest, {hash: h}), p = await panel(L.page);
      same([p.on, p.mixed, p.count, p.picked, p.section], [true, !!count, count, want, '1 on'], h);
      await draws(L.page, want.split(','), h);
      ok(!L.errors.length, L.errors.join(' | '));
      await L.ctx.close();
    }
  });

  // ---------- without the tiles ----------
  await test('either archive missing or unreadable, or no tiles at all: BLM\'s and CPW\'s pictures together under the one switch, with both keys and no rows', async () => {
    for (const o of [{without: ['land']}, {without: ['cpw']}, {without: 'all'}, {broken: ['land']}, {broken: ['cpw']}]) {
      const m = JSON.stringify(o), F = await open(browser, dir, manifest, o), f = F.page;
      await main(f);
      await f.waitForFunction(() => document.querySelectorAll('#landpics .chip').length === 4, null, {timeout: 15000});
      const p = await panel(f);
      same([p.on, p.mixed, p.count, p.rows, p.cap, p.section], [true, false, '', '', '', '1 on'], m);
      same(await visOf(f, ['land', 'cpw', ...LAYERS]), 'visible,visible,absent,absent,absent,absent', m);
      ok(F.reqs.some(r => /BLM_Natl_SMA.*\/tile\//.test(r.path)) && F.reqs.some(r => /LandAccess2025\/MapServer\/export$/.test(r.path)), `${m}: pictures not asked for`);
      same(await f.$$eval('#landpics .chip', c => c.map(x => x.textContent)), ['Bureau of Land Management', 'State', 'State wildlife area', 'State trust land (hunting access)'], m);
      await f.click('[aria-controls="about-land"]');
      ok(/TopoTrout's copy didn't load, so the map shows BLM's and CPW's own pictures/.test(await f.$eval('#about-land', e => e.innerText)), `${m}: note`);
      await f.click('[data-base="sat"]'); await settle(f);
      await main(f);
      same(await visOf(f, ['land', 'cpw']), 'none,none', `${m}: off`);
      ok(!F.errors.length, `${m}: ${F.errors.join(' | ')}`);
      if (o.without === 'all') await f.screenshot({path: pane('public-land-pictures.png')});
      await F.ctx.close();
    }
  });
  await test('without the tiles, a link with some rows opens the whole pictures, and a copy of it doesn\'t name rows', async () => {
    const F = await open(browser, dir, manifest, {without: ['land'], hash: `#12/${C[1]}/${C[0]}&on=hydro,land&land=swa`}), p = await panel(F.page);
    same([p.on, p.mixed, p.count, p.rows], [true, false, '', '']);
    ok(!/&land=/.test(await copy(F.page)), 'rows in the link');
    await F.ctx.close();
  });

  await test('the spot card: the same whichever rows are on; unleased state land reads "State land", and a CPW property on it reads as before', async () => {
    const card = async p => { await p.evaluate(ll => { const m = window.__map, q = m.project(ll); m.fire('click', {lngLat: {lng: ll[0], lat: ll[1]}, point: q, originalEvent: {}}); }, C); await p.waitForFunction(() => !document.querySelector('#insp').hidden && !/Checking/.test(document.querySelector('#r-land').innerText)); await p.waitForTimeout(300);
      return p.evaluate(() => [document.querySelector('#r-land').innerText, document.querySelector('#r-land .dot').className]); };
    const S = await open(browser, dir, manifest, {own: {sma: 'ST'}}), want = ["State land\nState of Colorado, on BLM's land status map\nMost state trust land is closed to the public unless CPW leases it.", 'dot warn'];
    same(await card(S.page), want, 'layer off');
    await main(S.page); same(await card(S.page), want, 'all on');
    await row(S.page, 'fs', 'blm', 'nps', 'fed'); same(await card(S.page), want, 'some off');
    await S.ctx.close();
    const P = await open(browser, dir, manifest, {own: {sma: 'ST', cpw: 'Leased Section'}});
    ok(/^Public access\nColorado Parks and Wildlife: Leased Section\n/.test((await card(P.page))[0]), 'CPW property');
    await P.ctx.close();
  });

  for (const dark of [false, true]) await test(`phone, ${dark ? 'dark' : 'light'}: the whole row is a tap target at least 44 px tall, and the rows fit`, async () => {
    const P = await open(browser, dir, manifest, {phone: true, dark}), p = P.page;
    await p.tap('#ptoggle'); await main(p);
    const r = await p.$$eval('#landrows .wv', l => l.map(x => { const b = x.getBoundingClientRect(); return [b.width, b.height, x.scrollWidth <= x.clientWidth]; }));
    ok(r.length === 7 && r.every(([w, h, fits]) => w > 250 && h >= 44 && fits), JSON.stringify(r));
    const el = await p.$('#landrows .wv:nth-child(3)'); await el.scrollIntoViewIfNeeded();
    const b = await el.boundingBox();
    // the far end of the row, past its name
    await p.touchscreen.tap(b.x + b.width - 6, b.y + b.height / 2); await settle(p);
    ok((await panel(p)).picked === IDS.filter(x => x !== 'nps').join(), 'tap at the end of the row');
    const c = await p.evaluate(() => { const lum = s => { const v = s.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const a = lum(getComputedStyle(document.querySelector('.wv.off')).color), b = lum(getComputedStyle(document.querySelector('#panel')).backgroundColor); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); });
    ok(c >= 4.5, `a row that is off has contrast ${c.toFixed(1)}`);
    await p.screenshot({path: pane(`public-land-phone${dark ? '-dark' : ''}.png`)});
    await P.ctx.close();
  });

  await test('BLM\'s source is national and CPW\'s kinds are in Colorado\'s entry; together they are the seven, and CPW\'s types are the ones search knows', async () => {
    ok(RD, 'no ReelData');
    const F = RD.FEDLAND, S = RD.STATES.co.land;
    same([F.where, S.where, F.layer, S.layer, F.field, S.field], ['national', 'Colorado', 'sma', 'cpw_land', 'ADMIN_AGENCY_CODE', 'PropType']);
    same([...F.kinds, ...S.kinds].map(k => [k.id, k.name, k.color, k.types]), KINDS);
    same(S.kinds.flatMap(k => k.types).sort(), Object.keys(RD.CPWKIND).sort());
  });

  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
