// Offline test of coordinate search: mocked MapLibre that records easeTo, CPW search fixture, everything else empty.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const PAGE = fs.readFileSync(path.join(process.env.SITE || path.join(__dirname, '..'), 'index.html'), 'utf8');
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.eases = [];
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty() {} setPaintProperty() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; }
    easeTo(o) { this.eases.push(o); if (o.center) this.c = o.center; if (o.zoom != null) this.z = o.zoom; }
    fitBounds(b) { this.fitted = b; } setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return []; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
const CPW = {features: [{attributes: {OBJECTID_1: 7, Search_Nam: 'Poudre River', COUNTYNAME: 'Larimer'}, geometry: {paths: [[[-105.6, 40.6], [-105, 40.5]]]}}]};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;

async function open(browser, ctxOpts = {}) {
  const ctx = await browser.newContext(ctxOpts);
  // a returning visitor, so the example spot doesn't open on load
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.6, 40.4], z: 9}})));
  const page = await ctx.newPage();
  const log = {cpw: [], errors: []};
  page.on('pageerror', e => log.errors.push(String(e)));
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    if (/NonDisplay2025\/MapServer\/1[01]\/query/.test(u) && /Search_Nam/.test(decodeURIComponent(u))) { log.cpw.push(u); return route.fulfill({contentType: 'application/json', body: JSON.stringify(/\/10\/query/.test(u) ? CPW : {features: []})}); }
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.src.gold);
  return {ctx, page, log};
}
const results = page => page.$$eval('#results li', ls => ls.map(l => l.innerText.replace(/\s+/g, ' ').trim()));
async function test(name, fn) {
  try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser, {viewport: {width: 1280, height: 800}});
  const q = page.locator('#q');

  await test('placeholder names waters, public land and coordinates', async () => ok(await q.getAttribute('placeholder') === 'Water, public land or coordinates', 'placeholder'));

  await test('decimal degrees show one result and skip the CPW search', async () => {
    await q.fill('40.62808, -105.80445');
    await page.waitForTimeout(450);
    const r = await results(page);
    ok(r.length === 1 && r[0] === '40.62808° N, 105.80445° W Go to these coordinates', JSON.stringify(r));
    ok(!log.cpw.length, 'CPW search was called');
    await page.screenshot({path: path.join(__dirname, 'search-laptop.png'), clip: {x: 0, y: 0, width: 380, height: 260}});
  });

  await test('clicking the result flies there and opens the spot', async () => {
    await page.click('#results button');
    const e = await page.evaluate(() => window.__map.eases.at(-1));
    ok(e.center[0] === -105.80445 && e.center[1] === 40.62808 && e.zoom === 13.5, JSON.stringify(e));
    ok(await page.$eval('#results', el => el.hidden), 'dropdown closed');
    ok(!(await page.$eval('#insp', el => el.hidden)), 'inspector open');
    ok(await page.textContent('#i-ll') === '40.62808, -105.80445', 'inspector coordinates');
    ok(!(await page.$('#i-example')), 'the example-spot label is back in the page');
    const pin = await page.evaluate(() => window.__map.src.pin.data.features[0].geometry.coordinates);
    ok(pin[0] === -105.80445 && pin[1] === 40.62808, 'pin placed');
  });

  await test('Enter goes straight to coordinates before the dropdown appears', async () => {
    await q.fill('N40 37.685 W105 48.267');
    await q.press('Enter');
    const e = await page.evaluate(() => window.__map.eases.at(-1));
    ok(Math.abs(e.center[1] - 40.628083) < 1e-5 && Math.abs(e.center[0] + 105.80445) < 1e-5, JSON.stringify(e));
    await page.waitForTimeout(450);
    ok(await page.$eval('#results', el => el.hidden), 'debounced search did not reopen the dropdown');
  });

  await test('coordinates copied from the spot card go back to the same place', async () => {
    const copied = await page.textContent('#i-ll');
    await q.fill(copied); await q.press('Enter');
    ok(await page.textContent('#i-ll') === copied, 'round trip');
  });

  await test('missing minus sign gets a note and still goes west', async () => {
    await q.fill('40.6281, 105.8045');
    await page.waitForTimeout(450);
    const r = await results(page);
    ok(/105\.80450° W Go to these coordinates · took the longitude as west/.test(r[0]), JSON.stringify(r));
  });

  await test('outside Colorado says so, with nothing to go to', async () => {
    await q.fill('44.4280, -110.5885');
    await page.waitForTimeout(450);
    ok(/is outside Colorado\. TopoTrout maps Colorado only\./.test((await results(page))[0]) && !(await page.$('#results button')), 'note');
  });

  await test('half-typed coordinates get a hint, not a CPW search', async () => {
    await q.fill('40.62');
    await page.waitForTimeout(450);
    const r = await results(page);
    ok(r.length === 1 && /For a GPS spot, type latitude then longitude/.test(r[0]), JSON.stringify(r));
    ok(!log.cpw.length, 'CPW search was called');
    await q.press('Enter');
    ok(!(await page.$eval('#results', el => el.hidden)), 'Enter on a hint does nothing');
  });

  await test('names still search CPW waters', async () => {
    await q.fill('Poudre');
    await page.waitForFunction(() => /Cache la Poudre/.test(document.querySelector('#results').innerText));
    ok(log.cpw.length === 2, 'CPW stream and lake searches: ' + log.cpw.length);
    ok(/Cache la Poudre River Stream · Larimer County/.test((await results(page))[0]), 'CPW result');
  });

  await test('a word made of N, S, E and W letters is a name search', async () => {
    const before = log.cpw.length;
    await q.fill('news');
    await page.waitForTimeout(500);
    ok(log.cpw.length === before + 2, 'went to CPW search');
  });

  await test('no page errors', async () => ok(!log.errors.length, log.errors.join(' | ')));
  await ctx.close();

  const phone = await open(browser, {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, colorScheme: 'dark'});
  await test('phone: going to coordinates folds the layer panel so the spot card shows', async () => {
    await phone.page.click('#ptoggle');
    ok(await phone.page.$eval('#panel', el => el.classList.contains('open')), 'panel opened');
    await phone.page.fill('#q', '40°37\'41.1"N 105°48\'16.0"W');
    await phone.page.waitForTimeout(450);
    await phone.page.screenshot({path: path.join(__dirname, 'search-phone-dark.png'), clip: {x: 0, y: 0, width: 390, height: 300}});
    await phone.page.click('#results button');
    ok(!(await phone.page.$eval('#panel', el => el.classList.contains('open'))), 'panel folded');
    ok(!(await phone.page.$eval('#insp', el => el.hidden)), 'spot card open');
    ok(await phone.page.textContent('#i-ll') === '40.62808, -105.80444', 'DMS coordinates');
    ok(!phone.log.errors.length, phone.log.errors.join(' | '));
  });
  await phone.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
