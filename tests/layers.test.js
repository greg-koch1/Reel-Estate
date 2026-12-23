// Offline test of the Wildlife section, fishing closures and invasive species: mocked MapLibre that records
// layer visibility and source data, fixtures for every CPW service involved, everything else answers 404.
// Since Rev 1 the spot card has no Water or Wildlife row, so a click asks CPW nothing about closures, invasive species or wildlife.
// The Wildlife section is on topotrout.com/hunt only (December 17, 2026), so the suite runs there; the last checks open the plain page.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const PAGE = fs.readFileSync(path.join(process.env.SITE || path.join(__dirname, '..'), 'index.html'), 'utf8');
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.vis = {}; this.qrf = []; this.style = o.style;
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; this.n = (this.n || 0) + 1; }};
      for (const l of o.style.layers) this.vis[l.id] = (l.layout && l.layout.visibility) || 'visible';
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty(id, p, v) { if (p === 'visibility') this.vis[id] = v; } setPaintProperty() {}
    getLayoutProperty(id, p) { return p === 'visibility' ? this.vis[id] : undefined; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.4, getEast: () => -105.2, getNorth: () => 39.4, getSouth: () => 39.2}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;

// the clicked spot, on a fixture stretch of the South Platte
const P = {lng: -105.3, lat: 39.3};
const sq = (x, y, r = 0.02) => ({type: 'Polygon', coordinates: [[[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]]]});
const pt = (x, y) => ({type: 'Point', coordinates: [x, y]});
const fcol = feats => ({type: 'FeatureCollection', features: feats.map((f, i) => ({type: 'Feature', id: i + 1, geometry: f.g, properties: f.p || {}}))});
const fut = new Date(Date.now() + 10 * 864e5), FUTURE = `${fut.getMonth() + 1}/${fut.getDate()}/${String(fut.getFullYear()).slice(2)}`;
const WILD_HITS = new Set([22, 19, 20, 85, 84, 81, 44, 37, 202, 160, 147]);
// each animal's color on the map and in the panel
const COL = {moose: '#0b7285', elk: '#c2410c', bear: '#343a40', lion: '#a16207', turkey: '#7e22ce', rattle: '#4d7c0f'};
const rgb = h => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
const CLOS = {
  0: [{g: pt(-106.004, 38.5435), p: {Water: 'Sands Lake', Location: 'Sands Lake SWA', Dates: '10/30/26 - current', Type: 'Fish Salvage', URL: 'https://cpw.state.co.us/news/10302026/public-fish-salvage-begins-sands-lake-state-wildlife-area-salida',
    Reason: 'Size, bag, and possession limits are suspended until\r\nthis emergency public salvage is lifted.', End_: null}}],
  1: [
    {g: pt(-105.30, 39.30), p: {Water: 'South Platte River', Location: 'Cheesman Dam to Deckers', Dates: '10/2/2025 - current', Type: 'Mandatory', URL: 'https://cpw.state.co.us/news/example', Reason: 'CPW Fishing Closure', CPW: 'Yes', End_: null}},
    {g: pt(-105.31, 39.31), p: {Water: 'Antero Reservoir', Location: null, Dates: '5/13/2026 - current', Type: 'Mandatory', URL: 'https://www.denverwater.org/tap/antero', Reason: 'Denver Water Recreational Closure', CPW: 'No', End_: null, Lake: 1}},
    {g: pt(-106.9, 38.5), p: {Water: 'Tomichi Creek', Location: 'Sargents down', Dates: '7/10/26 - 9/30/26', Type: 'Voluntary', End_: null}},
    {g: pt(-102.56, 37.63), p: {Water: null, Location: null, Dates: null, Type: 'Mandatory', End_: null, Lake: 1}},
    {g: pt(-106.0, 39.6), p: {Water: 'Blue RIver ', Location: 'Below Dillon SWA', Dates: `${FUTURE} - current`, Type: 'Voluntary', Reason: 'Voluntary fishing closure is in effect daily, noon to midnight', End_: null}}],
  2: [
    {g: {type: 'LineString', coordinates: [[-105.32, 39.28], [-105.28, 39.32]]}, p: {Water: 'South Platte River', Location: 'Cheesman Dam to Deckers', Dates: '10/2/25 - current', Type: 'Mandatory', URL: 'https://cpw.state.co.us/news/example', Reason: 'CPW Fishing Closure', End_: null}},
    {g: {type: 'LineString', coordinates: [[-107.3, 39.55], [-107.2, 39.57]]}, p: {Water: 'Colorado River', Location: 'Glenwood to Rifle', Dates: '7/17/26 - current', Type: 'Voluntary', Reason: 'Voluntary fishing closure is in effect daily, noon to midnight', End_: null}},
    {g: {type: 'LineString', coordinates: [[-107.9, 40.0], [-107.8, 40.05]]}, p: {Water: 'White River', Location: 'Forks to CR 5', Dates: '7/25/26 - 9/19/26', Type: 'Voluntary', End_: null}},
    {g: {type: 'LineString', coordinates: [[-106.6, 39.6], [-106.5, 39.62]]}, p: {Water: 'Eagle River', Location: 'Wolcott down', Dates: '7/17/26 - current', Type: 'Voluntary', End_: 1}}]
};
const ANS = [
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'New Zealand mudsnail', Year: 2020}},
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'New Zealand mudsnail', Year: 2018}},
  {g: pt(-105.295, 39.305), p: {WaterBody: 'SOUTH PLATTE RIVER #9C', CommonName: 'Eurasian watermilfoil', Year: 2021}},
  {g: pt(-108.5, 39.06), p: {WaterBody: 'COLORADO RIVER #1', CommonName: 'Zebra mussel', Year: 2025}},
  {g: pt(-105.0, 40.0), p: {WaterBody: 'BOULDER CREEK #1A', CommonName: 'Rusty crayfish', Year: 2014}},
  {g: null, p: {WaterBody: 'POUDRE RIVER', CommonName: 'New Zealand mudsnail', Year: 2023}}
];
const WASH = [
  {g: pt(-105.22, 39.25), p: {Station_Na: ' Deckers Fly Shop', Website: ' https://example.com/flyshop', Address: '1 River Rd, Deckers, CO', Type: 'Retailer', Station_Type: 'Wader Station'}},
  {g: pt(-105.5, 39.0), p: {Station_Na: 'Lake launch', Website: null, Address: null, Type: 'County', Station_Type: 'Non-Motorized Boat Cleaning Station'}}
];
const json = (route, body, status = 200) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(body)});

async function open(browser, opts = {}) {
  const ctx = await browser.newContext(opts.ctx || {viewport: {width: 1280, height: 860}});
  if (!opts.noSaved) await ctx.addInitScript(o => localStorage.setItem('reel-estate-v1', JSON.stringify(o)), opts.saved || {base: 'topo', open: {cond: true}, view: {c: [-105.3, 39.3], z: 10}});
  const page = await ctx.newPage();
  const log = {wild: [], wildQ: [], clos: [], ans: [], wash: [], errors: [], all: []};
  page.on('request', r => log.all.push(r.url()));
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url(), d = decodeURIComponent(u);
    if (u === 'https://reel.test/' || u === 'https://reel.test/hunt') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    let m;
    if (/CPWSpeciesData\/FeatureServer\/query\?/.test(u)) {
      log.wildQ.push(d);
      if (opts.fail && opts.fail.wildQ) return json(route, {error: {code: 500, message: 'Unable to complete operation.'}});
      const defs = JSON.parse(/layerDefs=(\{[^}]*\})/.exec(d)[1]);
      return json(route, {layers: Object.keys(defs).map(id => ({id: +id, count: WILD_HITS.has(+id) ? 1 : 0}))});
    }
    if ((m = /CPWSpeciesData\/FeatureServer\/(\d+)\/query\?/.exec(u))) {
      log.wild.push(d);
      const id = +m[1];
      if (opts.fail && opts.fail.wild && opts.fail.wild.includes(id)) return json(route, {}, 500);
      const g = id === 33 || id === 80 ? {type: 'LineString', coordinates: [[-105.35, 39.25], [-105.25, 39.35]]} : sq(P.lng + (id % 7) * 0.003, P.lat, 0.02 + (id % 5) * 0.004);
      return json(route, fcol([{g, p: {FID: 1}}, {g: null, p: {FID: 2}}]));
    }
    if (/CPWSpeciesData\/FeatureServer\/\d+\?f=json/.test(u)) return json(route, {editingInfo: {lastEditDate: Date.UTC(2026, 4, 7, 18, 6), dataLastEditDate: Date.UTC(2026, 4, 7, 18, 6)}});
    if (/Drought_Related_Fishing_Regulations\/FeatureServer\/layers/.test(u)) return json(route, {layers: [0, 1, 2].map(id => ({id, editingInfo: {dataLastEditDate: Date.UTC(2026, 9, 30, 22, 38) + id}}))});
    if ((m = /Drought_Related_Fishing_Regulations\/FeatureServer\/(\d)\/query/.exec(u))) {
      log.clos.push(d);
      if (opts.fail && opts.fail.clos) return json(route, {}, 500);
      return json(route, fcol(CLOS[m[1]]));
    }
    if (/ANS_MasterList_OnePer_Prohibited_3\/FeatureServer\/0\/query/.test(u)) { log.ans.push(d); return json(route, fcol(ANS)); }
    if (/ANS_MasterList_OnePer_Prohibited_3\/FeatureServer\/0\?f=json/.test(u)) return json(route, {editingInfo: {dataLastEditDate: Date.UTC(2026, 10, 12, 21, 29)}});
    if (/wader_updated_(\(|%28)2(\)|%29)\/FeatureServer\/0\/query/.test(u)) { log.wash.push(d); return json(route, fcol(WASH)); }
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  // the Wildlife section is on topotrout.com/hunt only, so the suite runs there unless it asks for the plain page
  await page.goto(opts.url || 'https://reel.test/hunt');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  return {ctx, page, log};
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const wildData = page => page.evaluate(() => (window.__map.src.wild.data || {features: []}).features.map(f => f.properties.v));
const vis = (page, id) => page.evaluate(i => window.__map.vis[i], id);
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());
const clickMap = (page, ll) => page.evaluate(l => window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: l}), ll);
const landDone = page => page.waitForFunction(() => !/Checking land status/.test(document.querySelector('#r-land').innerText));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// the swatch of one CPW layer in the panel: its border color and background
const swatch = (page, id) => page.$eval(`[data-wv="${id}"] ~ .mk`, el => ({border: getComputedStyle(el).borderTopColor, bg: getComputedStyle(el).backgroundImage}));

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser);

  await test('panel: rivers above the sections; Wildlife sits between Access and Elevation, closed by default', async () => {
    const order = await page.$$eval('[data-grp]', s => s.map(x => x.dataset.grp));
    ok(order.join(',') === 'cond,fish,access,wild,elev', order.join(','));
    ok(await page.$eval('#rivsw [data-l="hydro"]', c => c.checked && !c.closest('[data-grp]')), 'rivers checkbox on, outside the sections');
    ok(await page.$eval('#rivsw', el => el.nextElementSibling.dataset.grp === 'cond'), 'rivers checkbox not right above Conditions');
    const look = await page.$eval('#rivsw', el => ({cls: el.className, prev: el.previousElementSibling.id, mk: !!el.querySelector('.mk'), ib: !!el.parentElement.querySelector('#rivsw + .ib, #rivsw .ib'),
      font: getComputedStyle(el).fontSize, names: getComputedStyle(document.querySelector('#namesw')).fontSize}));
    ok(look.cls === 'namesw' && look.prev === 'namesw' && !look.mk && !look.ib, 'rivers checkbox not styled like the names switch: ' + JSON.stringify(look));
    ok(await page.$eval('[data-grp="wild"]', s => s.classList.contains('shut')), 'Wildlife section open on first view');
    ok(/^Wildlife/.test(await text(page, '[data-grp="wild"] .gx')), 'section name');
  });
  await test('panel: Public land leads Access, burn scars close Conditions, Fishery runs from Gold Medal to steepness with closures below the regulations; the spot card has Land and Weather', async () => {
    const acc = await page.$$eval('#gb-access [data-l]', l => l.map(x => x.dataset.l));
    ok(acc.join(',') === 'land,mvum,trails,rec', acc.join(','));
    const fish = await page.$$eval('#gb-fish [data-l]', l => l.map(x => x.dataset.l));
    ok(fish.join(',') === 'gold,spots,regs,closures,cutt,ans,ntemp,slope', fish.join(','));
    const cond = await page.$$eval('#gb-cond [data-l]', l => l.map(x => x.dataset.l));
    ok(cond.join(',') === 'gauges,wtemp,snotel,satsnow,burn', cond.join(','));
    const names = await page.$$eval('#panel .gname', g => g.map(x => x.textContent));
    ok(names.join('|') === 'Conditions|Fishery|Access|Wildlife|Elevation', names.join('|'));
    const rows = await page.$$eval('#i-rows dt', d => d.map(x => x.textContent));
    ok(rows.join(',') === 'Land,Weather', rows.join(','));
  });
  await test('panel: six animals with every CPW layer listed under them, nothing loaded yet', async () => {
    const counts = await page.evaluate(() => Object.fromEntries(['moose', 'elk', 'bear', 'lion', 'turkey', 'rattle'].map(k => [k, document.querySelectorAll(`[data-key="${k}"] [data-wv]`).length])));
    ok(JSON.stringify(counts) === '{"moose":6,"elk":12,"bear":4,"lion":3,"turkey":5,"rattle":3}', JSON.stringify(counts));
    ok(/Calving areas\s*May 15–Jun 15/.test(await text(page, '[data-key="elk"]')), 'calving season shown');
    ok(!log.wild.length && !log.clos.length && !log.ans.length, 'nothing fetched before a layer is on');
    ok(await vis(page, 'wild-fill') === 'none', 'wildlife layers hidden');
  });
  await test('panel: each animal has its own color, each kind of area its own hatching, and a key explains them', async () => {
    const key = await page.$$eval('#wildkey .chip', c => c.map(x => x.textContent));
    ok(key.join('|') === 'Overall range|Summer|Winter|Severe winter, conflict|Calving, nesting|Year-round, habitat', key.join('|'));
    ok(/Each animal has its own color, and the hatching shows the kind of area\. Tighter hatching marks a concentration area\./.test(await text(page, '#gb-wild .cap')), 'caption');
    for (const [sp, c] of Object.entries(COL)) {
      const s = await page.$eval(`[data-l="${sp}"] ~ .mk`, el => ({border: getComputedStyle(el).borderTopColor, bg: getComputedStyle(el).backgroundImage}));
      ok(s.border === rgb(c) && /^url\("data:image\/png/.test(s.bg), `${sp} swatch ${JSON.stringify(s)}`);
    }
    // within each animal, every hatched layer looks different; tiny areas are solid and migration patterns are dashed lines
    for (const sp of Object.keys(COL)) {
      const ids = await page.$$eval(`[data-key="${sp}"] [data-wv]`, l => l.map(x => +x.dataset.wv));
      const bgs = [];
      for (const id of ids) {
        const s = await swatch(page, id);
        if (![34, 199, 33, 80].includes(id)) ok(s.border === rgb(COL[sp]) && /^url\("data:image\/png/.test(s.bg), `${sp} ${id}: ${JSON.stringify(s)}`);
        bgs.push(s.bg);
      }
      ok(new Set(bgs).size === bgs.length, `${sp} swatches repeat`);
    }
    ok(/linear-gradient/.test((await swatch(page, 34)).bg) && /linear-gradient/.test((await swatch(page, 199)).bg), 'crossings and roost sites solid');
    ok(/repeating-linear-gradient/.test((await swatch(page, 33)).bg), 'migration pattern dashed');
    ok((await swatch(page, 147)).bg !== (await swatch(page, 160)).bg, 'the two rattlesnake ranges differ');
  });

  await page.click('[data-grp="wild"] .gx');
  await test('Moose on: overall range picked and loaded, wildlife layers shown', async () => {
    await page.click('[data-l="moose"]');
    await page.waitForFunction(() => (window.__map.src.wild.data || {features: []}).features.length > 0);
    ok(JSON.stringify(await wildData(page)) === '[85]', JSON.stringify(await wildData(page)));
    ok(await page.$eval('[data-wv="85"]', c => c.checked), 'overall range ticked');
    ok(!(await page.$eval('[data-key="moose"]', b => b.hidden)), 'layer list shown');
    for (const id of ['wild-fill', 'wild-hatch', 'wild-case', 'wild-line', 'wild-mig', 'wild-label']) ok(await vis(page, id) === 'visible', id + ' hidden');
    ok(/1 on/.test(await text(page, '[data-grp="wild"] .gcount')), 'section count');
    const u = log.wild.find(x => /FeatureServer\/85\/query/.test(x));
    ok(/maxAllowableOffset=0\.0004/.test(u) && /geometryPrecision=5/.test(u) && /where=1=1/.test(u), u);
    const f = await page.evaluate(() => window.__map.src.wild.data.features[0].properties);
    ok(f.g === 'p' && f.lc === COL.moose && f.tc === COL.moose && f.pat === 'wp-moose-dots' && f.fo === 0 && f.lbl === 'Moose overall range', JSON.stringify(f));
  });
  await test('Moose: adding winter range and concentration areas draws them above the overall range', async () => {
    await page.click('[data-wv="84"]');
    await page.click('[data-wv="82"]');
    await page.waitForFunction(() => window.__map.src.wild.data.features.length === 3);
    ok(JSON.stringify(await wildData(page)) === '[85,84,82]', JSON.stringify(await wildData(page)));
    const [winter, conc] = await page.evaluate(() => window.__map.src.wild.data.features.slice(1).map(f => f.properties));
    ok(winter.pat === 'wp-moose-back' && conc.pat === 'wp-moose-vertD' && conc.lbl === 'Moose concentration area', JSON.stringify([winter, conc]));
    // one hatch tile for each animal and hatching it uses, added with the map symbols
    const imgs = await page.evaluate(() => [...window.__map.imgs].filter(i => i.startsWith('wp-')).sort());
    const want = ['wp-bear-cross', 'wp-bear-dots', 'wp-bear-fwdD', 'wp-bear-vertD', 'wp-elk-back', 'wp-elk-backD', 'wp-elk-cross', 'wp-elk-dash', 'wp-elk-dots', 'wp-elk-fwd', 'wp-elk-fwdD', 'wp-elk-horiz', 'wp-elk-plus', 'wp-elk-vert',
      'wp-lion-cross', 'wp-lion-dots', 'wp-lion-horiz', 'wp-moose-back', 'wp-moose-dots', 'wp-moose-fwd', 'wp-moose-horiz', 'wp-moose-vertD', 'wp-rattle-dots', 'wp-rattle-horiz', 'wp-rattle-vert',
      'wp-turkey-back', 'wp-turkey-backD', 'wp-turkey-dots', 'wp-turkey-plus'];
    ok(JSON.stringify(imgs) === JSON.stringify(want), imgs.join(','));
  });
  await test('Moose: unticking every layer says "none picked" and hides the wildlife layers', async () => {
    for (const id of [85, 84, 82]) await page.click(`[data-wv="${id}"]`);
    ok(JSON.stringify(await wildData(page)) === '[]', 'still drawn');
    ok(await vis(page, 'wild-fill') === 'none' && await vis(page, 'wild-case') === 'none', 'layers still visible');
    ok(await text(page, '[data-note="moose"]') === 'none picked', await text(page, '[data-note="moose"]'));
    await page.click('[data-wv="84"]');
    ok(JSON.stringify(await wildData(page)) === '[84]', 'winter range back from the cache');
    ok(log.wild.filter(x => /FeatureServer\/84\/query/.test(x)).length === 1, 'loaded once');
  });
  await test('Elk: migration patterns are lines, crossings are solid and leave out mule deer codes', async () => {
    await page.click('[data-l="elk"]');
    await page.click('[data-wv="33"]');
    await page.click('[data-wv="34"]');
    await page.waitForFunction(() => window.__map.src.wild.data.features.length === 4);
    const vs = await wildData(page);
    ok(JSON.stringify(vs) === '[44,84,34,33]', JSON.stringify(vs));
    const line = await page.evaluate(() => window.__map.src.wild.data.features.find(f => f.properties.v === 33).properties);
    ok(line.g === 'l' && line.lc === COL.elk && line.pat === '' && line.lbl === 'Elk migration pattern', JSON.stringify(line));
    const cross = await page.evaluate(() => window.__map.src.wild.data.features.find(f => f.properties.v === 34).properties);
    ok(cross.g === 'p' && cross.pat === '' && cross.fo === 0.4 && cross.lc === COL.elk && cross.lw === 1.3, JSON.stringify(cross));
    ok(/where=ACTIVITYCO IS NULL OR ACTIVITYCO NOT LIKE 'MD%'/.test(log.wild.find(x => /FeatureServer\/34\/query/.test(x))), 'crossing filter');
    ok(/2 on/.test(await text(page, '[data-grp="wild"] .gcount')), 'two animals on');
    const elk = await page.evaluate(() => window.__map.src.wild.data.features.find(f => f.properties.v === 44).properties);
    ok(elk.pat === 'wp-elk-dots' && elk.lc === COL.elk, JSON.stringify(elk));
  });
  await test('map style: hatching, white casing and colored edge read the animal and kind from each feature', async () => {
    const L = await page.evaluate(() => Object.fromEntries(window.__map.style.layers.filter(l => /^wild-/.test(l.id)).map(l => [l.id, l])));
    ok(Object.keys(L).join(',') === 'wild-fill,wild-hatch,wild-case,wild-line,wild-mig,wild-label', Object.keys(L).join(','));
    ok(JSON.stringify(L['wild-hatch'].paint) === '{"fill-pattern":["get","pat"]}', JSON.stringify(L['wild-hatch'].paint));
    ok(L['wild-case'].paint['line-color'] === '#ffffff' && !L['wild-case'].filter, 'casing');
    ok(JSON.stringify(L['wild-line'].paint['line-color']) === '["get","lc"]' && JSON.stringify(L['wild-fill'].paint['fill-color']) === '["get","lc"]', 'colors');
    const ids = (await page.evaluate(() => window.__map.style.layers.map(l => l.id)));
    ok(ids.indexOf('wild-label') > ids.indexOf('hydro') && ids.indexOf('wild-mig') < ids.indexOf('hydro'), 'areas under the streams, labels above');
  });
  await test('Wildlife section switch hides everything, and shows it again', async () => {
    await page.click('[data-g="wild"]');
    ok(await vis(page, 'wild-fill') === 'none' && JSON.stringify(await wildData(page)) === '[]', 'hidden');
    ok(/2 hidden/.test(await text(page, '[data-grp="wild"] .gcount')), 'count says hidden');
    await page.click('[data-g="wild"]');
    ok(await vis(page, 'wild-fill') === 'visible' && (await wildData(page)).length === 4, 'shown again');
  });
  await test('Elk (i) note: CPW definitions, links and the publish date', async () => {
    await page.click('button[aria-controls="about-elk"]');
    const t = await text(page, '#about-elk');
    ok(/Calving areas: where cows calve from May 15 to June 15/.test(t), 'calving definition');
    ok(/Severe winter range: where 90% of elk are in the two worst winters out of ten/.test(t), 'severe winter definition');
    ok(/Right now: CPW last published the species data on May 7, 2026\./.test(t), 'publish date: ' + t);
    ok(/Pick the layers to show in the list under its checkbox\. Zoom in to see each area's name along its edge\./.test(t) && !/click the map/i.test(t), 'note still sends people to click the map: ' + t);
    const links = await page.$$eval('#about-elk a', a => a.map(x => x.href));
    ok(links.includes('https://cpw.maps.arcgis.com/home/item.html?id=04b6e531159e44ce8ea195eb44cda8c9') && links.some(h => /CPWSpeciesData\/FeatureServer$/.test(h)), links.join(' '));
    await page.click('button[aria-controls="about-elk"]');
    await page.$eval('[data-grp="wild"]', el => el.scrollIntoView());
    await page.screenshot({path: path.join(__dirname, 'wild-panel-laptop.png'), clip: {x: 0, y: 0, width: 380, height: 860}});
  });

  await test('closures: ended, flagged and blank listings are dropped; points and lines drawn', async () => {
    await page.click('[data-grp="fish"] .gx');
    await page.click('[data-l="closures"]');
    await page.waitForFunction(() => (window.__map.src.closures.data || {features: []}).features.length > 0);
    const f = await page.evaluate(() => window.__map.src.closures.data.features.map(x => `${x.properties.g}${x.properties.c}:${x.properties.n}:${x.properties.lbl}`));
    ok(f.join('|') === 'ps:Sands Lake:Fish salvage|pm:South Platte River:Closed to fishing|pm:Antero Reservoir:Closed to fishing|pv:Blue River:Voluntary closure, noon to midnight|lm:South Platte River:Closed to fishing|lv:Colorado River:Voluntary closure, noon to midnight', f.join('|'));
    ok(await vis(page, 'clos-line') === 'visible' && await vis(page, 'clos-pt') === 'visible', 'visible');
    ok(log.clos.length === 3, 'three layer queries');
    const key = await text(page, '#closkey');
    ok(/Closed stretch/.test(key) && /Salvage/.test(key) && !/limits/.test(key), key);
  });
  await test('closures (i) note counts each closure once and says what was hidden', async () => {
    await page.click('button[aria-controls="about-closures"]');
    const t = await text(page, '#about-closures');
    ok(/Right now: 2 mandatory closures, 2 voluntary closures and 1 fish salvage listed now\. 3 more listings are past the end date and hidden\. CPW last edited the list on October 30, 2026\./.test(t), t);
    await page.click('button[aria-controls="about-closures"]');
  });
  await test('invasive species: one dot per place, colored by the first species, plus cleaning stations', async () => {
    await page.click('[data-l="ans"]');
    await page.waitForFunction(() => (window.__map.src.ans.data || {features: []}).features.length > 0);
    const s = await page.evaluate(() => window.__map.src.ans.data.features.map(x => x.properties.s));
    ok(s.join(',') === 'nzms,zm,rc', s.join(','));
    ok(await page.evaluate(() => window.__map.src.wash.data.features.map(x => x.properties.n).join('|')) === 'Deckers Fly Shop|Lake launch', 'stations');
    // a voluntary closure that starts in the future says so, and a stray capital in CPW's name is fixed
    const blue = await page.evaluate(() => window.__map.src.closures.data.features.find(f => f.properties.n === 'Blue River'));
    ok(blue, 'Blue RIver not renamed');
    await page.evaluate(i => { window.__map.qrf = [{layer: {id: 'clos-pt'}, properties: {i}, geometry: {type: 'Point', coordinates: [-106.0, 39.6]}}]; }, blue.properties.i);
    await clickMap(page, {lng: -106.0, lat: 39.6});
    const card = await text(page, '#i-feat');
    ok(new RegExp(`Voluntary fishing closure\\s*Blue River\\s*Below Dillon SWA\\s*Starts ${MON[fut.getMonth()]} ${fut.getDate()}, ${fut.getFullYear()}\\s*Voluntary fishing closure is in effect daily, noon to midnight`).test(card), card);
    await page.evaluate(() => { window.__map.qrf = []; });
    await page.click('#i-close');
    ok(/Status IN \('Active','Open'\)/.test(log.wash[0]), log.wash[0]);
    await page.click('button[aria-controls="about-ans"]');
    const t = await text(page, '#about-ans');
    ok(/1 place with New Zealand mudsnails, 1 with zebra mussels, 1 with rusty crayfish and 1 with Eurasian watermilfoil\. 2 cleaning stations listed as active\. CPW last updated the list on November 12, 2026\./.test(t), t);
    await page.click('button[aria-controls="about-ans"]');
  });

  await test('spot card (Rev 1): no Water or Wildlife row, and a click asks CPW nothing about wildlife', async () => {
    const before = {wildQ: log.wildQ.length, clos: log.clos.length, ans: log.ans.length};
    await clickMap(page, P);
    await landDone(page);
    await page.waitForTimeout(300);
    ok(!(await page.$('#r-water')) && !(await page.$('#r-wild')), 'Water or Wildlife row still there');
    ok(log.wildQ.length === before.wildQ && log.clos.length === before.clos && log.ans.length === before.ans, `requests on click: ${JSON.stringify([before, {wildQ: log.wildQ.length, clos: log.clos.length, ans: log.ans.length}])}`);
    await page.screenshot({path: path.join(__dirname, 'wild-spot-laptop.png')});
  });
  await test('feature cards: salvage, invasive species place and cleaning station', async () => {
    await page.evaluate(() => { window.__map.qrf = [{layer: {id: 'clos-pt'}, properties: {i: 0}, geometry: {type: 'Point', coordinates: [-106.004, 38.5435]}}]; });
    await clickMap(page, {lng: -106.004, lat: 38.5435});
    let t = await text(page, '#i-feat');
    ok(/Emergency fish salvage\s*Sands Lake\s*Sands Lake SWA\s*Since Oct 30, 2026\s*The usual fishing rules are changed here\. Check local regulations and CPW's notice before you fish\.\s*CPW notice/.test(t), t);
    await page.evaluate(() => { window.__map.qrf = [{layer: {id: 'ans'}, properties: {i: 0}, geometry: {type: 'Point', coordinates: [-105.295, 39.305]}}]; });
    await clickMap(page, {lng: -105.295, lat: 39.305});
    t = await text(page, '#i-feat');
    ok(/Invasive species\s*South Platte River #9C\s*New Zealand mudsnail, recorded 2018\s*Eurasian watermilfoil, recorded 2021/.test(t), t);
    await page.evaluate(() => { window.__map.qrf = [{layer: {id: 'ans-wash'}, properties: {i: 1}, geometry: {type: 'Point', coordinates: [-105.5, 39.0]}}]; });
    await clickMap(page, {lng: -105.5, lat: 39.0});
    t = await text(page, '#i-feat');
    ok(/Boat cleaning station\s*Lake launch\s*For canoes, kayaks, paddleboards and other boats without motors/.test(t), t);
    await page.evaluate(() => { window.__map.qrf = []; });
  });
  await test('no page errors', async () => ok(!log.errors.length, log.errors.join(' | ')));
  await ctx.close();

  // a returning visitor with the old defaults (Streams and conditions open) who had also opened Stream character and Trails
  const old = await open(browser, {saved: {base: 'topo', open: {water: true, char: true, trails: true}, view: {c: [-105.3, 39.3], z: 11}}});
  await test('Conditions starts closed, Stream character open becomes Fishery open, Trails open becomes Access open; layers switch on in their new sections', async () => {
    ok(!(await old.page.$('[data-grp="trails"], [data-grp="water"], [data-grp="char"]')), 'an old section is still in the panel');
    const shut = await old.page.$$eval('[data-grp]', s => s.map(x => `${x.dataset.grp}:${x.classList.contains('shut') ? 'shut' : 'open'}`));
    ok(shut.join(',') === 'cond:shut,fish:open,access:open,wild:shut,elev:shut', shut.join(','));
    await old.page.click('[data-l="trails"]');
    await old.page.waitForFunction(() => /1 on/.test(document.querySelector('[data-grp="access"] .gcount').textContent));
    ok(await vis(old.page, 't-nps') === 'visible', 'National Park trails: ' + await vis(old.page, 't-nps'));
    // with no map tiles here, the trails come per tile from the GeoPlatform copy, never from the Park Service's own (shrunken) service
    await old.page.waitForTimeout(800);
    const npsQ = old.log.all.filter(u => /National_Park_Service_Trails\/FeatureServer\/0\/query/.test(u));
    ok(npsQ.length > 0 && /outFields=OBJECTID(%2C|,)TRLNAME/.test(npsQ[0]), 'no GeoPlatform query: ' + old.log.all.filter(u => /trail/i.test(u)).join(' '));
    ok(!old.log.all.some(u => /mapservices\.nps\.gov/.test(u)), 'asked the Park Service service');
    await old.page.click('[data-l="gold"]');
    await old.page.click('[data-l="regs"]');
    ok(await vis(old.page, 'gold') === 'visible' && await vis(old.page, 'regs') === 'visible', 'gold and regs on');
    ok(/2 on/.test(await text(old.page, '[data-grp="fish"] .gcount')), 'counted under Fishery: ' + await text(old.page, '[data-grp="fish"] .gcount'));
    await old.page.click('[data-grp="fish"] [data-g]');
    ok(await vis(old.page, 'gold') === 'none' && await vis(old.page, 'regs') === 'none', 'the Fishery switch hides them');
    ok(await vis(old.page, 'hydro') === 'visible', 'the Fishery switch hid the rivers');
    await old.page.click('[data-grp="cond"] .gx');
    await old.page.click('[data-l="burn"]');
    ok(await vis(old.page, 'burn-fill') === 'visible' && /1 on/.test(await text(old.page, '[data-grp="cond"] .gcount')), 'burn scars counted under Conditions');
    await old.page.click('#rivsw [data-l="hydro"]');
    ok(await vis(old.page, 'hydro') === 'none', 'the rivers checkbox did not hide the rivers');
    ok(/1 on/.test(await text(old.page, '[data-grp="cond"] .gcount')), 'rivers counted in a section');
    await old.page.click('#rivsw [data-l="hydro"]');
    ok(await vis(old.page, 'hydro') === 'visible', 'rivers back');
    const saved = await old.page.evaluate(() => new Promise(r => setTimeout(() => r(JSON.parse(localStorage.getItem('reel-estate-v1'))), 500)));
    ok(JSON.stringify(saved.open) === '{"cond":true,"fish":true,"access":true,"wild":false,"elev":false}', JSON.stringify(saved.open));
    ok(!old.log.errors.length, old.log.errors.join(' | '));
  });
  await old.ctx.close();

  // a first visit: every section starts closed, only the rivers and shaded relief on
  const fresh = await open(browser, {saved: null, noSaved: true});
  await test('first visit: no section open, rivers on at the top', async () => {
    const shut = await fresh.page.$$eval('[data-grp]', s => s.every(x => x.classList.contains('shut')));
    ok(shut, 'a section opened by itself: ' + await fresh.page.$$eval('[data-grp]:not(.shut)', s => s.map(x => x.dataset.grp).join()));
    ok(await vis(fresh.page, 'hydro') === 'visible' && await vis(fresh.page, 'hill') === 'visible', 'defaults');
  });
  await fresh.ctx.close();

  // fishing closures moved from Access to Fishery on December 23, 2026
  for (const url of ['https://reel.test/', 'https://reel.test/hunt']) {
    const where = url.endsWith('hunt') ? '/hunt' : 'the plain page', view = {c: [-105.3, 39.3], z: 10};
    // a visitor who had Access open for the closures, and Fishery shut
    const mv = await open(browser, {url, saved: {base: 'topo', open: {cond: false, fish: false, access: true, elev: false}, view}}), p = mv.page;
    const list = g => p.$$eval(`#gb-${g} [data-l]`, l => l.map(x => x.dataset.l).join()), count = g => text(p, `[data-grp="${g}"] .gcount`);
    await test(`${where}: closures sit right below the regulations in Fishery, with their legend and caption, and Access keeps the rest`, async () => {
      ok(await list('fish') === 'gold,spots,regs,closures,cutt,ans,ntemp,slope' && await list('access') === 'land,mvum,trails,rec', `${await list('fish')} | ${await list('access')}`);
      ok(await p.$eval('#gb-fish [data-key="closures"]', e => !!e.querySelector('#closkey') && !!e.querySelector('.cap')) && await p.$$eval('[data-key="closures"], [data-l="closures"]', l => l.length) === 2, 'legend or caption');
      const shut = await p.$$eval('[data-grp]', s => s.filter(x => !x.classList.contains('shut')).map(x => x.dataset.grp).join());
      ok(shut === 'access', 'sections opened or closed by the move: ' + shut);
    });
    await test(`${where}: Fishery's switch and count take in the closures; Access's don't`, async () => {
      await p.click('[data-grp="fish"] .gx');
      await p.click('[data-l="closures"]'); await p.click('[data-l="land"]');
      ok(/1 on/.test(await count('fish')) && /1 on/.test(await count('access')), `${await count('fish')} | ${await count('access')}`);
      const flip = g => p.evaluate(g => document.querySelector(`[data-g="${g}"]`).click(), g);
      await flip('access');
      ok(await vis(p, 'clos-pt') === 'visible' && await vis(p, 'clos-fill') === 'visible' && await vis(p, 'land') === 'none', 'the Access switch');
      await flip('access'); await flip('fish');
      ok(await vis(p, 'clos-pt') === 'none' && await vis(p, 'clos-fill') === 'none' && await vis(p, 'clos-edge') === 'none' && await vis(p, 'land') === 'visible', 'the Fishery switch');
      ok(!mv.log.errors.length, mv.log.errors.join(' | '));
    });
    await test(`${where}: About the data lists the closures under Fishery, below the regulations`, async () => {
      await p.click('#menubtn'); await p.click('#menu [data-act="about"]');
      const t = await p.$$eval('#about h4, #about .lay > b', l => l.map(x => x.tagName === 'H4' ? `# ${x.textContent}` : x.textContent));
      const from = t.indexOf('# Fishery'), to = t.indexOf('# Access');
      ok(t.slice(from, to).join('|') === '# Fishery|Gold Medal waters|CPW fishing spots|Special fishing regulations|Fishing closures and salvages|Native cutthroat waters|Invasive species in the water|Summer water temperature|Stream steepness', t.join('|'));
      ok(t.filter(x => x === 'Fishing closures and salvages').length === 1, 'listed twice');
    });
    await mv.ctx.close();
  }

  // services down
  const bad = await open(browser, {fail: {wild: [85], wildQ: true, clos: true}});
  await test('failures: an animal layer and closures each say so', async () => {
    await bad.page.click('[data-grp="wild"] .gx');
    await bad.page.click('[data-l="moose"]');
    await bad.page.waitForFunction(() => document.querySelector('[data-note="moose"]').textContent === 'trouble loading');
    ok(await vis(bad.page, 'wild-fill') === 'visible' && JSON.stringify(await wildData(bad.page)) === '[]', 'nothing drawn');
    await bad.page.click('[data-grp="fish"] .gx');
    await bad.page.click('[data-l="closures"]');
    await bad.page.waitForFunction(() => document.querySelector('[data-note="closures"]').textContent === 'trouble loading');
    await clickMap(bad.page, P);
    await landDone(bad.page);
    ok(!bad.log.wildQ.length, 'a click asked for the wildlife check');
    ok(!bad.log.errors.length, bad.log.errors.join(' | '));
  });
  await bad.ctx.close();

  // phone, dark
  const ph = await open(browser, {ctx: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: 'dark'}});
  await test('phone: Wildlife list and spot card fit the screen', async () => {
    await ph.page.click('#ptoggle');
    await ph.page.click('[data-grp="wild"] .gx');
    await ph.page.click('[data-l="elk"]');
    await ph.page.$eval('[data-grp="wild"]', el => el.scrollIntoView());
    await ph.page.waitForTimeout(400);
    await ph.page.screenshot({path: path.join(__dirname, 'wild-panel-phone-dark.png')});
    const over = await ph.page.$eval('#pbody', el => el.scrollWidth > el.clientWidth + 1);
    ok(!over, 'panel overflows sideways');
    await ph.page.click('#ptoggle');
    await clickMap(ph.page, P);
    await landDone(ph.page);
    await ph.page.screenshot({path: path.join(__dirname, 'wild-spot-phone-dark.png')});
    ok(!(await ph.page.$eval('#insp', el => el.scrollWidth > el.clientWidth + 1)), 'spot card overflows sideways');
    ok(!ph.log.errors.length, ph.log.errors.join(' | '));
  });
  await ph.ctx.close();

  // topotrout.com itself (any address but /hunt): no Wildlife section, nothing about it in About the data, nothing asked of CPW's species service
  const ANIMALS = ['moose', 'elk', 'bear', 'lion', 'turkey', 'rattle'];
  const aboutText = async pg => {
    await pg.click('#menubtn'); await pg.click('#menu [data-act="about"]');
    await pg.waitForFunction(() => document.querySelector('#about').open);
    return pg.$eval('#about', d => d.innerText);
  };
  const WILDWORDS = /wildlife layers|species activity|\b(moose|elk|black bears?|mountain lions?|wild turkeys?|rattlesnakes?)\b/i;
  const hunt = await open(browser), plain = await open(browser, {url: 'https://reel.test/'});
  await test('without /hunt: no Wildlife section and no animals; every other layer is there', async () => {
    const order = await plain.page.$$eval('[data-grp]', s => s.map(x => x.dataset.grp));
    ok(order.join(',') === 'cond,fish,access,elev', order.join(','));
    ok(!(await plain.page.$(`${ANIMALS.map(k => `[data-l="${k}"]`).join(', ')}, [data-wv], #wildkey, [data-g="wild"]`)), 'a wildlife control is still in the panel');
    const all = await hunt.page.$$eval('[data-l]', c => c.map(x => x.dataset.l)), here = await plain.page.$$eval('[data-l]', c => c.map(x => x.dataset.l));
    ok(here.join() === all.filter(k => !ANIMALS.includes(k)).join() && here.length === all.length - 6, `${here.join()} | ${all.join()}`);
    ok(await plain.page.evaluate(() => document.querySelectorAll('#panel .ib').length) === here.length - 1, 'every layer but the rivers keeps its (i) button');
  });
  await test('without /hunt: About the data never mentions wildlife layers, and the CPW credit is for fishing and access; /hunt keeps both', async () => {
    const t = await aboutText(plain.page), m = WILDWORDS.exec(t);
    ok(!m, 'About mentions ' + (m && t.slice(Math.max(0, m.index - 60), m.index + 60)));
    ok(/Fishing and access layers: Colorado Parks and Wildlife\. CPW says its maps are a product and property of CPW/.test(t), 'credit');
    const u = await aboutText(hunt.page);
    ok(/Fishing, access and wildlife layers: Colorado Parks and Wildlife\./.test(u) && /\bMoose\b/.test(u) && /\bRattlesnakes\b/.test(u), 'the /hunt page lost its wildlife entries');
  });
  await test('without /hunt: the page asks CPW nothing about wildlife, and has no errors', async () => {
    await plain.page.click('#about-x');
    await clickMap(plain.page, P);
    await landDone(plain.page);
    ok(!plain.log.all.some(u => /CPWSpeciesData/.test(u)) && !plain.log.wild.length && !plain.log.wildQ.length, plain.log.all.filter(u => /CPWSpeciesData/.test(u)).join(' '));
    ok(!(await plain.page.evaluate(() => window.__map.src.wild.data)), 'the wildlife source was filled');
    ok(!plain.log.errors.length && !hunt.log.errors.length, [...plain.log.errors, ...hunt.log.errors].join(' | '));
  });
  await hunt.ctx.close(); await plain.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
