// Offline test of the Rev 1 changes: the menu button, the parcel layer gone, and the cut-down spot card (elevation and coordinates,
// public or private land with the agency, a Get Forecast button, a Directions link), and the first visit opening on the whole state
// with no spot picked. Since December 12, 2026 the Land row is worded as what BLM's land status map shows, and a CPW property reads as
// public access with its name and a reminder to check the property's rules. Mocked MapLibre; stand-in answers for the BLM land map,
// CPW land, PAD-US's names, USGS elevation and the Weather Service; every other request is logged and answered 404.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const lands = require('./fixtures/lands.js'), fedland = require('./fixtures/fedland.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
// the page's own shared code, for the addresses in its table of federal land pages
const RD = new Function(/<script id="reel-data">([\s\S]*?)<\/script>/.exec(PAGE)[1] + '\n;return ReelData;')();
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.opts = o; this.z = o.zoom; this.src = {}; this.imgs = new Set(); this.qrf = []; this.style = o.style;
      this.c = o.center || (o.bounds ? [(o.bounds[0][0] + o.bounds[1][0]) / 2, (o.bounds[0][1] + o.bounds[1][1]) / 2] : [0, 0]);
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty() {} setPaintProperty() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;

// test spots, by longitude: what the BLM land map and CPW's land map say there. The names come from the records in fixtures/lands.js, in a small fedland archive or from PAD-US itself
const SPOTS = {
  forest: {lng: -105.80445, lat: 40.62808, sma: 'USFS'},
  priv: {lng: -105.1, lat: 40.5, sma: 'PVT'},
  nothing: {lng: -105.12, lat: 40.5, sma: null},
  undet: {lng: -105.11, lat: 40.5, sma: 'UND'},
  easement: {lng: -105.2, lat: 40.5, sma: 'PVT', cpw: 'Poudre River SWA (Fishing Easement)', cpwUrl: ' https://cpw.state.co.us/state-wildlife-areas/poudre-river-swa\t'},
  cpwNoUrl: {lng: -105.21, lat: 40.5, sma: 'PVT', cpw: 'Some SWA'},
  cpwBlank: {lng: -105.22, lat: 40.5, sma: 'PVT', cpw: 'Some SWA', cpwUrl: '  '},
  cpwBad: {lng: -105.23, lat: 40.5, sma: 'PVT', cpw: 'Some SWA', cpwUrl: 'javascript:alert(1)'},
  base: {lng: -104.8, lat: 38.74, sma: 'DOD'},
  cpwNoName: {lng: -105.25, lat: 40.5, sma: null, cpw: ' '},
  trust: {lng: -105.3, lat: 40.5, sma: 'ST'},
  tribal: {lng: -107.9, lat: 37.1, sma: 'BIA'},
  blm: {lng: -106.5, lat: 39.6, sma: 'BLM'},
  down: {lng: -105.4, lat: 40.5, smaDown: true},
  park: {lng: -105.6486, lat: 40.3119, sma: 'NPS'},
  office: {lng: -106.8, lat: 39.6, sma: 'BLM'},
  conserve: {lng: -108.85, lat: 39.15, sma: 'BLM'},
  // inside Roosevelt National Forest, but not the Forest Service's
  borIn: {lng: -106.01, lat: 40.9, sma: 'BOR'},
  privIn: {lng: -105.6, lat: 40.9, sma: 'PVT'},
  stateIn: {lng: -105.61, lat: 40.9, sma: 'ST'},
  undetIn: {lng: -105.62, lat: 40.9, sma: null},
  cpwIn: {lng: -105.42, lat: 40.92, sma: 'USFS', cpw: 'Forest Lakes SWA'}
};
// the tile at a point outside every tile the archive has
const BARE = {lng: -103.2, lat: 40.2, sma: 'BLM'};
const ARCHIVE = fedland.archive(RD, Object.values(SPOTS).map(s => [s.lng, s.lat]));
const ON_BLM = "on BLM's land status map";
const NAMED = "Agency from BLM's land status map, name from USGS.", FOREST = `Public land\nU.S. Forest Service: Comanche Peak Wilderness, Roosevelt National Forest\n${NAMED}`;
const CPW_RULES = "Some CPW properties allow only walk-in access, only fishing or only certain seasons. Check the property's rules before you go.";
const byLng = x => Object.values(SPOTS).find(s => Math.abs(s.lng - x) < 1e-6);
const H = 36e5, hour0 = Math.floor(Date.now() / H) * H, iso = ms => new Date(ms).toISOString().replace('.000Z', '+00:00');
const HOURLY = {properties: {updateTime: iso(Date.now() - H), elevation: {unitCode: 'wmoUnit:m', value: 2600}, periods: Array.from({length: 14}, (_, i) => ({startTime: iso(hour0 + i * H), endTime: iso(hour0 + (i + 1) * H),
  temperature: 38 - i, temperatureUnit: 'F', windSpeed: '8 mph', windDirection: 'W', probabilityOfPrecipitation: {value: 10}, shortForecast: 'Sunny'}))}};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

// tiles: the archive's bytes, or null for a tiles site without it
async function open(browser, ctxOpts = {}, tiles = ARCHIVE) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, ...ctxOpts});
  // a returning visitor, so the map opens where they left off
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {cond: true, access: true}, view: {c: [-105.6, 40.4], z: 11}})));
  const page = await ctx.newPage();
  // fed: every question to PAD-US. net.fed changes its answers: a status to fail with, an answer to give, or a promise to wait for first.
  // tiles: every read of the tiles site; net.tile: a promise its answers wait for, or a status to fail a read of the archive with
  const log = {other: [], nws: [], land: [], fed: [], tiles: [], errors: []}, net = {fed: null, tile: null};
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url(), d = decodeURIComponent(u), json = (b, status = 200) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(b)});
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    if (/reel\.test\/(vendor|data)\//.test(u)) return route.fulfill({status: 404, contentType: 'text/plain', body: ''});
    const g = /"x":(-?[\d.]+)/.exec(d) || /geometry=(-?[\d.]+)/.exec(d), s = g && byLng(+g[1]);
    if (/BLM_Natl_SMA_Cached_without_PriUnk\/MapServer\/1\/query/.test(u)) {
      log.land.push(d);
      if (s && s.smaDown) return json({error: 'down'}, 500);
      return json({type: 'FeatureCollection', features: s && s.sma ? [{type: 'Feature', geometry: null, properties: {ADMIN_AGENCY_CODE: s.sma, ADMIN_UNIT_NAME: 'Some unit'}}] : []});
    }
    if (/LandAccess2025\/MapServer\/0\/query/.test(u)) {
      log.land.push(d);
      return json({type: 'FeatureCollection', features: s && s.cpw ? [{type: 'Feature', geometry: null, properties: {PropName: s.cpw, CPW_URL: s.cpwUrl === undefined ? null : s.cpwUrl}}] : []});
    }
    if (/\/reel-estate-tiles\//.test(u)) {
      log.tiles.push(u.split('/').pop());
      const how = net.tile;
      if (how && how.then) await how;
      if (typeof how === 'number' && /pmtiles$/.test(u)) return json({}, how);
      return route.fulfill(fedland.serve(tiles, u, route.request().headers())).catch(() => {});
    }
    if (/Manager_Name_PADUS/.test(u)) {
      const body = route.request().postData(), how = net.fed;
      log.fed.push({url: u, method: route.request().method(), q: new URLSearchParams(body || '')});
      if (typeof how === 'number') return json({error: 'down'}, how);
      if (how && how.then) await how; else if (how) return json(how);
      return json(lands.answer(u, body).body).catch(() => {}); // the page may have given up on it
    }
    if (/epqs\.nationalmap\.gov/.test(u)) return json({value: 8441.6});
    if (u.startsWith('https://api.weather.gov/')) {
      log.nws.push(u);
      if (/\/points\//.test(u)) return json({properties: {forecastHourly: 'https://api.weather.gov/gridpoints/BOU/1,2/forecast/hourly', forecastGridData: 'https://api.weather.gov/gridpoints/BOU/1,2'}});
      if (/forecast\/hourly/.test(u)) return json(HOURLY);
      return json({properties: {windGust: {uom: 'wmoUnit:km_h-1', values: []}, weather: {values: []}}});
    }
    log.other.push(u);
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  page.live = !tiles;
  return {ctx, page, log, net};
}
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());
const click = (page, s) => page.evaluate(l => { window.__map.qrf = []; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: l}); }, {lng: s.lng, lat: s.lat});
// the Land row once every service has answered, or before the name has with early. page.live: the names come from PAD-US
async function clickSpot(page, s, early) {
  const fed = early || !page.live ? null : page.waitForResponse(r => /Manager_Name_PADUS/.test(r.url()));
  await click(page, s);
  await fed;
  await page.waitForFunction(() => !/Checking land status/.test(document.querySelector('#r-land').innerText) && document.querySelector('#i-elev').textContent !== '…');
  if (!early) await page.waitForTimeout(page.live ? 80 : 200);
  return text(page, '#r-land');
}
const dot = page => page.$eval('#r-land .dot', d => ['ok', 'warn', 'bad'].find(c => d.classList.contains(c)));

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log, net} = await open(browser);
  // the same page with no fedland archive, so the names come from PAD-US
  const F = await open(browser, {}, null);

  await test('returning visitor: the map opens where they left off, with no spot picked', async () => {
    const o = await page.evaluate(() => ({c: window.__map.opts.center, z: window.__map.opts.zoom, b: window.__map.opts.bounds || null}));
    ok(JSON.stringify(o) === '{"c":[-105.6,40.4],"z":11,"b":null}', JSON.stringify(o));
    ok(await page.$eval('#insp', el => el.hidden), 'spot card open');
  });

  await test('panel: property lines and owners are gone, and the access section keeps its other layers', async () => {
    ok(!(await page.$('[data-l="parcels"]')) && !(await page.$('[data-key="parcels"]')) && !(await page.$('button[aria-controls="about-parcels"]')), 'parcel layer still in the panel');
    const access = await page.$$eval('#gb-access [data-l]', l => l.map(x => x.dataset.l));
    ok(access.join(',') === 'closures,land,cpw,mvum,usfs,nps,other,rec', access.join(','));
    const style = await page.evaluate(() => [Object.keys(window.__map.style.sources).filter(k => /parcel/.test(k)), window.__map.style.layers.map(l => l.id).filter(k => /parcel/.test(k))]);
    ok(!style[0].length && !style[1].length, 'parcels in the map style: ' + JSON.stringify(style));
    ok(!/county assessors/i.test(await text(page, '.src')), 'footer still credits county assessors');
  });

  await test('menu: the button opens a drop-down with About the data, Terms and privacy and Feedback, and Esc, a pick or a click elsewhere closes it', async () => {
    const btn = page.locator('#menubtn');
    ok(await btn.getAttribute('aria-expanded') === 'false' && await btn.getAttribute('aria-haspopup') === 'menu' && await btn.getAttribute('aria-label') === 'Menu', 'button attributes');
    ok(await page.$eval('#menu', m => m.hidden), 'menu open on load');
    await btn.click();
    ok(!(await page.$eval('#menu', m => m.hidden)) && await btn.getAttribute('aria-expanded') === 'true', 'menu did not open');
    const items = await page.$$eval('#menu [role="menuitem"]', b => b.map(x => x.textContent));
    ok(JSON.stringify(items) === '["About the data","Terms and privacy","Feedback"]', JSON.stringify(items));
    ok(await page.evaluate(() => document.activeElement.textContent) === 'About the data', 'focus not on the first item');
    await page.screenshot({path: path.join(__dirname, 'rev1-menu-laptop.png'), clip: {x: 0, y: 0, width: 380, height: 220}});
    await page.keyboard.press('Escape');
    ok(await page.$eval('#menu', m => m.hidden) && await page.evaluate(() => document.activeElement.id) === 'menubtn', 'Esc did not close and return focus');
    await btn.click();
    await page.click('#menu [data-act="about"]');
    ok(await page.$eval('#menu', m => m.hidden), 'picking the item did not close the menu');
    ok(await page.$eval('#about', d => d.open), 'About did not open');
    await page.keyboard.press('Escape');
    await btn.click();
    await page.mouse.click(700, 500);
    ok(await page.$eval('#menu', m => m.hidden) && await btn.getAttribute('aria-expanded') === 'false', 'a click elsewhere did not close the menu');
    ok(await page.$eval('#panel', p => p.classList.contains('open')), 'the menu folded the panel');
  });

  // the statewide sets the page loads on open (gauges, CPW spots, Gold Medal) come before this mark
  await page.waitForTimeout(500);
  const mark = log.other.length;
  await test('spot card: elevation and coordinates, then Land and Weather only, and a Directions link only', async () => {
    const land = await clickSpot(page, SPOTS.forest);
    ok(await text(page, '#i-elev') === '8,442 ft' && await text(page, '#i-ll') === '40.62808, -105.80445', 'header');
    const rows = await page.$$eval('#i-rows dt', d => d.map(x => x.textContent));
    ok(rows.join(',') === 'Land,Weather', rows.join(','));
    const links = await page.$$eval('#insp .ilinks a', a => a.map(x => [x.textContent, x.href]));
    ok(links.length === 1 && links[0][0] === 'Directions' && links[0][1] === 'https://www.google.com/maps/dir/?api=1&destination=40.628080,-105.804450', JSON.stringify(links));
    ok(land === FOREST, JSON.stringify(land));
    const q = log.land.find(x => /BLM_Natl_SMA/.test(x));
    ok(/outFields=ADMIN_AGENCY_CODE&/.test(q), 'asks only for the agency: ' + q);
  });
  await test('spot card: a click asks only the land maps and the elevation service, not the Weather Service or any other layer', async () => {
    const other = log.other.slice(mark).filter(u => !/elevation-tiles-prod|USGSTopo|USGSHydro|World_|Reference/.test(u));
    ok(!other.length, 'other requests: ' + other.join('\n'));
    ok(!log.nws.length, 'Weather Service asked before the button: ' + log.nws.join());
    // the name comes from the map tiles: the list of archives, the archive's first bytes and one tile, and PAD-US isn't asked
    ok(log.land.length === 2 && !log.fed.length, `${log.land.length} land maps, ${log.fed.length} PAD-US`);
    ok(log.tiles.length === 3 && log.tiles[0] === 'tiles.json' && log.tiles.slice(1).every(f => /^fedland-/.test(f)), log.tiles.join());
    // the same spot again reads nothing more
    ok(await clickSpot(page, SPOTS.forest) === FOREST && log.tiles.length === 3 && !log.fed.length, log.tiles.join());
  });
  await test('Land: without the archive, PAD-US is asked once per click, about the point clicked, as a form and without shapes', async () => {
    const {page, log} = F;
    ok(await clickSpot(page, SPOTS.forest) === FOREST && log.fed.length === 1, `${log.fed.length} PAD-US, ${await text(page, '#r-land')}`);
    ok(!log.tiles.some(f => /pmtiles/.test(f)), log.tiles.join());
    const {url, method, q} = log.fed[0], g = JSON.parse(q.get('geometry'));
    ok(method === 'POST' && /\/Manager_Name_PADUS\/FeatureServer\/0\/query$/.test(url), `${method} ${url}`);
    ok(g.x === -105.80445 && g.y === 40.62808 && q.get('geometryType') === 'esriGeometryPoint' && q.get('spatialRel') === 'esriSpatialRelIntersects' && q.get('returnGeometry') === 'false' && q.get('outFields') === 'FeatClass,Mang_Name,Des_Tp,Unit_Nm', q.toString());
  });
  await test("Land: private land says what BLM's map shows, with a red dot", async () => {
    let t = await clickSpot(page, SPOTS.priv);
    ok(t === `Private land\nPrivate ${ON_BLM}. Ask the owner first.`, JSON.stringify(t));
    ok(await dot(page) === 'bad', 'red dot');
    t = await clickSpot(page, SPOTS.undet);
    ok(t === `Private land\nNo public agency ${ON_BLM}, so treat it as private.`, 'agency not mapped: ' + JSON.stringify(t));
    ok(await dot(page) === 'bad', 'red dot (not mapped)');
    t = await clickSpot(page, SPOTS.nothing);
    ok(t === `Private land\nNo public agency ${ON_BLM}, so treat it as private.`, 'no answer at all: ' + JSON.stringify(t));
  });
  await test("Land: public land names the agency as shown on BLM's map, and never as a ruling", async () => {
    let t = await clickSpot(page, SPOTS.blm);
    ok(t === `Public land\nBureau of Land Management, ${ON_BLM}`, JSON.stringify(t));
    ok(await dot(page) === 'ok', 'green dot');
    t = await clickSpot(page, SPOTS.trust);
    ok(t === `Public land\nState of Colorado, ${ON_BLM}\nMost state trust land is closed to the public unless CPW leases it.`, JSON.stringify(t));
    ok(await dot(page) === 'warn', 'amber dot for state land');
    t = await clickSpot(page, SPOTS.tribal);
    ok(t === `Tribal land\nTribal ${ON_BLM}. Tribal permits and rules apply.`, JSON.stringify(t));
    ok(await clickSpot(page, SPOTS.down) === 'The land status service did not answer.', await text(page, '#r-land'));
  });
  await test("Land: a CPW property is public access, named, with a reminder to check the property's rules", async () => {
    let t = await clickSpot(page, SPOTS.easement);
    ok(t === `Public access\nColorado Parks and Wildlife: Poudre River SWA (Fishing Easement)\n${CPW_RULES}`, 'CPW easement on private land: ' + JSON.stringify(t));
    ok(await dot(page) === 'ok', 'green dot');
    t = await clickSpot(page, SPOTS.cpwNoName);
    ok(t === `Public access\nColorado Parks and Wildlife\n${CPW_RULES}`, 'CPW property with no name: ' + JSON.stringify(t));
    ok(!(await page.$('#r-land b, #r-land i, #r-land a')), 'markup in the land row');
  });
  await test('Land: federal land is named from the map tiles, with BLM still deciding the agency and no question to PAD-US', async () => {
    const is = async (s, want, d) => { const t = await clickSpot(page, SPOTS[s]); ok(t === want && await dot(page) === d, `${s}: ${JSON.stringify(t)} ${await dot(page)}`); };
    await is('forest', FOREST, 'ok');
    await is('park', `Public land\nNational Park Service: Rocky Mountain National Park\n${NAMED}`, 'ok');
    await is('office', `Public land\nBureau of Land Management: Colorado River Valley Field Office\n${NAMED}`, 'ok');
    await is('conserve', `Public land\nBureau of Land Management: McInnis Canyons National Conservation Area\n${NAMED}`, 'ok');
    // a forest's record under other owners' land changes nothing
    await is('borIn', `Public land\nBureau of Reclamation, ${ON_BLM}`, 'ok');
    await is('privIn', `Private land\nPrivate ${ON_BLM}. Ask the owner first.`, 'bad');
    await is('undetIn', `Private land\nNo public agency ${ON_BLM}, so treat it as private.`, 'bad');
    await is('stateIn', `Public land\nState of Colorado, ${ON_BLM}\nMost state trust land is closed to the public unless CPW leases it.`, 'warn');
    await is('cpwIn', `Public access\nColorado Parks and Wildlife: Forest Lakes SWA\n${CPW_RULES}`, 'ok');
    // no unit in the tile, and no tile at all, both mean no name
    const n = log.tiles.length;
    await is('blm', `Public land\nBureau of Land Management, ${ON_BLM}`, 'ok');
    SPOTS.bare = BARE;
    await is('bare', `Public land\nBureau of Land Management, ${ON_BLM}`, 'ok');
    ok(!log.fed.length && log.tiles.length === n, `${log.fed.length} PAD-US, ${log.tiles.slice(n)}`);
  });
  await test('Land: an archive that opens but can\'t be read asks PAD-US once, and the next click reads the tiles again', async () => {
    const A = await open(browser);
    await clickSpot(A.page, SPOTS.park);
    ok(!A.log.fed.length, 'asked PAD-US');
    A.net.tile = 503;
    const asked = A.page.waitForResponse(r => /Manager_Name_PADUS/.test(r.url()));
    await click(A.page, SPOTS.forest); await asked;
    await A.page.waitForFunction(() => /Comanche Peak Wilderness/.test(document.querySelector('#r-land').innerText));
    ok(await text(A.page, '#r-land') === FOREST && A.log.fed.length === 1, `${A.log.fed.length}: ${await text(A.page, '#r-land')}`);
    A.net.tile = null;
    ok(await clickSpot(A.page, SPOTS.forest) === FOREST && A.log.fed.length === 1, `${A.log.fed.length} PAD-US`);
    await A.ctx.close();
  });
  await test('Land: with the archive slow the agency shows first, and of two quick clicks only the second spot is named', async () => {
    const A = await open(browser), {page, net, log} = A;
    let go; net.tile = new Promise(r => { go = r; });
    ok(await clickSpot(page, SPOTS.forest, true) === `Public land\nU.S. Forest Service, ${ON_BLM}`, 'waited for the name: ' + await text(page, '#r-land'));
    await click(page, SPOTS.park);
    await page.waitForFunction(() => /National Park Service/.test(document.querySelector('#r-land').innerText));
    go(); net.tile = null;
    const PARK = `Public land\nNational Park Service: Rocky Mountain National Park\n${NAMED}`;
    await page.waitForFunction(() => /Rocky Mountain/.test(document.querySelector('#r-land').innerText));
    await page.waitForTimeout(200);
    ok(await text(page, '#r-land') === PARK && !log.fed.length, `${log.fed.length} PAD-US, ${await text(page, '#r-land')}`);
    // a first spot whose tile fails after the second click doesn't ask PAD-US for a card that's gone
    net.tile = new Promise(r => { go = () => r(); });
    await clickSpot(page, SPOTS.office, true);
    const held = log.tiles.length;
    ok(held > 0, 'nothing held');
    await clickSpot(page, SPOTS.blm, true);
    go(); net.tile = null; await page.waitForTimeout(200);
    ok(await text(page, '#r-land') === `Public land\nBureau of Land Management, ${ON_BLM}` && !log.fed.length, await text(page, '#r-land'));
    await A.ctx.close();
  });
  // every link in the Land row: its text, address, where it opens and what it's allowed
  const landLinks = (p = page) => p.$$eval('#r-land a', l => l.map(a => [a.textContent, a.getAttribute('href'), a.target, a.rel]));
  const linkTo = (n, u) => [n, u, '_blank', 'noopener'];
  await test('Land: each federal name with a page is a link of its own, and one without a page is plain', async () => {
    const has = n => { const u = RD.landUrl('co', n); ok(/^https:\/\//.test(u || ''), `${n}: ${u}`); return linkTo(n, u); };
    const is = async (s, ...want) => { await clickSpot(page, SPOTS[s]); const got = await landLinks(); ok(JSON.stringify(got) === JSON.stringify(want), `${s}: ${JSON.stringify(got)}`); };
    await is('base');
    ok(await text(page, '#r-land') === `Public land\nDepartment of Defense: Fort Carson\n${NAMED}`, await text(page, '#r-land'));
    await is('borIn'); await is('privIn'); await is('stateIn'); await is('blm');
    await is('forest', has('Comanche Peak Wilderness'), has('Roosevelt National Forest'));
    // the agency and the comma stay outside the links
    ok(await page.$eval('#r-land .names', e => [...e.childNodes].map(n => n.nodeType === 3 ? n.data : `[${n.textContent}]`).join('')) === 'U.S. Forest Service: [Comanche Peak Wilderness], [Roosevelt National Forest]', 'where the links start and end');
    await is('park', has('Rocky Mountain National Park'));
    await is('office', has('Colorado River Valley Field Office'));
    // a name with no page, which only PAD-US's stand-in can give
    F.net.fed = {features: ['Roosevelt National Forest', 'Made Up National Forest'].map(Unit_Nm => ({properties: {FeatClass: 'Fee', Mang_Name: 'USFS', Des_Tp: 'NF', Unit_Nm}}))};
    const t = await clickSpot(F.page, SPOTS.forest), got = await landLinks(F.page);
    F.net.fed = null;
    ok(t === `Public land\nU.S. Forest Service: Made Up National Forest, Roosevelt National Forest\n${NAMED}` && JSON.stringify(got) === JSON.stringify([has('Roosevelt National Forest')]), `${t} ${JSON.stringify(got)}`);
  });
  await test("Land: a CPW property links to CPW's page, and is plain when the address is missing, blank or not a web address", async () => {
    await clickSpot(page, SPOTS.easement);
    ok(JSON.stringify(await landLinks()) === JSON.stringify([linkTo('Poudre River SWA (Fishing Easement)', 'https://cpw.state.co.us/state-wildlife-areas/poudre-river-swa')]), JSON.stringify(await landLinks()));
    ok(/outFields=PropName,CPW_URL&/.test(log.land.filter(x => /LandAccess/.test(x)).at(-1)), 'fields asked for');
    for (const s of ['cpwNoUrl', 'cpwBlank', 'cpwBad', 'cpwNoName']) {
      const t = await clickSpot(page, SPOTS[s]);
      ok(!(await landLinks()).length && t === `Public access\nColorado Parks and Wildlife${s === 'cpwNoName' ? '' : ': Some SWA'}\n${CPW_RULES}`, `${s}: ${JSON.stringify(t)} ${JSON.stringify(await landLinks())}`);
    }
  });
  await test('Land: links show keyboard focus and stand out in light and dark, and nothing is asked of their sites before a click', async () => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({colorScheme});
      await clickSpot(page, SPOTS.easement);
      await page.keyboard.press('Tab');
      await page.focus('#r-land a');
      const c = await page.$eval('#r-land a', a => {
        const lum = s => { const v = s.match(/[\d.]+/g).slice(0, 3).map(x => x / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const s = getComputedStyle(a), l = [lum(s.color), lum(getComputedStyle(document.querySelector('#insp')).backgroundColor)].sort((x, y) => y - x);
        return {ratio: (l[0] + 0.05) / (l[1] + 0.05), line: s.textDecorationLine, focus: a.matches(':focus-visible') && s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2};
      });
      ok(c.ratio >= 4.5 && c.line === 'underline' && c.focus, `${colorScheme}: ${JSON.stringify(c)}`);
    }
    await page.emulateMedia({colorScheme: 'light'});
    const hosts = Object.values(RD.STATES.co.landLinks).map(u => new URL(u).host).concat('cpw.state.co.us');
    ok(!log.other.some(u => hosts.includes(new URL(u).host)), 'asked before a click: ' + log.other.filter(u => hosts.includes(new URL(u).host)).join());
  });
  await test('Land: a name goes in as text, never as markup', async () => {
    const {page, net} = F;
    net.fed = {features: [{properties: {FeatClass: 'Fee', Mang_Name: 'USFS', Des_Tp: 'NF', Unit_Nm: '<b>Bold</b> <img src=x> National Forest'}}]};
    const t = await clickSpot(page, SPOTS.forest);
    net.fed = null;
    ok(!(await page.$('#r-land b, #r-land img')) && /U\.S\. Forest Service: .*National Forest\n/.test(t), JSON.stringify(t));
  });
  await test("Land: with PAD-US down, busy or empty the row is BLM's alone, with no error shown and no second try", async () => {
    const {page, net, log} = F;
    for (const [how, v] of [['HTTP 500', 500], ['HTTP 429', 429], ['429 in the answer', {error: {code: 429, message: 'Too many large geometry requests'}}], ['nothing there', {type: 'FeatureCollection', features: []}], ['no list', {}]]) {
      const n = log.fed.length;
      net.fed = v;
      const t = await clickSpot(page, SPOTS.forest);
      net.fed = null;
      ok(t === `Public land\nU.S. Forest Service, ${ON_BLM}` && await dot(page) === 'ok' && log.fed.length === n + 1, `${how}: ${JSON.stringify(t)}, ${log.fed.length - n} calls`);
    }
  });
  await test('Land: the agency shows before a slow name arrives from PAD-US, and a late name is dropped after a second click', async () => {
    const {page, net} = F;
    let go; net.fed = new Promise(r => { go = r; });
    ok(await clickSpot(page, SPOTS.forest, true) === `Public land\nU.S. Forest Service, ${ON_BLM}`, 'waited for the name: ' + await text(page, '#r-land'));
    go(); net.fed = null;
    await page.waitForFunction(() => /Comanche Peak Wilderness/.test(document.querySelector('#r-land').innerText));
    ok(await text(page, '#r-land') === FOREST, await text(page, '#r-land'));
    net.fed = new Promise(r => { go = r; });
    await clickSpot(page, SPOTS.forest, true);
    net.fed = null;
    const want = `Public land\nBureau of Land Management, ${ON_BLM}`;
    ok(await clickSpot(page, SPOTS.blm) === want, 'second click: ' + await text(page, '#r-land'));
    const late = page.waitForResponse(r => /Manager_Name_PADUS/.test(r.url()));
    go(); await late; await page.waitForTimeout(150);
    ok(await text(page, '#r-land') === want, 'the first spot’s name landed on the second: ' + await text(page, '#r-land'));
  });
  await test('Land: the page gives up on PAD-US after 8 seconds and leaves the row as it was', async () => {
    const {page, net, log} = F;
    let go; net.fed = new Promise(r => { go = r; });
    const n = log.fed.length, t = Date.now(), gone = page.waitForEvent('requestfailed', {predicate: r => /Manager_Name_PADUS/.test(r.url()), timeout: 20000});
    await clickSpot(page, SPOTS.forest, true);
    await gone;
    const ms = Date.now() - t;
    go(); net.fed = null; await page.waitForTimeout(150);
    ok(ms > 7500 && ms < 12000 && log.fed.length === n + 1, `${ms} ms, ${log.fed.length - n} calls`);
    ok(await text(page, '#r-land') === `Public land\nU.S. Forest Service, ${ON_BLM}`, await text(page, '#r-land'));
  });
  await test('Weather: a Get Forecast button, and the forecast once it is clicked', async () => {
    await clickSpot(page, SPOTS.forest);
    ok(await text(page, '#r-wx') === 'Get Forecast' && await page.$eval('#r-wx button', b => b.type === 'button'), await text(page, '#r-wx'));
    ok(!log.nws.length, 'asked before the click');
    await page.click('#r-wx button');
    await page.waitForFunction(() => /°F/.test(document.querySelector('#r-wx').innerText));
    const t = await text(page, '#r-wx');
    ok(/^38°F · sunny/.test(t) && /Wind W 8 mph/.test(t) && /Sunrise .*sunset/.test(t) && /moon, \d+% lit/.test(t) && /NWS forecast/.test(t), t);
    ok(log.nws.length === 3, 'three Weather Service requests: ' + log.nws.length);
    await page.$eval('#r-wx', el => el.scrollIntoView());
    await page.screenshot({path: path.join(__dirname, 'rev1-spot-laptop.png')});
    // another spot starts again with the button
    await clickSpot(page, SPOTS.blm);
    ok(await text(page, '#r-wx') === 'Get Forecast', 'button not back for a new spot');
  });
  await test('feature cards still sit above the rows', async () => {
    await page.evaluate(() => { window.__map.qrf = [{layer: {id: 'gold'}, properties: {WATERNAME: 'Cache la Poudre River', Gold_Medal_Stretch: 'Pingree Park Road to Hewlett Gulch'}, geometry: {type: 'LineString', coordinates: [[-105.5, 40.68], [-105.4, 40.69]]}}]; });
    await page.evaluate(() => window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: -105.8, lat: 40.62808}}));
    ok(/Gold Medal water\s*Cache la Poudre River\s*Pingree Park Road to Hewlett Gulch/.test(await text(page, '#i-feat')), await text(page, '#i-feat'));
    ok((await page.$$eval('#i-rows dt', d => d.map(x => x.textContent))).join() === 'Land,Weather', 'rows');
    await page.evaluate(() => { window.__map.qrf = []; });
  });
  await test('Esc closes the spot card', async () => {
    await page.keyboard.press('Escape');
    ok(await page.$eval('#insp', el => el.hidden), 'still open');
  });
  await test('no page errors', async () => ok(!log.errors.length, log.errors.join(' | ')));
  await ctx.close();

  // first visit, on a laptop and on a phone: the whole state, fitted beside the layers panel (below its title bar on a phone), no spot
  for (const [name, opts, pad] of [['laptop', {viewport: {width: 1280, height: 860}}, {top: 32, bottom: 32, left: 372, right: 72}],
    ['phone', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}, {top: 72, bottom: 24, left: 16, right: 16}]]) {
    const first = await browser.newContext(opts);
    const fp = await first.newPage(), ferr = [], reqs = [];
    fp.on('pageerror', e => ferr.push(String(e)));
    await fp.route('**/*', route => {
      const u = route.request().url();
      reqs.push(u);
      if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
      if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
      return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
    });
    await fp.goto('https://reel.test/');
    await fp.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
    await fp.waitForTimeout(800);
    await test(`first visit (${name}): the whole state in view, no spot picked`, async () => {
      const o = await fp.evaluate(() => ({center: window.__map.opts.center || null, zoom: window.__map.opts.zoom ?? null, bounds: window.__map.opts.bounds, fit: window.__map.opts.fitBoundsOptions, max: window.__map.opts.maxBounds}));
      ok(JSON.stringify(o.bounds) === '[[-109.06,36.99],[-102.04,41]]' && o.center === null && o.zoom === null, JSON.stringify(o));
      ok(JSON.stringify(o.fit) === JSON.stringify({padding: pad}), JSON.stringify(o.fit));
      // a portrait phone can pan further north and south, so the state's full width fits
      ok(JSON.stringify(o.max) === (name === 'phone' ? '[[-112.3,31],[-100.6,47]]' : '[[-112.3,36.3],[-100.6,41.7]]'), JSON.stringify(o.max));
      ok(await fp.$eval('#insp', e => e.hidden), 'spot card open');
      ok(!(await fp.$('#i-example')), 'example line still in the page');
      ok(!reqs.some(u => /epqs\.nationalmap|BLM_Natl_SMA|LandAccess2025|Manager_Name_PADUS|api\.weather\.gov/.test(u)), 'a spot was looked up: ' + reqs.filter(u => /epqs|SMA|LandAccess|PADUS|weather/.test(u)).join());
      ok(!ferr.length, ferr.join(' | '));
    });
    await first.close();
  }

  // a link with a view: MapLibre's hash takes over, and no spot opens
  const linked = await browser.newContext({viewport: {width: 1280, height: 860}});
  const lp = await linked.newPage(), lerr = [];
  lp.on('pageerror', e => lerr.push(String(e)));
  await lp.route('**/*', route => {
    const u = route.request().url();
    if (u.split('#')[0] === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await lp.goto('https://reel.test/#13/39.5/-106');
  await lp.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  await lp.waitForTimeout(500);
  await test('a link with a view opens no spot', async () => {
    ok(await lp.evaluate(() => window.__map.opts.hash === true), 'hash off');
    ok(await lp.$eval('#insp', e => e.hidden), 'spot card open');
    ok(!lerr.length, lerr.join(' | '));
  });
  await linked.close();

  // phone, dark
  const ph = await open(browser, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: 'dark'}, null);
  await test('phone: the menu and the spot card fit the screen, with the CPW reminder', async () => {
    await ph.page.click('#menubtn');
    ok(!(await ph.page.$eval('#menu', m => m.hidden)), 'menu');
    const r = await ph.page.$eval('#menu', m => { const b = m.getBoundingClientRect(); return [b.left, b.right]; });
    ok(r[0] >= 0 && r[1] <= 390, 'menu off screen: ' + r.join());
    await ph.page.screenshot({path: path.join(__dirname, 'rev1-menu-phone-dark.png'), clip: {x: 0, y: 0, width: 390, height: 220}});
    await ph.page.keyboard.press('Escape');
    await clickSpot(ph.page, SPOTS.easement);
    await ph.page.click('#r-wx button');
    await ph.page.waitForFunction(() => /°F/.test(document.querySelector('#r-wx').innerText));
    ok(!(await ph.page.$eval('#insp', el => el.scrollWidth > el.clientWidth + 1)), 'spot card overflows sideways');
    await ph.page.screenshot({path: path.join(__dirname, 'rev1-spot-phone-dark.png')});
    // long names wrap, on a narrow phone too
    ph.net.fed = {features: [['WA', 'Black Ridge Canyons Wilderness Area'], ['NCA', 'Mcinnis Canyons National Conservation Area'], ['NM', 'Canyons Of The Ancients National Monument']].map(([Des_Tp, Unit_Nm]) => ({properties: {FeatClass: 'Designation', Mang_Name: 'BLM', Des_Tp, Unit_Nm}}))};
    for (const width of [390, 320]) {
      await ph.page.setViewportSize({width, height: 700});
      const t = await clickSpot(ph.page, SPOTS.conserve);
      ok(t === `Public land\nBureau of Land Management: Black Ridge Canyons Wilderness, Canyons of the Ancients National Monument, McInnis Canyons National Conservation Area\n${NAMED}`, JSON.stringify(t));
      const m = await ph.page.evaluate(() => { const c = document.querySelector('#insp'), s = document.querySelector('#r-land .s'), r = document.createRange(); r.selectNodeContents(s); return {over: c.scrollWidth - c.clientWidth, lines: new Set([...r.getClientRects()].map(b => Math.round(b.top))).size, right: Math.max(...[...r.getClientRects()].map(b => b.right)), edge: c.getBoundingClientRect().right}; });
      ok(m.over <= 1 && m.lines > 1 && m.right <= m.edge, `${width}: ${JSON.stringify(m)}`);
      // each link's lines are at least 24 px tall to a finger, and no two links' lines overlap
      const tap = await ph.page.evaluate(() => [...document.querySelectorAll('#r-land a')].map(a => [...a.getClientRects()].map(r => [r.left, r.top, r.right, r.bottom])));
      const rs = tap.flatMap((l, i) => l.map(r => [i, ...r]));
      ok(tap.length === 3 && rs.every(r => r[4] - r[2] >= 24) && rs.every(a => rs.every(b => a[0] === b[0] || a[3] <= b[1] + 0.5 || b[3] <= a[1] + 0.5 || a[4] <= b[2] + 0.5 || b[4] <= a[2] + 0.5)), `${width}: ${JSON.stringify(tap)}`);
      await ph.page.screenshot({path: path.join(__dirname, `rev1-land-phone-${width}.png`)});
    }
    ph.net.fed = null;
    ok(!ph.log.errors.length, ph.log.errors.join(' | '));
  });
  await ph.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
