// Forest roads: the Forest Service's Motor Vehicle Use Map (MVUM) layer.
// - The rules (RD.roadOn and its helpers), lifted out of the page: a road's class on a date, its label and the forests' pages. The records
//   are real ones of December 23, 2026, or changed only where a check says so.
// - The page on the real, self-hosted MapLibre, with the browser's date set: roads from a small archive (tippecanoe) and, when the tiles
//   can't be read, from a stand-in for the Forest Service's service that applies the filter it is sent. The page half prints SKIP without
//   tippecanoe. SITE defaults to the repository root.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path'), os = require('os'), {execFileSync, spawnSync} = require('child_process');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const TC = process.env.TIPPECANOE || String(spawnSync('sh', ['-c', 'command -v tippecanoe']).stdout || '').trim();
const ok = (c, m) => { if (!c) throw new Error(m); };
const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m || ''} ${JSON.stringify(a)}`);
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }

// ---------- records as the service has them: car, high clearance, ATV and motorcycle dates (null: the entry is blank; '': open, no dates) ----------
const road = (id, name, symbol, [car, hc, atv, moto], p = {}) => {
  const o = {id, name, symbol, operationalmaintlevel: '3 - SUITABLE FOR PASSENGER CARS', sbs_symbol_name: 'Gravel Road, Suitable for Passenger Car',
    districtname: 'Canyon Lakes Ranger District', forestname: 'Arapaho and Roosevelt National Forests', securityid: '0210', ...p};
  for (const [k, v] of [['passengervehicle', car], ['highclearancevehicle', hc], ['atv', atv], ['motorcycle', moto]]) { o[k] = v == null ? null : 'open'; o[`${k}_datesopen`] = v || null; }
  return o;
};
const HC = {operationalmaintlevel: '2 - HIGH CLEARANCE VEHICLES', sbs_symbol_name: 'Road, Not Maintained for Passenger Car'};
const DIVIDE = {districtname: 'Divide Ranger District', forestname: 'Rio Grande National Forest', securityid: '0209'};
const YEAR = '01/01-12/31', JUN = '06/15-11/30', JUL = '07/01-11/30';
const R = {
  longdraw: road('156.0', 'LONG DRAW', '4', [JUL, JUL, null, null]),
  killpecker: road('300.0', 'KILLPECKER', '2', [JUN, JUN, JUN, JUN], {sbs_symbol_name: 'Dirt Road, Suitable for Passenger Car'}),
  pearl: road('169.0', 'PEARL BEAVER', '4', [JUN, JUN, null, null]),
  crown: road('139.0', 'CROWN POINT', '3', [YEAR, YEAR, null, null]),
  alder: road('610', 'ALDER', '12', ['05/16-03/14', null, null, null], DIVIDE),
  alder2: road('610', 'ALDER', '2', [YEAR, '05/16-03/14', YEAR, YEAR], {...DIVIDE, ...HC}),
  alder3: road('610', 'ALDER', '2', ['05/16-03/14', '01/01-03/14,05/16-12/31', YEAR, YEAR], DIVIDE),
  glacier: road('258.1', 'GLACIER RIDGE ROAD', '2', [null, null, '05/21-11/22', ''], {...HC, districtname: 'South Park Ranger District', forestname: 'Pike and San Isabel National Forests'}),
  nodates: road('400', 'NO DATES', '4', ['', '', null, null]),
  blank: road('401', 'BLANK', '3', [null, null, null, null]),
  atv: road('402', 'SMALL ONES', '12', ['06/01-11/14', '06/01-11/14', YEAR, YEAR], HC)
};
const day = s => { const [y, m, d] = s.split('-').map(Number); return {y, m, d}; };
const DEC = day('2026-12-23'), APR = day('2027-04-20'), JULY = day('2026-07-15');

async function rules() {
  const RD = (await import(path.join(SITE, 'build', 'build.mjs'))).loadReelData(HTML), c = (p, d) => RD.roadOn(p, d).c;
  await test('December 23: Long Draw, Killpecker and Pearl Beaver are closed, Crown Point and Alder open; all of them open in July', () => {
    same(['longdraw', 'killpecker', 'pearl', 'crown', 'alder', 'alder2'].map(k => c(R[k], DEC)), ['closed', 'closed', 'closed', 'car', 'car', 'hc']);
    same(['longdraw', 'killpecker', 'pearl', 'crown', 'alder', 'alder2'].map(k => c(R[k], JULY)), ['car', 'car', 'car', 'car', 'car', 'hc']);
  });
  await test('car and high-clearance dates that disagree: open only when both are', () => {
    // Alder Road on April 20: cars all year, high clearance closed since March 14; ATVs and motorcycles are open all year on that part
    same([c(R.alder2, APR), c({...R.alder2, atv: null, motorcycle: null}, APR)], ['ohv', 'closed']);
    same(c(R.alder, APR), 'closed', 'the part with no other entries');
    const swapped = road('1', 'X', '4', ['05/16-03/14', YEAR, null, null]);
    same([c(swapped, APR), c(swapped, JULY)], ['closed', 'car'], 'the car entry closes it too');
    same(c(road('1', 'X', '4', [YEAR, '', null, null]), JULY), 'nodates', 'one entry without dates');
    same(c(road('1', 'X', '4', [JUN, '', null, null]), DEC), 'closed', 'closed wins over no dates');
  });
  await test('blank car and high-clearance entries: a road open to all vehicles goes by the ATV and motorcycle dates there are', () => {
    same([c(R.glacier, JULY), c(R.glacier, DEC)], ['hc', 'closed']);
    ok(RD.roadOn(R.glacier, JULY).lent && !RD.roadOn(R.alder, JULY).lent, 'lent');
    // the same entries on a road that isn't open to all vehicles say nothing about cars
    same([c({...R.glacier, symbol: '12', motorcycle: null}, JULY), c({...R.glacier, symbol: '12', motorcycle: null}, DEC)], ['ohv', 'closed']);
    same([c(R.blank, JULY), c({...R.blank, passengervehicle: ' ', atv: 'P'}, JULY)], ['nodates', 'nodates'], 'nothing listed');
  });
  await test('open with no dates: never open on a seasonal road, all year on a year-round one', () => {
    for (const symbol of ['2', '4', '12']) same([c({...R.nodates, symbol}, DEC), c({...R.nodates, symbol}, JULY)], ['nodates', 'nodates'], symbol);
    for (const symbol of ['1', '3', '11']) same(c({...R.nodates, symbol}, DEC), 'car', symbol);
    same(c(road('1', 'X', '2', [null, null, '', '']), JULY), 'nodates', 'no dates to lend');
    same(c({...R.nodates, passengervehicle_datesopen: ' ', highclearancevehicle_datesopen: '13/01-14/40'}, JULY), 'nodates', 'blank or impossible dates');
  });
  await test('a season across New Year, written either way, to the end of February in any year', () => {
    same([RD.roadDates('05/16-03/14'), RD.roadDates('01/01-03/14,05/16-12/31'), RD.roadDates(YEAR), RD.roadDates('')], [[[5, 16, 3, 14]], [[5, 16, 3, 14]], [[1, 1, 12, 31]], []]);
    for (const d of ['05/16-03/14', '01/01-03/14,05/16-12/31']) same(['2026-12-31', '2027-01-01', '2027-03-14', '2027-03-15', '2027-05-15', '2027-05-16'].map(x => c(road('1', 'X', '4', [d, d, null, null]), day(x))),
      ['car', 'car', 'car', 'closed', 'closed', 'car'], d);
    const feb = road('1', 'X', '4', ['05/17-02/29', '05/17-02/29', null, null]);
    same(['2027-02-28', '2027-03-01', '2028-02-29', '2028-03-01'].map(x => c(feb, day(x))), ['car', 'closed', 'car', 'closed']);
  });
  await test('high clearance by the maintenance level or by the symbol; ATVs and motorcycles alone when only they are in season', () => {
    same([c({...R.crown, operationalmaintlevel: HC.operationalmaintlevel}, DEC), c({...R.crown, sbs_symbol_name: HC.sbs_symbol_name}, DEC), c({...R.crown, operationalmaintlevel: null, sbs_symbol_name: null}, DEC)], ['hc', 'hc', 'car']);
    same([c(R.atv, DEC), c(R.atv, JULY), c({...R.atv, atv: null}, DEC)], ['ohv', 'hc', 'ohv']);
  });
  await test('labels: names in title case, road numbers without a trailing ".0"', () => {
    same([['LONG DRAW', '156.0'], [null, '95J.0'], ['ALDER', '610'], ['SPUR', '300.10'], ['X', '139.M'], [' ', ''], ['FS 12 ROAD', '12.0']].map(([name, id]) => RD.roadLabel({name, id})),
      ['Long Draw (156)', 'Forest road 95J', 'Alder (610)', 'Spur (300.10)', 'X (139.M)', '', RD.util.capsFix('FS 12 ROAD')]);
  });
  await test('the service is asked for the same roads and fields as the tiles, and each forest links to its own conditions page', () => {
    same(RD.MVUMWHERE, "securityid IS NULL OR securityid <> 'clrd'");
    for (const f of ['sbs_symbol_name', 'districtname', 'forestname', 'securityid', 'operationalmaintlevel']) ok(RD.MVUMFIELDS.split(',').includes(f), f);
    ok(Object.entries(RD.FORESTPAGES).length === 9 && Object.values(RD.FORESTPAGES).every(u => /^https:\/\/www\.fs\.usda\.gov\/r0\d\/[a-z-]+\/conditions$/.test(u)), JSON.stringify(RD.FORESTPAGES));
  });
}

// ---------- the page ----------
const C = [-105.80445, 40.62808];
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { o.canvasContextAttributes = Object.assign({}, o.canvasContextAttributes, {preserveDrawingBuffer: true}); super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
// the roads run east to west, each at its own latitude (degrees from the middle); Killpecker is 4 pixels north of Crown Point
const PX = 360 / (512 * 2 ** 13) * Math.cos(C[1] * Math.PI / 180);
const AT = {longdraw: 0.022, crown: 0.012, killpecker: 0.012 + 4 * PX, alder2: 0.004, atv: -0.004, nodates: -0.010, glacier: -0.016, pearl: -0.022};
const feature = (p, dy) => ({type: 'Feature', properties: Object.fromEntries(Object.entries(p).filter(([, v]) => v != null)), geometry: {type: 'LineString', coordinates: [[C[0] - 0.05, C[1] + dy], [C[0] + 0.05, C[1] + dy]]}});
const FEATURES = Object.entries(AT).map(([k, dy]) => feature(R[k], dy));
// the old copy of Long Draw Road that the live service had, open all year
const OLD = feature({...road('156.0', 'LONG DRAW', '4', [YEAR, YEAR, null, null]), securityid: 'clrd'}, AT.longdraw);

function send(route, f, extra) {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, body: 'not found'});
  return route.fulfill({contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: extra ? Buffer.concat([fs.readFileSync(f), Buffer.from(extra)]) : fs.readFileSync(f)});
}
async function settle(page) {
  await page.waitForTimeout(500);
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded() && !window.__map.isMoving(), null, {timeout: 90000});
  await idle(page);
}
// o: now (the browser's date), archive (the trails archive's file, or null for no tiles), scheme (light or dark), hash
async function open(browser, o) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, deviceScaleFactor: 1, timezoneId: 'America/Denver', colorScheme: o.scheme || 'light'});
  await ctx.addInitScript(([c, now]) => {
    const D = Date, off = now - D.now();
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
    localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {access: true, fish: true}, view: {c, z: 13}}));
  }, [C, Date.parse(o.now)]);
  const page = await ctx.newPage(), reqs = [], errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await unhurried(page);
  await page.route('**/*', route => {
    const url = route.request().url(), u = new URL(url), p = decodeURIComponent(u.pathname);
    reqs.push(url);
    if (u.host === 'reel.test') return send(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (/reel-estate-tiles\/|tiles\.topotrout\.com/.test(url) && o.archive) {
      if (/tiles\.json$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({v: 1, built: '2026-12-23T21:40:00.000Z', archives: {trails: {file: 'trails.pmtiles', bytes: fs.statSync(o.archive).size, minzoom: 9, maxzoom: 14, built: '2026-12-23T21:40:00.000Z', layers: {}}}, status: {}})});
      const r = /^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range || ''), buf = fs.readFileSync(o.archive);
      if (/trails\.pmtiles$/.test(p) && r) { const a = +r[1], b = Math.min(+r[2], buf.length - 1); return route.fulfill({status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${buf.length}`}, body: buf.subarray(a, b + 1)}); }
    }
    if (/USGSTopo|World_Street_Map/.test(p)) return send(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return send(route, path.join(FIX, 'hydro.png'));
    if (/terrarium/.test(p)) return send(route, path.join(FIX, 'dem.png'));
    // the live service: its records are filtered as SQL would by the one filter it understands, and it sends only the fields asked for
    if (/EDW_MVUM_01\/MapServer\/1\/query$/.test(p)) {
      const want = u.searchParams.get('outFields').split(','), all = [...FEATURES, OLD], keep = u.searchParams.get('where') === "securityid IS NULL OR securityid <> 'clrd'" ? all.filter(f => f.properties.securityid !== 'clrd') : all;
      return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: keep.map((f, i) => ({...f, id: i + 1, properties: {objectid: i + 1, ...Object.fromEntries(Object.entries(f.properties).filter(([k]) => want.includes(k)))}}))})});
    }
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: '{"type":"FeatureCollection","features":[]}'});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto(`https://reel.test/${o.hash || ''}`);
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  if (!o.hash) await page.click('[data-l="mvum"]');
  await settle(page);
  return {ctx, page, reqs, errors};
}
// the roads drawn and the class each has
const drawn = page => page.evaluate(() => Object.fromEntries(window.__map.queryRenderedFeatures({layers: ['mvum', 'mvum-ohv', 'mvum-closed']}).map(f => [f.properties.label, `${f.layer.id} ${f.properties.c}`]).sort()));
const card = page => page.evaluate(() => { const b = document.querySelector('#i-feat'); return {text: b.innerText.replace(/\s*\n\s*/g, '\n').trim().split('\n').filter(Boolean), links: [...b.querySelectorAll('a')].map(a => [a.textContent, a.href])}; });
async function click(page, dy, dx = 0.02) {
  const [x, y] = await page.evaluate(ll => { const p = window.__map.project(ll), r = window.__map.getCanvas().getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; }, [C[0] + dx, C[1] + dy]);
  await page.mouse.click(x, y);
  await page.waitForTimeout(400);
  return card(page);
}
const DIFFER = 'Snow, gates and washouts can differ.', PAGE = "The forest's current conditions page";
const LAKES = 'Canyon Lakes Ranger District, Arapaho and Roosevelt National Forests', ARP = 'https://www.fs.usda.gov/r02/arp/conditions';

async function pages() {
  if (!TC || !fs.existsSync(TC)) { console.log(`SKIP the page: no tippecanoe at ${TC} (set TIPPECANOE)`); return; }
  if (!fs.existsSync(path.join(FIX, 'dem.png'))) execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-mvum-')), archive = path.join(dir, 'trails.pmtiles');
  fs.writeFileSync(path.join(dir, 'mvum.ndjson'), FEATURES.map(f => JSON.stringify(f)).join('\n') + '\n');
  execFileSync(TC, ['-o', archive, '-q', '-Z', '9', '-z', '14', '-L', `mvum:${path.join(dir, 'mvum.ndjson')}`]);
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const A = await open(browser, {now: '2026-12-23T12:00:00-07:00', archive, scheme: 'dark'}), a = A.page;
  await test('December 23, from the tiles: every road in its class', async () => {
    same(await drawn(a), {'Alder (610)': 'mvum hc', 'Crown Point (139)': 'mvum car', 'Glacier Ridge Road (258.1)': 'mvum-closed closed', 'Killpecker (300)': 'mvum-closed closed', 'Long Draw (156)': 'mvum-closed closed',
      'No Dates (400)': 'mvum nodates', 'Pearl Beaver (169)': 'mvum-closed closed', 'Small Ones (402)': 'mvum-ohv ohv'});
    ok(!A.reqs.some(u => /EDW_MVUM/.test(u)), 'the live service was asked too');
  });
  await test('the name, the legend with a readable Cars swatch on the dark panel, the caption and the (i) note', async () => {
    const x = await a.evaluate(() => { const b = document.querySelector('[data-l="mvum"]'), k = document.querySelector('[data-key="mvum"]'), i = k.querySelector('.chip i');
      return {name: b.closest('label').querySelector('span').textContent, legend: [...k.querySelectorAll('.chip')].map(c => c.textContent), cap: k.querySelector('.cap').textContent, edge: getComputedStyle(i).boxShadow, icon: getComputedStyle(b.closest('label').querySelector('.mk')).backgroundImage}; });
    same([x.name, x.legend, x.cap], ['Forest roads', ['Cars', 'High clearance', 'ATV or motorcycle only', 'Closed by date', 'Dates not listed'], "Colored by the Forest Service's legal open dates for today. Snow, gates and washouts can differ."]);
    ok(/rgb\(255, 255, 255\)/.test(x.edge) && /rgb\(255, 255, 255\)/.test(x.icon), JSON.stringify([x.edge, x.icon]));
    await a.click('[aria-controls="about-mvum"]');
    const t = await a.$eval('#about-mvum', e => e.textContent);
    ok(t.includes("Only Forest Service roads are shown. County roads, highways and BLM roads aren't drawn and may be open.") && t.includes('Each forest updates its own maps, some yearly and some less often.') && !/aren't on the MVUM|once a year/.test(t), t);
    await a.click('[aria-controls="about-mvum"]');
    await a.screenshot({path: path.join(__dirname, 'mvum-dark.png')});
  });
  await test('the card of a road closed by date: dates, suitability in the Forest Service\'s words, district and the forest\'s page', async () => {
    same(await click(a, AT.longdraw), {text: ['Closed by date', 'Long Draw (156)', 'Open to vehicles Jul 1–Nov 30 · closed by date today', 'Listed as: Gravel Road, Suitable for Passenger Car', LAKES, DIFFER, PAGE], links: [[PAGE, ARP]]});
    ok(!A.reqs.some(u => /fs\.usda\.gov\/r0/.test(u)), 'the forest\'s page was read');
  });
  await test('cards: open all year, dates that disagree, ATVs only, no dates, and dates given only for ATVs', async () => {
    same((await click(a, AT.crown)).text.slice(0, 3), ['Open by date', 'Crown Point (139)', 'Open to vehicles all year · open by date today']);
    const al = await click(a, AT.alder2);
    same(al, {text: ['Open by date', 'Alder (610)', 'Open to cars all year, high-clearance vehicles May 16–Mar 14 · open by date today', 'The Forest Service lists two sets of dates here. TopoTrout counts the road as open only when both are.', 'ATVs and motorcycles all year · open by date today',
      'Listed as: Road, Not Maintained for Passenger Car', 'Divide Ranger District, Rio Grande National Forest', DIFFER, PAGE], links: [[PAGE, 'https://www.fs.usda.gov/r02/riogrande/conditions']]});
    same((await click(a, AT.atv)).text.slice(0, 4), ['ATV or motorcycle only', 'Small Ones (402)', 'Open to vehicles Jun 1–Nov 14 · closed by date today', 'ATVs and motorcycles all year · open by date today']);
    same((await click(a, AT.nodates)).text.slice(0, 3), ['Dates not listed', 'No Dates (400)', 'Open to vehicles · dates not listed']);
    same((await click(a, AT.glacier)).text.slice(0, 5), ['Closed by date', 'Glacier Ridge Road (258.1)', 'Open to vehicles May 21–Nov 22 · closed by date today', 'This road is open to all vehicles, but the Forest Service lists dates only for ATVs and motorcycles.', 'Listed as: Road, Not Maintained for Passenger Car']);
  });
  await test('two roads within reach of a click: the nearer one, whether open or closed', async () => {
    same([(await click(a, AT.crown - 1 * PX)).text[1], (await click(a, AT.killpecker + 1 * PX)).text[1]], ['Crown Point (139)', 'Killpecker (300)']);
  });
  await test('another clickable feature wins over a road under the same click, and the spot card has no road where there is none', async () => {
    await a.click('[data-l="gold"]');
    await settle(a);
    await a.evaluate(([c, dy]) => window.__map.getSource('gold').setData({type: 'FeatureCollection', features: [{type: 'Feature', properties: {WATERNAME: 'Test River'}, geometry: {type: 'LineString', coordinates: [[c[0] - 0.05, c[1] + dy], [c[0] + 0.05, c[1] + dy]]}}]}), [C, AT.longdraw]);
    await settle(a);
    const g = (await click(a, AT.longdraw)).text;
    ok(g[0] === 'Gold Medal water' && !/Long Draw/.test(g.join()), g.join(' | '));
    same((await click(a, 0.017)).text, []);
    await a.click('[data-l="gold"]');
  });
  let link = '';
  await test('a link to a road card names the layer, whatever class the road has that day', async () => {
    await click(a, AT.longdraw);
    link = await a.evaluate(() => { document.querySelector('.copyview').click(); return new Promise(r => setTimeout(() => r(location.hash), 600)); });
    if (!/card=/.test(link)) link = await a.evaluate(() => { const i = document.querySelector('.toast input'); return i ? new URL(i.value).hash : location.hash; });
    ok(/card=mvum(&|$)/.test(link), link);
    ok(!A.errors.length, A.errors.join(' | '));
  });
  await A.ctx.close();

  // April 20, with no tiles: the live service, which still holds the old copy of Long Draw Road
  const B = await open(browser, {now: '2027-04-20T12:00:00-06:00', archive: null}), b = B.page;
  await test('April 20, from the live service: the old copy is left out, and Alder Road is closed to cars and trucks', async () => {
    const asked = B.reqs.filter(u => /EDW_MVUM/.test(u)).map(u => new URL(u).searchParams);
    ok(asked.length && asked.every(q => q.get('where') === "securityid IS NULL OR securityid <> 'clrd'" && /sbs_symbol_name,districtname,forestname,securityid/.test(q.get('outFields'))), String(asked[0]));
    const d = await drawn(b);
    same([d['Long Draw (156)'], d['Alder (610)'], d['Crown Point (139)']], ['mvum-closed closed', 'mvum-ohv ohv', 'mvum car']);
    same((await click(b, AT.alder2)).text.slice(0, 5), ['ATV or motorcycle only', 'Alder (610)', 'Open to cars all year, high-clearance vehicles May 16–Mar 14 · closed by date today', 'The Forest Service lists two sets of dates here. TopoTrout counts the road as open only when both are.', 'ATVs and motorcycles all year · open by date today']);
    const l = await click(b, AT.longdraw);
    same([l.text[2], l.links], ['Open to vehicles Jul 1–Nov 30 · closed by date today', [[PAGE, ARP]]]);
    ok(!B.errors.length, B.errors.join(' | '));
  });
  await B.ctx.close();

  // in July the same road is open, so it is in another style layer than when the link was made
  const D = await open(browser, {now: '2027-07-15T12:00:00-06:00', archive, hash: link});
  await test('the link opens the road\'s card in July, when the road is open', async () => {
    await D.page.waitForFunction(() => /Long Draw/.test(document.querySelector('#i-feat').textContent), null, {timeout: 40000});
    same((await card(D.page)).text.slice(0, 3), ['Open by date', 'Long Draw (156)', 'Open to vehicles Jul 1–Nov 30 · open by date today']);
    ok(!D.errors.length, D.errors.join(' | '));
  });
  await browser.close();
  fs.rmSync(dir, {recursive: true, force: true});
}

(async () => {
  await rules();
  await pages();
  process.exit(failures ? 1 : 0);
})();
