// Special fishing regulations: the rules behind each stretch, lake and property on the map.
// - The parser for CPW's XML (RD.cpwRules), and the build's daily regs set (RD.regs and build/build.mjs), with stand-in answers
//   (fixtures/regs.js).
// - The page: the card a click opens, with the real, self-hosted MapLibre, a small cpw archive built with tippecanoe and a stand-in
//   regs.json; then the same without the tiles, where the page asks CPW's service what was clicked.
// - The seasonal closures among the regulations, on the same real map: what a click on each opens, and how the layer looks. What is drawn
//   on which day is in seasonal.test.js.
// SITE defaults to the repository root; TIPPECANOE to tippecanoe on the PATH. Without tippecanoe the checks that need the archive are skipped.
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync, spawnSync} = require('child_process');
const {make, service} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const TC = process.env.TIPPECANOE || String(spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
const ok = (c, m) => { if (!c) throw new Error(m); };
const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m || ''} ${JSON.stringify(a)}`);
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }
const H = 36e5, DAY = 864e5, ONE = 'Fishing is by artificial flies and lures only.';

// ---------- the parser and the build ----------
async function build() {
  const {run, loadReelData, DAILY} = await import(path.join(SITE, 'build', 'build.mjs'));
  const RD = loadReelData(HTML), {xml} = require('./fixtures/regs.js');
  const NOW = Date.parse('2026-12-04T12:00:00-07:00');
  const rec = f => `<LOCATION_NO_OVERLAP><LOC_ID>7</LOC_ID>${f}</LOCATION_NO_OVERLAP>`, set = (...r) => `<?xml version="1.0" encoding="UTF-16"?>\n<NewDataSet>${r.map(rec).join('\n')}</NewDataSet>`;

  await test('parser: rules sorted by REG_ORDER, exact repeats dropped, the water and area read', async () => {
    same(RD.cpwRules(xml(300)), {water: 'North Platte River', area: 'Within the Brownlee II or Verner State Wildlife Areas', rules: [ONE, 'The bag and possession limit for trout is two fish.']});
  });
  await test('parser: a blank or missing Specific_Area leaves area out; a rule without a letter comes first, and equal letters keep their order', async () => {
    same(RD.cpwRules(xml(36)), {water: 'Boyd Lake', rules: ['Underwater spearfishing may be used as a method of fishing.', 'The minimum size for white bass is 10 inches in length.', 'The minimum size for walleye and saugeye is 15 inches in length.']});
    ok(!('area' in RD.cpwRules(xml(301))) && !/Specific_Area/.test(xml(301)) && /<Specific_Area \/>/.test(xml(36)), 'area');
    ok(!('area' in RD.cpwRules(set('<Water>A</Water><Specific_Area>  \n </Specific_Area><REG_ORDER>a</REG_ORDER><REG_DESC>x</REG_DESC>'))), 'a blank area with spaces in it');
  });
  await test('parser: XML entities decoded once, spaces trimmed', async () => {
    same(RD.cpwRules(xml(462)), {water: 'Valco Ponds #4 & #5', rules: ['Release trout under 12" & over 16". It\'s <1½ lb> &lt;']});
    same(RD.cpwRules(set('<Water>\n  Bear Creek </Water><Specific_Area> Below the  dam\n</Specific_Area><REG_ORDER> b </REG_ORDER><REG_DESC>  Two.  </REG_DESC>', '<Water>Bear Creek</Water><REG_ORDER>a</REG_ORDER><REG_DESC>One.</REG_DESC>')),
      {water: 'Bear Creek', area: 'Below the dam', rules: ['One.', 'Two.']});
  });
  await test('parser: <NewDataSet /> has no rules; an answer that isn\'t a data set, or is cut short, is an error', async () => {
    ok(RD.cpwRules(xml(456)) === null, 'empty');
    for (const bad of [xml(-10), '', '<html>Server Error</html>', xml(300).slice(0, 400)]) {
      let threw = false;
      try { RD.cpwRules(bad); } catch (e) { threw = true; }
      ok(threw, 'accepted ' + bad.slice(0, 60));
    }
  });
  await test('states: what is CPW\'s own sits under Colorado\'s key', async () => {
    const co = RD.STATES.co;
    ok(co.short === 'CPW' && co.agency === 'Colorado Parks and Wildlife' && co.regs.src === 'cpw' && co.regs.field === 'LOC_ID', JSON.stringify(co));
    ok(RD.regKey('co', 300) === 'cpw:300' && [-10, 0, null, undefined, '', '3a'].every(x => RD.regKey('co', x) === ''), 'keys');
  });

  // a fetch that answers from the stand-ins and a folder standing in for the published site, and counts the lookups in flight
  const fakeFetch = (respond, pub, log) => {
    let now = 0;
    return async (url, init) => {
      const look = /IdentifyFishingRegsDB/.test(url);
      if (look) now++;
      log.push({url, now, ua: init && init.headers && init.headers['User-Agent']});
      await new Promise(r => setTimeout(r, look ? 1 : 0));
      if (look) now--;
      let status = 404, buf = Buffer.from('{}');
      if (url.startsWith('https://site.test/')) {
        const f = pub && path.join(pub, url.slice('https://site.test/data/'.length));
        if (f && fs.existsSync(f)) { status = 200; buf = fs.readFileSync(f); }
      } else {
        const a = respond(url, init && init.body);
        if (a) { status = a.status; buf = a.bin ? Buffer.from(a.bin) : Buffer.from(JSON.stringify(a.body)); }
      }
      return {ok: status === 200, status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
    };
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-regs-'));
  const read = dir => JSON.parse(fs.readFileSync(path.join(tmp, dir, 'regs.json'), 'utf8'));
  // one build at time t into tmp/<dir>, with tmp/<pub>'s files as the published site
  const go = async (dir, t, regs, pub) => {
    const log = [], lines = [];
    const st = await run({out: path.join(tmp, dir), site: 'https://site.test/', now: t, html: HTML, env: {}, retryMs: 0, fetchFn: fakeFetch(make(t, {regs}), pub && path.join(tmp, pub), log), log: s => lines.push(s)});
    return {st: st.regs, log: log.filter(x => service(x.url) === 'regs'), lines};
  };

  await test('build: regs is a daily set; regs.json holds each number with rules once, and the summary its count', async () => {
    ok(DAILY.includes('regs'), DAILY.join());
    const {st, log, lines} = await go('a', NOW, {}), d = read('a');
    same(Object.keys(d), ['v', 'built', 'states', 'partial', 'regs']);
    ok(d.v === 1 && d.built === new Date(NOW).toISOString() && d.states.join() === 'co' && d.partial === false, JSON.stringify(d).slice(0, 120));
    ok(st.state === 'built' && st.n === 45 && Object.keys(d.regs).length === 45 && lines.some(s => /^regs +built +45 items/.test(s)), JSON.stringify(st));
    same(d.regs['cpw:300'], {st: 'co', water: 'North Platte River', area: 'Within the Brownlee II or Verner State Wildlife Areas', rules: [ONE, 'The bag and possession limit for trout is two fish.']});
    same(d.regs['cpw:462'].water, 'Valco Ponds #4 & #5');
    ok(!('cpw:456' in d.regs) && !('cpw:-10' in d.regs) && !('cpw:null' in d.regs), 'a number without rules');
    const looks = log.filter(x => /Identify/.test(x.url)), lists = log.filter(x => /returnDistinctValues=true/.test(x.url));
    ok(looks.length === 46 && new Set(looks.map(x => x.url)).size === 46 && looks.every(x => !/key=(-10|null)/.test(x.url)), `${looks.length} lookups`);
    same(lists.map(x => /(\w+2025)\/MapServer\/(\d+)/.exec(x.url).slice(1).join('/')).sort(), ['FishingInfo2025/19', 'NonDisplay2025/12', 'NonDisplay2025/13', 'NonDisplay2025/5']);
    ok(lists.every(x => /outFields=LOC_ID/.test(x.url)) && log.every(x => /^ReelEstate-data-build/.test(x.ua)), 'fields or User-Agent');
    ok(Math.max(...looks.map(x => x.now)) === 4, `${Math.max(...looks.map(x => x.now))} at once`);
  });
  await test('build: copied the rest of the day, rebuilt the next morning', async () => {
    const b = await go('b', NOW + H, {}, 'a'), c = await go('c', Date.parse('2026-12-05T05:17:00-07:00'), {}, 'a');
    ok(b.st.state === 'current' && !b.log.length && c.st.state === 'built' && c.log.length === 50, JSON.stringify([b.st, c.st, c.log.length]));
  });
  await test('build: a failed lookup is asked once more; up to 5% still failing is noted, and the set is complete', async () => {
    const once = await go('d', NOW, {fail: (id, n) => id === 300 && n === 1});
    ok(once.st.state === 'built' && once.st.n === 45 && !once.st.note && once.log.filter(x => /key=300$/.test(x.url)).length === 2, JSON.stringify(once.st));
    const two = await go('e', NOW + DAY, {fail: id => id === 1000 || id === 1001}, 'a');
    ok(two.st.state === 'built' && two.st.n === 43 && two.st.note === '2 of 46 lookups failed' && two.log.filter(x => /key=1000$/.test(x.url)).length === 2, JSON.stringify(two.st));
    ok(!('note' in read('e')), 'the note is in the file');
  });
  await test('build: over 5% of the lookups failing makes the set partial, and the last complete copy is kept', async () => {
    const regs = {fail: id => id >= 1000 && id < 1003};
    const k = await go('f', NOW + DAY, regs, 'a');
    ok(k.st.state === 'kept' && k.st.note === '3 of 46 lookups failed' && read('f').built === new Date(NOW).toISOString() && Object.keys(read('f').regs).length === 45, JSON.stringify(k.st));
    const p = await go('g', NOW + DAY, regs);
    ok(p.st.state === 'partial' && p.st.n === 42 && read('g').partial === true, JSON.stringify(p.st));
  });
  await test('build: under half of last time\'s entries makes the set partial, and the last complete copy is kept', async () => {
    const only = [300, 301, 36, 462, ...Array.from({length: 18}, (_, i) => 1000 + i)];
    const k = await go('h', NOW + DAY, {only}, 'a');
    ok(k.st.state === 'kept' && k.st.note === '22 entries, down from 45' && Object.keys(read('h').regs).length === 45, JSON.stringify(k.st));
    const f = await go('i', NOW + DAY, {only: [...only, 1018]}, 'a');
    ok(f.st.state === 'built' && f.st.n === 23, JSON.stringify(f.st));
  });
  await test('build: a list of numbers that won\'t load makes the set partial too; with no answers at all nothing is written', async () => {
    const k = await go('j', NOW + DAY, {list: 'nd/12'}, 'a');
    ok(k.st.state === 'kept' && /1 of the lists/.test(k.st.note), JSON.stringify(k.st));
    const m = await go('k', NOW + DAY, {fail: () => true});
    ok(m.st.state === 'missing' && !fs.existsSync(path.join(tmp, 'k', 'regs.json')), JSON.stringify(m.st));
  });
  await test('build: lookups not started in time count as failed, so a service that hangs can\'t hold up the run', async () => {
    const log = [], io = RD.io(fakeFetch(make(NOW), null, log));
    let err = '';
    try { await RD.regs(io, {limitMs: -1}); } catch (e) { err = e.message; }
    ok(/did not load/.test(err) && !log.some(x => /Identify/.test(x.url)), err);
  });
  fs.rmSync(tmp, {recursive: true, force: true});
}

// ---------- the page ----------
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
// around Big South trailhead, in view at zoom 13 between the two cards: a regulated stream west to east, a lake on it, a lake and a property
// on their own, a lake the copy has no rules for, four waters on one spot, and an end marker away from any stretch
const C = [-105.80445, 40.62808];
const at = (dx, dy) => [+(C[0] + dx).toFixed(6), +(C[1] + dy).toFixed(6)];
const line = pts => ({type: 'LineString', coordinates: pts.map(p => at(...p))});
const box = (cx, cy, r) => ({type: 'Polygon', coordinates: [[at(cx - r, cy - r), at(cx + r, cy - r), at(cx + r, cy + r), at(cx - r, cy + r), at(cx - r, cy - r)]]});
const SHAPES = {
  regs_streams: [[300, line([[-0.018, 0], [0.018, 0]])], [302, line([[-0.012, -0.016], [0, -0.016]])], [303, line([[-0.006, -0.02], [-0.006, -0.012]])]],
  regs_lakes: [[36, box(0.008, 0, 0.002)], [37, box(-0.012, 0.01, 0.002)], [99, box(0.012, 0.01, 0.002)], [38, box(-0.006, -0.016, 0.002)]],
  regs_properties: [[462, box(0, 0.012, 0.002)], [463, box(-0.006, -0.016, 0.0025)]]
};
const SPOT = {stream: [-0.01, 0], both: [0.008, 0], lake: [-0.012, 0.01], prop: [0, 0.012], unknown: [0.012, 0.01], four: [-0.006, -0.016], end: [0.012, -0.012], gold: [-0.004, 0], closed: [-0.015, 0], none: [0, 0.006]};
const RULES = {300: ['North Platte River', 'Within the Brownlee II or Verner State Wildlife Areas', [ONE, 'The bag and possession limit for trout is two fish.']], 302: ['Beaver Creek', '', ['Rule for Beaver Creek.']], 303: ['Otter Creek', '', ['Rule for Otter Creek.']], 36: ['Boyd Lake', '', ['Trotlines are permitted.']],
  37: ['Watson Lake', '', ['The minimum size for walleye is 15 inches in length.', 'The bag and possession limit for yellow perch is twenty fish.']], 38: ['Petty Pond', '', ['Rule for Petty Pond.']], 462: ['Valco Ponds #4 & #5', 'North side', ['Ice fishing is prohibited.']],
  463: ['Golden Park Ponds', '', ['Rule for Golden Park Ponds.']], 527: ['Sheep Creek', '', ['All cutthroat trout must be returned to the water immediately upon catch.']]};
const regsJson = ageH => ({v: 1, built: new Date(Date.now() - ageH * H).toISOString(), states: ['co'], partial: false,
  regs: Object.fromEntries(Object.entries(RULES).map(([id, [water, area, rules]]) => [`cpw:${id}`, {st: 'co', water, ...(area ? {area} : {}), rules}]))});
const feature = (geometry, properties) => ({type: 'Feature', properties, geometry});
const fcol = features => ({type: 'FeatureCollection', features});
function archive(dir) {
  const layers = Object.fromEntries(Object.entries(SHAPES).map(([k, l]) => [k, l.map(([id, g]) => feature(g, {LOC_ID: id}))]));
  // 527's own end marker, and at the end of the stream one CPW gave no usable number
  layers.regs_ends = [[SPOT.end, 527], [[0.018, 0], -10]].map(([p, id]) => feature({type: 'Point', coordinates: at(...p)}, {LOC_ID: id, ANGLE: 0}));
  const file = 'cpw-20261211-1800.pmtiles', args = ['-o', path.join(dir, file), '--force', '-q', '-r1', '-Z', '6', '-z', '14'];
  for (const [id, feats] of Object.entries(layers)) { const f = path.join(dir, `${id}.ndjson`); fs.writeFileSync(f, feats.map(x => JSON.stringify(x)).join('\n') + '\n'); args.push('-L', `${id}:${f}`); }
  execFileSync(TC, args);
  return {v: 1, built: '2026-12-11T18:00:00.000Z', archives: {cpw: {file, bytes: fs.statSync(path.join(dir, file)).size, minzoom: 6, maxzoom: 14, built: '2026-12-11T18:00:00.000Z', layers: {}}}, status: {}};
}
// CPW's service asked for the regulations at a point: the stretches within the distance given, the areas around it
function atPoint(layer, q) {
  const g = JSON.parse(q.get('geometry')), dist = Number(q.get('distance') || 0), k = Math.cos(g.y * Math.PI / 180) * 111320;
  const hit = geom => {
    const r = geom.type === 'Polygon' ? geom.coordinates[0] : geom.coordinates, xs = r.map(c => c[0]), ys = r.map(c => c[1]);
    const dx = Math.max(Math.min(...xs) - g.x, 0, g.x - Math.max(...xs)) * k, dy = Math.max(Math.min(...ys) - g.y, 0, g.y - Math.max(...ys)) * 111320;
    return Math.hypot(dx, dy) <= dist;
  };
  return fcol(SHAPES[{5: 'regs_streams', 12: 'regs_lakes', 13: 'regs_properties'}[layer]].filter(([, geom]) => hit(geom)).map(([id]) => ({type: 'Feature', geometry: null, properties: {LOC_ID: id}})));
}
const GOLD = [feature(line([[-0.006, 0], [0.001, 0]]), {WATERNAME: 'North Platte River Gold', Gold_Medal_Stretch: 'Gold stretch'})];
const CLOSED = [feature(line([[-0.018, 0], [-0.0145, 0]]), {Water: 'Closed Creek', Location: '', Dates: '1/1/2026 - current', Reason: '', Type: 'Mandatory', URL: '', End_: 'No'})];

function sendFile(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
}
// seasonal closures in view, closed all year so the test doesn't depend on the day: a stretch, one of 200 feet, a lake, a property, and a pond
// around the end of the temporary closure (CLOSED)
const ALWAYS = [[1, 1, 12, 31]];
const SEASONS = {'cpw:901': {st: 'co', water: 'Season Creek', area: 'Below the bridge', when: ALWAYS, shapes: [line([[0.002, -0.006], [0.018, -0.006]])]},
  'cpw:902': {st: 'co', water: 'Short Creek', when: ALWAYS, shapes: [line([[-0.008, -0.006], [-0.0073, -0.006]])]},
  'cpw:903': {st: 'co', water: 'Season Lake', when: ALWAYS, shapes: [box(-0.012, 0.01, 0.0025)]},
  'cpw:904': {st: 'co', water: 'Season Ranch', when: ALWAYS, shapes: [box(0.002, 0.011, 0.003)]},
  'cpw:905': {st: 'co', water: 'Closed Pond', when: ALWAYS, shapes: [box(-0.0145, 0, 0.0015)]}};
const SEASONSPOT = {creek: [0.006, -0.006], short: [-0.0077, -0.006], lake: [-0.0135, 0.0115], ranch: [0.0005, 0.013], pond: [-0.0135, 0.001], both: [-0.0156, 0]};
// opt: manifest (tiles.json; none without it), dir (the archive's folder), age (hours since regs.json was built; none without it), seasonal, phone, dark, hash
async function open(browser, opt) {
  const ctx = await browser.newContext({viewport: opt.phone ? {width: 390, height: 844} : {width: 1280, height: 860}, deviceScaleFactor: opt.phone ? 2 : 1, hasTouch: !!opt.phone, timezoneId: 'America/Denver', colorScheme: opt.dark ? 'dark' : 'light'});
  await ctx.addInitScript(s => localStorage.setItem('reel-estate-v1', JSON.stringify(s)), {base: 'topo', open: {}, view: {c: C, z: 13}, names: true});
  const page = await ctx.newPage(), reqs = [], errors = [];
  const json = (route, body) => route.fulfill({contentType: 'application/json', body: JSON.stringify(body)});
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if ((m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) || (opt.manifest && /^map tiles/.test(m.text()))) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname);
    reqs.push({path: p, search: decodeURIComponent(u.search)});
    if (u.host === 'reel.test') {
      if (p === '/data/regs.json' && opt.age != null) return json(route, regsJson(opt.age));
      if (p === '/data/seasonal.json' && opt.seasonal) return json(route, {v: 1, built: new Date(Date.now() - H).toISOString(), states: ['co'], partial: false, seasonal: opt.seasonal});
      return sendFile(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    }
    if (u.host === 'greg-koch1.github.io' && p.startsWith('/reel-estate-tiles/') && opt.manifest) {
      if (p.endsWith('/tiles.json')) return json(route, opt.manifest);
      const buf = fs.readFileSync(path.join(opt.dir, path.basename(p))), r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || '');
      const a = +r[1], b = Math.min(+r[2], buf.length - 1);
      return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)});
    }
    if (/USGSTopo|USGSImageryOnly/.test(p)) return sendFile(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached|\/export$|\/tile\//.test(p)) return sendFile(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return sendFile(route, path.join(FIX, 'dem.png'));
    const nd = /NonDisplay2025\/MapServer\/(5|12|13)\/query$/.exec(p);
    if (nd) return json(route, atPoint(nd[1], u.searchParams));
    if (/FishingInfo2025\/MapServer\/34\/query$/.test(p)) return json(route, fcol(GOLD));
    if (/Drought_Related_Fishing_Regulations\/FeatureServer\/2\/query$/.test(p)) return json(route, fcol(CLOSED));
    if (/\/query$/.test(p)) return json(route, fcol([]));
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto(`https://reel.test/${opt.hash || ''}`);
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await settle(page);
  return {ctx, page, reqs, errors};
}
async function settle(page) {
  await page.waitForTimeout(800);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
const toggle = async (page, k) => { await page.evaluate(key => document.querySelector(`[data-l="${key}"]`).click(), k); await settle(page); };
const spotPx = (page, [dx, dy]) => page.evaluate(ll => { const p = window.__map.project(ll); return [p.x, p.y]; }, at(dx, dy));
// a click on one of the spots above, then the card: its badges, headings, rules and text
async function click(page, name, off = [0, 0]) {
  const [x, y] = await spotPx(page, SPOT[name]);
  await page.mouse.click(x + off[0], y + off[1]);
  await page.waitForTimeout(700);
  return card(page);
}
const card = page => page.evaluate(() => {
  const el = document.querySelector('#i-feat .feat'), t = s => el ? [...el.querySelectorAll(s)].map(x => x.textContent) : [];
  return {open: !document.querySelector('#insp').hidden, badges: t('.b'), heads: t('h2'), rules: [...(el ? el.querySelectorAll('.rules') : [])].map(u => [...u.querySelectorAll('li')].map(x => x.textContent)),
    text: el ? el.innerText.replace(/\s+/g, ' ') : '', links: el ? [...el.querySelectorAll('a')].map(a => [a.textContent, a.href]) : []};
});
const LINKS = [['CPW rules and regulations', 'https://cpw.state.co.us/rules-and-regulations'], ['CPW Fishing Atlas', 'https://ndismaps.nrel.colostate.edu/fishingatlas/']];
const GENERIC = 'Special fishing regulations apply here.', NOTE = "From CPW's Fishing Atlas. The official regulations govern.", MORE = 'More special fishing regulations apply here.';
const ND = r => /NonDisplay2025\/MapServer\/(5|12|13)\//.test(r.path), REGSFILE = r => r.path === '/data/regs.json';
const isGeneric = c => same([c.badges, c.heads, c.rules, c.links], [['Special regulations'], [], [], LINKS]) || ok(c.text.includes(GENERIC), c.text);

async function pages() {
  const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
  if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-regs-'));

  if (!fs.existsSync(TC)) console.log(`SKIP the card with the map tiles: no tippecanoe at ${TC} (set TIPPECANOE)`);
  else {
    const manifest = archive(dir), a = await open(browser, {manifest, dir, age: 5});
    await test('layer off: a click on a regulated stream opens no regulations card and asks nothing; regs.json waits for the layer', async () => {
      const before = a.reqs.filter(r => /NonDisplay/.test(r.path)).length, c = await click(a.page, 'stream');
      ok(c.open && !c.badges.length && !c.text, JSON.stringify(c));
      ok(a.reqs.filter(r => /NonDisplay/.test(r.path)).length === before && !a.reqs.some(ND), 'asked NonDisplay');
      ok(!a.reqs.some(REGSFILE), 'regs.json asked for before the layer was on');
      await toggle(a.page, 'regs');
      ok(a.reqs.filter(REGSFILE).length === 1, 'regs.json not asked for once');
      ok(await a.page.evaluate(() => !!window.__map.getLayer('regs-line') && !window.__map.getLayer('regs')), 'the tiles are not in use: ' + a.errors.join(' | '));
    });
    await test('a stream: badge, name, area, the rules in order, the note and both links', async () => {
      const c = await click(a.page, 'stream');
      same([c.badges, c.heads, c.rules, c.links], [['Special regulations'], ['North Platte River'], [RULES[300][2]], LINKS]);
      ok(c.text.includes('Within the Brownlee II or Verner State Wildlife Areas') && c.text.includes(NOTE) && !c.text.includes(MORE) && !c.text.includes('Loading'), c.text);
      await a.page.screenshot({path: path.join(__dirname, 'regs-laptop.png')});
    });
    await test('a lake, a property and an end marker each open their own card', async () => {
      const l = await click(a.page, 'lake'), p = await click(a.page, 'prop'), e = await click(a.page, 'end');
      same([l.heads, l.rules], [['Watson Lake'], [RULES[37][2]]]);
      same([p.heads, p.rules], [['Valco Ponds #4 & #5'], [RULES[462][2]]]);
      ok(p.text.includes('North side'), p.text);
      same([e.badges, e.heads, e.rules], [['Special regulations'], ['Sheep Creek'], [RULES[527][2]]]);
    });
    await test('a lake on a regulated stream shows both; of four, three and a line that there are more', async () => {
      const b = await click(a.page, 'both'), f = await click(a.page, 'four');
      same([b.badges, b.heads, b.rules, b.links], [['Special regulations'], ['North Platte River', 'Boyd Lake'], [RULES[300][2], RULES[36][2]], LINKS]);
      ok(!b.text.includes(MORE), b.text);
      await click(a.page, 'both');
      await a.page.screenshot({path: path.join(__dirname, 'regs-both-laptop.png')});
      same([f.heads.slice(0, 2).sort(), f.heads.slice(2)], [['Beaver Creek', 'Otter Creek'], ['Petty Pond']]);
      ok(f.text.includes(MORE) && !f.text.includes('Golden Park'), f.text);
    });
    await test('a place the copy has no rules for still gets a card; an end marker without a usable number adds nothing to its stretch\'s', async () => {
      isGeneric(await click(a.page, 'unknown'));
      const [x, y] = await spotPx(a.page, [0.018, 0]);
      await a.page.mouse.click(x - 2, y); await a.page.waitForTimeout(700);
      const c = await card(a.page);
      same(c.heads, ['North Platte River']);
      ok(!c.text.includes(MORE), c.text);
    });
    await test('the pointer: a hand over the regulations, also after leaving a stream inside a lake', async () => {
      const cur = () => a.page.evaluate(() => window.__map.getCanvas().style.cursor), go = async (s, dy = 0) => { const [x, y] = await spotPx(a.page, s); await a.page.mouse.move(x, y + dy, {steps: 4}); await a.page.waitForTimeout(150); return cur(); };
      same([await go(SPOT.none), await go(SPOT.stream), await go(SPOT.none), await go(SPOT.both), await go(SPOT.both, 12), await go(SPOT.end), await go(SPOT.none)], ['', 'pointer', '', 'pointer', 'pointer', 'pointer', '']);
    });
    await test('regulations on Gold Medal water: the regulations card with a Gold Medal line; a closure comes before both', async () => {
      await toggle(a.page, 'gold');
      const g = await click(a.page, 'gold');
      same([g.badges, g.heads, g.rules], [['Special regulations', 'Gold Medal water'], ['North Platte River'], [RULES[300][2]]]);
      ok(g.text.includes('Gold Medal water North Platte River Gold'), g.text);
      ok((await click(a.page, 'stream')).badges.length === 1, 'a Gold Medal line away from Gold Medal water');
      await toggle(a.page, 'closures');
      same((await click(a.page, 'closed')).heads, ['Closed Creek']);
      await toggle(a.page, 'closures');
      await toggle(a.page, 'regs');
      same([(await click(a.page, 'gold')).badges, (await card(a.page)).heads], [['Gold Medal water'], ['North Platte River Gold']]);
      ok(!a.reqs.some(ND), 'asked the service with the tiles in use');
      await toggle(a.page, 'regs');
    });
    await test('the (i) note says a click shows the rules, how many the copy has and when it was made', async () => {
      const t = await a.page.evaluate(() => { document.querySelector('[aria-controls="about-regs"]').click(); return document.querySelector('#about-regs').textContent; });
      ok(/Click a stretch, lake or property for its rules\./.test(t) && /Right now: Rules for 9 stretches, lakes and properties\. TopoTrout updated its copy 5 h ago\./.test(t), t);
    });
    let link = '';
    await test('Copy link keeps the card', async () => {
      await a.page.evaluate(() => { navigator.clipboard.writeText = async t => { window.__copied = t; }; });
      await click(a.page, 'lake');
      await a.page.click('#i-link');
      link = await a.page.evaluate(() => window.__copied);
      ok(/&on=[^&]*regs/.test(link) && /&card=regs-lake$/.test(link), link);
      const b = await open(browser, {manifest, dir, age: 5, hash: link.slice(link.indexOf('#'))});
      await b.page.waitForFunction(() => document.querySelector('#i-feat .rules'), null, {timeout: 20000});
      same([(await card(b.page)).heads, b.errors], [['Watson Lake'], []]);
      await b.ctx.close();
    });
    await test('no page errors with the tiles', async () => ok(!a.errors.length, a.errors.join(' | ')));
    await a.ctx.close();

    await test('regs.json missing, or over 8 days old: the card says regulations apply, with the same links; at 7 days its rules still show', async () => {
      for (const [age, want] of [[undefined, 0], [8 * 24 + 1, 0], [7 * 24, 1]]) {
        const b = await open(browser, {manifest, dir, age});
        await toggle(b.page, 'regs');
        const c = await click(b.page, 'stream');
        if (want) same(c.heads, ['North Platte River'], `at ${age} hours`);
        else { isGeneric(c); ok(c.text.includes(NOTE), c.text); }
        ok(!b.errors.length, b.errors.join(' | '));
        await b.ctx.close();
      }
    });
    await test('phone: the card in the bottom sheet, within the screen, light and dark', async () => {
      for (const dark of [false, true]) {
        const b = await open(browser, {manifest, dir, age: 5, phone: true, dark});
        await b.page.evaluate(() => document.querySelector('#panel').classList.contains('open') && document.querySelector('#ptoggle').click());
        await toggle(b.page, 'regs');
        const c = await click(b.page, 'both');
        same(c.heads, ['North Platte River', 'Boyd Lake']);
        ok(await b.page.evaluate(() => [...document.querySelectorAll('#i-feat, #i-feat *')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; }) && document.querySelector('#insp').scrollWidth <= document.querySelector('#insp').clientWidth), 'wider than the screen');
        await b.page.screenshot({path: path.join(__dirname, dark ? 'regs-phone-dark.png' : 'regs-phone.png')});
        ok(!b.errors.length, b.errors.join(' | '));
        await b.ctx.close();
      }
    });
  }

  // without tiles.json the layer is CPW's picture
  const n = await open(browser, {age: 5});
  await test('without the tiles, layer off: no card and no NonDisplay request', async () => {
    const c = await click(n.page, 'stream');
    ok(c.open && !c.badges.length && !n.reqs.some(ND) && !n.reqs.some(REGSFILE), JSON.stringify(c));
  });
  await test('without the tiles: a click asks CPW\'s service what is there, streams within the click\'s reach, and opens the same card', async () => {
    await toggle(n.page, 'regs');
    ok(await n.page.evaluate(() => !!window.__map.getLayer('regs') && !window.__map.getLayer('regs-line')), 'the picture is not in use');
    const c = await click(n.page, 'stream', [0, 5]), q = n.reqs.filter(ND);
    same([c.badges, c.heads, c.rules, c.links], [['Special regulations'], ['North Platte River'], [RULES[300][2]], LINKS]);
    same(q.map(r => /\/(\d+)\/query$/.exec(r.path)[1]).sort(), ['12', '13', '5']);
    ok(q.every(r => /outFields=LOC_ID/.test(r.search) && /returnGeometry=false/.test(r.search) && /distance=/.test(r.search) === /\/5\//.test(r.path)), JSON.stringify(q));
    const d = Number(/distance=(\d+)/.exec(q.find(r => /\/5\//.test(r.path)).search)[1]), want = 6 * 40075016.7 * Math.cos(C[1] * Math.PI / 180) / (512 * 2 ** 13);
    ok(Math.abs(d - want) <= 1, `distance ${d}, 6 pixels is ${want}`);
    same([(await click(n.page, 'both')).heads, (await click(n.page, 'prop')).heads], [['North Platte River', 'Boyd Lake'], ['Valco Ponds #4 & #5']]);
    isGeneric(await click(n.page, 'unknown'));
    same((await click(n.page, 'stream', [0, 20])).badges, [], 'past the click\'s reach');
  });
  await test('without the tiles: Gold Medal water still gets its line, and a closure\'s card is left alone', async () => {
    await toggle(n.page, 'gold'); await toggle(n.page, 'closures');
    same([(await click(n.page, 'gold')).badges, (await card(n.page)).heads], [['Special regulations', 'Gold Medal water'], ['North Platte River']]);
    const before = n.reqs.filter(ND).length;
    same((await click(n.page, 'closed')).heads, ['Closed Creek']);
    ok(n.reqs.filter(ND).length === before, 'asked under a closure');
    await toggle(n.page, 'regs');
    await click(n.page, 'gold');
    ok(n.reqs.filter(ND).length === before, 'asked with the layer off');
    ok(!n.errors.length, n.errors.join(' | '));
  });
  await n.ctx.close();
  await test('without the tiles: a link to a regulation opens its card too', async () => {
    const b = await open(browser, {age: 5, hash: `#13/${C[1]}/${C[0]}&on=hydro,regs&pin=${at(...SPOT.lake)[1]},${at(...SPOT.lake)[0]}&card=regs-lake`});
    await b.page.waitForFunction(() => document.querySelector('#i-feat .rules'), null, {timeout: 20000});
    same([(await card(b.page)).heads, b.errors], [['Watson Lake'], []]);
    await b.ctx.close();
  });

  Object.assign(SPOT, SEASONSPOT);
  const s = await open(browser, {seasonal: SEASONS, age: 5}), shot = (page, n) => page.screenshot({path: path.join(__dirname, n)});
  await test('seasonal closures on the map: a stretch, a 200-foot one, a lake and a property each open their card; the regulations stay below them', async () => {
    await toggle(s.page, 'closures');
    const gov = "From CPW's Fishing Atlas. The official regulations govern.";
    for (const [name, head] of [['creek', 'Season Creek'], ['short', 'Short Creek'], ['lake', 'Season Lake'], ['ranch', 'Season Ranch'], ['pond', 'Closed Pond']]) {
      const c = await click(s.page, name);
      same([c.badges, c.heads, c.links], [['Closed for the season'], [head], [LINKS[0]]], name);
      ok(c.text.includes('Closed January 1 to December 31, every year') && c.text.includes(gov) && c.text.includes('Below the bridge') === (name === 'creek'), c.text);
    }
    await click(s.page, 'lake');
    await shot(s.page, 'seasonal-laptop.png');
    ok(!s.reqs.some(ND), 'asked the service');
  });
  await test('seasonal closures on the map: under a temporary one, the seasonal card comes second', async () => {
    const c = await click(s.page, 'both');
    same([c.badges, c.heads], [['Mandatory fishing closure', 'Closed for the season'], ['Closed Creek', 'Closed Pond']]);
    await shot(s.page, 'seasonal-both-laptop.png');
  });
  await test('seasonal closures on the map: below the lines, above the land, each piece with its marker at a statewide zoom too', async () => {
    const ids = await s.page.evaluate(() => window.__map.getStyle().layers.map(l => l.id)), i = k => ids.indexOf(k);
    ok(i('land') < i('clos-fill') && i('gold') < i('clos-fill') && i('clos-edge') === i('clos-fill') + 1 && i('clos-case') === i('clos-edge') + 1 && i('clos-vol') < i('mvum-case') && i('clos-pt') === i('wtemp') + 1, ids.join());
    await s.page.evaluate(() => window.__map.jumpTo({zoom: 6.6})); await settle(s.page);
    const n = await s.page.evaluate(() => [...new Set(window.__map.queryRenderedFeatures({layers: ['clos-pt']}).map(f => f.properties.n))].sort());
    same(n, ['Closed Pond', 'Season Creek', 'Season Lake', 'Season Ranch', 'Short Creek']);
    ok(!s.errors.length, s.errors.join(' | '));
  });
  await test('the panel, laptop: closures right below the regulations in Fishery', async () => {
    await s.page.evaluate(() => { document.querySelector('#i-close').click(); document.querySelector('[data-grp="fish"] .gx').click(); document.querySelector('[data-l="regs"]').scrollIntoView({block: 'center'}); });
    await s.page.waitForTimeout(400);
    await shot(s.page, 'closures-panel-laptop.png');
    const [r, c] = await s.page.$$eval('[data-l="regs"], [data-l="closures"]', l => l.map(x => x.getBoundingClientRect().top));
    ok(c > r && c - r < 60, `${r}, ${c}`);
  });
  await s.ctx.close();
  await test('phone: a temporary and a seasonal closure in one card, and the panel, within the screen', async () => {
    const b = await open(browser, {seasonal: SEASONS, age: 5, phone: true});
    const fits = sel => b.page.evaluate(q => [...document.querySelectorAll(`${q}, ${q} *`)].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= 0 && r.right <= innerWidth + 0.5); }), sel);
    await toggle(b.page, 'closures');
    same((await click(b.page, 'both')).heads, ['Closed Creek', 'Closed Pond']);
    ok(await fits('#i-feat'), 'the card is wider than the screen');
    await shot(b.page, 'seasonal-phone.png');
    await b.page.evaluate(() => { document.querySelector('#i-close').click(); document.querySelector('#ptoggle').click(); document.querySelector('[data-grp="fish"] .gx').click(); document.querySelector('[data-l="regs"]').scrollIntoView(); });
    await b.page.waitForTimeout(500);
    ok(await fits('#gb-fish'), 'the panel is wider than the screen');
    await shot(b.page, 'closures-panel-phone.png');
    ok(!b.errors.length, b.errors.join(' | '));
    await b.ctx.close();
  });
  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
}

(async () => {
  await build();
  await pages();
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
