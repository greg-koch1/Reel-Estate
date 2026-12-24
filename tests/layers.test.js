// Offline test of the layer panel's sections, fishing closures and invasive species: mocked MapLibre that records
// layer visibility and source data, fixtures for every CPW service involved, everything else answers 404.
// Since Rev 1 the spot card has no Water row, so a click asks CPW nothing about closures or invasive species.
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
const pt = (x, y) => ({type: 'Point', coordinates: [x, y]});
const fcol = feats => ({type: 'FeatureCollection', features: feats.map((f, i) => ({type: 'Feature', id: i + 1, geometry: f.g, properties: f.p || {}}))});
const fut = new Date(Date.now() + 10 * 864e5), FUTURE = `${fut.getMonth() + 1}/${fut.getDate()}/${String(fut.getFullYear()).slice(2)}`;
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
  const log = {clos: [], ans: [], wash: [], errors: [], all: []};
  page.on('request', r => log.all.push(r.url()));
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url(), d = decodeURIComponent(u);
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    let m;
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
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  return {ctx, page, log};
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const vis = (page, id) => page.evaluate(i => window.__map.vis[i], id);
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());
const clickMap = (page, ll) => page.evaluate(l => window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: l}), ll);
const landDone = page => page.waitForFunction(() => !/Checking land status/.test(document.querySelector('#r-land').innerText));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser);

  await test('panel: rivers above the sections, Elevation last', async () => {
    const order = await page.$$eval('[data-grp]', s => s.map(x => x.dataset.grp));
    ok(order.join(',') === 'cond,fish,access,elev', order.join(','));
    ok(await page.$eval('#rivsw [data-l="hydro"]', c => c.checked && !c.closest('[data-grp]')), 'rivers checkbox on, outside the sections');
    ok(await page.$eval('#rivsw', el => el.nextElementSibling.dataset.grp === 'cond'), 'rivers checkbox not right above Conditions');
    const look = await page.$eval('#rivsw', el => ({cls: el.className, prev: el.previousElementSibling.id, mk: !!el.querySelector('.mk'), ib: !!el.parentElement.querySelector('#rivsw + .ib, #rivsw .ib'),
      font: getComputedStyle(el).fontSize, names: getComputedStyle(document.querySelector('#namesw')).fontSize}));
    ok(look.cls === 'namesw' && look.prev === 'namesw' && !look.mk && !look.ib, 'rivers checkbox not styled like the names switch: ' + JSON.stringify(look));
  });
  await test('panel: Public land leads Access, burn scars close Conditions, Fishery runs from Gold Medal to steepness with closures below the regulations; the spot card has Land and Weather', async () => {
    const acc = await page.$$eval('#gb-access [data-l]', l => l.map(x => x.dataset.l));
    ok(acc.join(',') === 'land,mvum,trails,rec', acc.join(','));
    const fish = await page.$$eval('#gb-fish [data-l]', l => l.map(x => x.dataset.l));
    ok(fish.join(',') === 'gold,spots,regs,closures,cutt,ans,ntemp,slope', fish.join(','));
    const cond = await page.$$eval('#gb-cond [data-l]', l => l.map(x => x.dataset.l));
    ok(cond.join(',') === 'gauges,wtemp,snotel,satsnow,burn', cond.join(','));
    const names = await page.$$eval('#panel .gname', g => g.map(x => x.textContent));
    ok(names.join('|') === 'Conditions|Fishery|Access|Elevation', names.join('|'));
    const rows = await page.$$eval('#i-rows dt', d => d.map(x => x.textContent));
    ok(rows.join(',') === 'Land,Weather', rows.join(','));
    ok(!log.clos.length && !log.ans.length, 'fetched before a layer is on');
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

  await test('spot card (Rev 1): no Water row, and a click asks CPW nothing about closures or invasive species', async () => {
    const before = {clos: log.clos.length, ans: log.ans.length};
    await clickMap(page, P);
    await landDone(page);
    await page.waitForTimeout(300);
    ok(!(await page.$('#r-water')), 'Water row still there');
    ok(log.clos.length === before.clos && log.ans.length === before.ans, `requests on click: ${JSON.stringify([before, {clos: log.clos.length, ans: log.ans.length}])}`);
    await page.screenshot({path: path.join(__dirname, 'layers-spot-laptop.png')});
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
    ok(shut.join(',') === 'cond:shut,fish:open,access:open,elev:shut', shut.join(','));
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
    ok(JSON.stringify(saved.open) === '{"cond":true,"fish":true,"access":true,"elev":false}', JSON.stringify(saved.open));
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
  // a visitor who had Access open for the closures, and Fishery shut
  const mv = await open(browser, {saved: {base: 'topo', open: {cond: false, fish: false, access: true, elev: false}, view: {c: [-105.3, 39.3], z: 10}}}), p = mv.page;
  const list = g => p.$$eval(`#gb-${g} [data-l]`, l => l.map(x => x.dataset.l).join()), count = g => text(p, `[data-grp="${g}"] .gcount`);
  await test('closures sit right below the regulations in Fishery, with their legend and caption, and Access keeps the rest', async () => {
    ok(await list('fish') === 'gold,spots,regs,closures,cutt,ans,ntemp,slope' && await list('access') === 'land,mvum,trails,rec', `${await list('fish')} | ${await list('access')}`);
    ok(await p.$eval('#gb-fish [data-key="closures"]', e => !!e.querySelector('#closkey') && !!e.querySelector('.cap')) && await p.$$eval('[data-key="closures"], [data-l="closures"]', l => l.length) === 2, 'legend or caption');
    const shut = await p.$$eval('[data-grp]', s => s.filter(x => !x.classList.contains('shut')).map(x => x.dataset.grp).join());
    ok(shut === 'access', 'sections opened or closed by the move: ' + shut);
  });
  await test("Fishery's switch and count take in the closures; Access's don't", async () => {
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
  await test('About the data lists the closures under Fishery, below the regulations', async () => {
    await p.click('#menubtn'); await p.click('#menu [data-act="about"]');
    const t = await p.$$eval('#about h4, #about .lay > b', l => l.map(x => x.tagName === 'H4' ? `# ${x.textContent}` : x.textContent));
    const from = t.indexOf('# Fishery'), to = t.indexOf('# Access');
    ok(t.slice(from, to).join('|') === '# Fishery|Gold Medal waters|CPW fishing spots|Special fishing regulations|Fishing closures and salvages|Native cutthroat waters|Invasive species in the water|Summer water temperature|Stream steepness', t.join('|'));
    ok(t.filter(x => x === 'Fishing closures and salvages').length === 1, 'listed twice');
  });
  await mv.ctx.close();

  // services down
  const bad = await open(browser, {fail: {clos: true}});
  await test("failures: closures say so when CPW doesn't answer", async () => {
    await bad.page.click('[data-grp="fish"] .gx');
    await bad.page.click('[data-l="closures"]');
    await bad.page.waitForFunction(() => document.querySelector('[data-note="closures"]').textContent === 'trouble loading');
    await clickMap(bad.page, P);
    await landDone(bad.page);
    ok(!bad.log.errors.length, bad.log.errors.join(' | '));
  });
  await bad.ctx.close();

  // phone, dark
  const ph = await open(browser, {ctx: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: 'dark'}});
  await test('phone: the layer list and spot card fit the screen', async () => {
    await ph.page.click('#ptoggle');
    await ph.page.click('[data-grp="fish"] .gx');
    await ph.page.click('[data-l="closures"]');
    await ph.page.$eval('[data-grp="fish"]', el => el.scrollIntoView());
    await ph.page.waitForTimeout(400);
    await ph.page.screenshot({path: path.join(__dirname, 'layers-panel-phone-dark.png')});
    const over = await ph.page.$eval('#pbody', el => el.scrollWidth > el.clientWidth + 1);
    ok(!over, 'panel overflows sideways');
    await ph.page.click('#ptoggle');
    await clickMap(ph.page, P);
    await landDone(ph.page);
    await ph.page.screenshot({path: path.join(__dirname, 'layers-spot-phone-dark.png')});
    ok(!(await ph.page.$eval('#insp', el => el.scrollWidth > el.clientWidth + 1)), 'spot card overflows sideways');
    ok(!ph.log.errors.length, ph.log.errors.join(' | '));
  });
  await ph.ctx.close();

  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
