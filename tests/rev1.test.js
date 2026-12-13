// Offline test of the Rev 1 changes: the menu button, the parcel layer gone, and the cut-down spot card (elevation and coordinates,
// public or private land with the agency, a Get Forecast button, a Directions link), and the first visit opening on the whole state
// with no spot picked. Since December 12, 2026 the Land row is worded as what BLM's land status map shows, and a CPW property reads as
// public access with its name and a reminder to check the property's rules. Mocked MapLibre; stand-in answers for the BLM land map,
// CPW land, USGS elevation and the Weather Service; every other request is logged and answered 404.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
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

// test spots, by longitude: what the BLM land map and CPW's land map say there
const SPOTS = {
  forest: {lng: -105.80445, lat: 40.62808, sma: 'USFS'},
  priv: {lng: -105.1, lat: 40.5, sma: 'PVT'},
  nothing: {lng: -105.12, lat: 40.5, sma: null},
  undet: {lng: -105.11, lat: 40.5, sma: 'UND'},
  easement: {lng: -105.2, lat: 40.5, sma: 'PVT', cpw: 'Poudre River SWA (Fishing Easement)'},
  cpwNoName: {lng: -105.25, lat: 40.5, sma: null, cpw: ' '},
  trust: {lng: -105.3, lat: 40.5, sma: 'ST'},
  tribal: {lng: -107.9, lat: 37.1, sma: 'BIA'},
  blm: {lng: -106.5, lat: 39.6, sma: 'BLM'},
  down: {lng: -105.4, lat: 40.5, smaDown: true}
};
const ON_BLM = "on BLM's land status map";
const CPW_RULES = "Some CPW properties allow only walk-in access, only fishing or only certain seasons. Check the property's rules before you go.";
const byLng = x => Object.values(SPOTS).find(s => Math.abs(s.lng - x) < 1e-6);
const H = 36e5, hour0 = Math.floor(Date.now() / H) * H, iso = ms => new Date(ms).toISOString().replace('.000Z', '+00:00');
const HOURLY = {properties: {updateTime: iso(Date.now() - H), elevation: {unitCode: 'wmoUnit:m', value: 2600}, periods: Array.from({length: 14}, (_, i) => ({startTime: iso(hour0 + i * H), endTime: iso(hour0 + (i + 1) * H),
  temperature: 38 - i, temperatureUnit: 'F', windSpeed: '8 mph', windDirection: 'W', probabilityOfPrecipitation: {value: 10}, shortForecast: 'Sunny'}))}};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

async function open(browser, ctxOpts = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, ...ctxOpts});
  // a returning visitor, so the map opens where they left off
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {cond: true, access: true}, view: {c: [-105.6, 40.4], z: 11}})));
  const page = await ctx.newPage();
  const log = {other: [], nws: [], land: [], errors: []};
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
      return json({type: 'FeatureCollection', features: s && s.cpw ? [{type: 'Feature', geometry: null, properties: {PropName: s.cpw}}] : []});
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
  return {ctx, page, log};
}
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());
async function clickSpot(page, s) {
  await page.evaluate(l => { window.__map.qrf = []; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: l}); }, {lng: s.lng, lat: s.lat});
  await page.waitForFunction(() => !/Checking land status/.test(document.querySelector('#r-land').innerText) && document.querySelector('#i-elev').textContent !== '…');
  return text(page, '#r-land');
}
const dot = page => page.$eval('#r-land .dot', d => ['ok', 'warn', 'bad'].find(c => d.classList.contains(c)));

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser);

  await test('returning visitor: the map opens where they left off, with no spot picked', async () => {
    const o = await page.evaluate(() => ({c: window.__map.opts.center, z: window.__map.opts.zoom, b: window.__map.opts.bounds || null}));
    ok(JSON.stringify(o) === '{"c":[-105.6,40.4],"z":11,"b":null}', JSON.stringify(o));
    ok(await page.$eval('#insp', el => el.hidden), 'spot card open');
  });

  await test('panel: property lines and owners are gone, and the access section keeps its other layers', async () => {
    ok(!(await page.$('[data-l="parcels"]')) && !(await page.$('[data-key="parcels"]')) && !(await page.$('button[aria-controls="about-parcels"]')), 'parcel layer still in the panel');
    const access = await page.$$eval('#gb-access [data-l]', l => l.map(x => x.dataset.l));
    ok(access.join(',') === 'closures,land,cpw,mvum,usfs,nps,other,rec,spots', access.join(','));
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
    ok(land === `Public land\nU.S. Forest Service, ${ON_BLM}`, JSON.stringify(land));
    const q = log.land.find(x => /BLM_Natl_SMA/.test(x));
    ok(/outFields=ADMIN_AGENCY_CODE&/.test(q), 'asks only for the agency: ' + q);
  });
  await test('spot card: a click asks only the land maps and the elevation service, not the Weather Service or any other layer', async () => {
    const other = log.other.slice(mark).filter(u => !/elevation-tiles-prod|USGSTopo|USGSHydro|World_|Reference/.test(u));
    ok(!other.length, 'other requests: ' + other.join('\n'));
    ok(!log.nws.length, 'Weather Service asked before the button: ' + log.nws.join());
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
    // the name goes in as text, never as markup
    ok(!(await page.$('#r-land b, #r-land i, #r-land a')), 'markup in the land row');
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
      ok(!reqs.some(u => /epqs\.nationalmap|BLM_Natl_SMA|LandAccess2025|api\.weather\.gov/.test(u)), 'a spot was looked up: ' + reqs.filter(u => /epqs|SMA|LandAccess|weather/.test(u)).join());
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
  const ph = await open(browser, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: 'dark'});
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
    ok(!ph.log.errors.length, ph.log.errors.join(' | '));
  });
  await ph.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
