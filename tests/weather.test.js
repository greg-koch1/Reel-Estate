// Offline test of the NWS weather row: mocked MapLibre, fixtures for api.weather.gov, everything else answers empty.
// Since Rev 1 the row starts as a Get Forecast button and asks the Weather Service nothing until it is clicked.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const PAGE = fs.readFileSync(path.join(process.env.SITE || path.join(__dirname, '..'), 'index.html'), 'utf8');
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set();
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty() {} setPaintProperty() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return []; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;

const H = 36e5, hour0 = Math.floor(Date.now() / H) * H;
const iso = ms => new Date(ms).toISOString().replace('.000Z', '+00:00');
function hourly({stale = false, thunderText = true} = {}) {
  const base = stale ? hour0 - 30 * H : hour0;
  return {properties: {updateTime: iso(Date.now() - 3 * H), generatedAt: iso(Date.now()), elevation: {unitCode: 'wmoUnit:m', value: 2620.9752},
    periods: Array.from({length: 20}, (_, i) => ({number: i + 1, startTime: iso(base + i * H), endTime: iso(base + (i + 1) * H), temperature: 40 - i, temperatureUnit: 'F',
      windSpeed: i === 0 ? '10 mph' : '5 to 12 mph', windDirection: 'SW', probabilityOfPrecipitation: {unitCode: 'wmoUnit:percent', value: i * 5},
      shortForecast: thunderText && i === 5 ? 'Chance Showers And Thunderstorms' : 'Partly Cloudy'}))}};
}
function grid({thunderGrid = false} = {}) {
  return {properties: {elevation: {unitCode: 'wmoUnit:m', value: 2620.9752},
    windGust: {uom: 'wmoUnit:km_h-1', values: [{validTime: `${iso(hour0 - H)}/PT2H`, value: 30}, {validTime: `${iso(hour0 + H)}/PT2H`, value: 45}, {validTime: `${iso(hour0 + 3 * H)}/P1DT2H`, value: 25}]},
    weather: {values: [{validTime: `${iso(hour0)}/PT7H`, value: [{weather: null}]}, {validTime: `${iso(hour0 + 7 * H)}/PT3H`, value: [{coverage: 'chance', weather: thunderGrid ? 'thunderstorms' : 'rain_showers'}]}]}}};
}
const POINTS = {properties: {forecastHourly: 'https://api.weather.gov/gridpoints/BOU/38,104/forecast/hourly', forecastGridData: 'https://api.weather.gov/gridpoints/BOU/38,104'}};
// press Get Forecast and wait for the answer
async function getForecast(page) {
  await page.waitForSelector('#r-wx button');
  await page.click('#r-wx button');
  await page.waitForFunction(() => { const t = document.querySelector('#r-wx').textContent; return t && !/Getting the forecast|Get Forecast/.test(t); }, null, {timeout: 15000});
}

async function run(browser, name, opts, check) {
  const ctx = await browser.newContext(opts.ctx || {});
  const page = await ctx.newPage();
  const nws = [], other = [], errors = [], counts = {};
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    if (u.startsWith('https://api.weather.gov/')) {
      nws.push(u);
      const kind = /\/points\//.test(u) ? 'points' : /forecast\/hourly/.test(u) ? 'hourly' : 'grid';
      counts[kind] = (counts[kind] || 0) + 1;
      const fail = opts.fail && opts.fail[kind];
      if (fail === 'always' || (fail === 'once' && counts[kind] === 1)) return route.fulfill({status: 500, contentType: 'application/problem+json', body: '{"title":"Unexpected Problem"}'});
      const body = kind === 'points' ? POINTS : kind === 'hourly' ? hourly(opts) : grid(opts);
      return route.fulfill({contentType: 'application/geo+json', body: JSON.stringify(body)});
    }
    other.push(u);
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  // since December 12, 2026 a first visit opens on the whole state with no spot, so click Big South; its weather row is a button until pressed
  await page.waitForFunction(() => window.__map && window.__map.h.click, null, {timeout: 15000});
  await page.evaluate(() => window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: -105.80445, lat: 40.62808}}));
  await page.waitForSelector('#r-wx button', {timeout: 15000});
  await page.waitForTimeout(300);
  const before = nws.length, button = await page.$eval('#r-wx', el => el.innerText.trim());
  await getForecast(page);
  const txt = await page.$eval('#r-wx', el => el.innerText);
  const res = {name, txt, nws, counts, before, button, errors: errors.filter(e => !/404|Failed to load resource/.test(e)), meteo: other.filter(u => /open-meteo/i.test(u)), page};
  try { await check(res); console.log(`PASS ${name}`); } catch (e) { console.log(`FAIL ${name}: ${e.message}\n---\n${txt}\n---`); process.exitCode = 1; }
  await ctx.close();
}
const ok = (c, m) => { if (!c) throw new Error(m); };

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  await run(browser, 'normal forecast', {}, async r => {
    ok(r.button === 'Get Forecast' && r.before === 0, `before the click: "${r.button}", ${r.before} NWS requests`);
    ok(/^40°F · partly cloudy/m.test(r.txt), 'current conditions');
    ok(/Wind SW 10 mph, gusts 19/.test(r.txt), 'wind and gust now');
    ok((await r.page.$$('#r-wx .wx > div')).length === 6, 'six 2-hour cells');
    ok(/28/.test(await r.page.$eval('#r-wx .wx .gusty', e => e.textContent)), 'gusts of 25+ mph highlighted');
    ok(/Every 2 hours: °F · wind\/gusts mph/.test(r.txt), 'legend mentions gusts');
    ok(/⚡ Thunderstorms possible/.test(r.txt), 'thunder flag from the hourly text');
    ok(/Forecast: National Weather Service, for its 2.5 km grid square, average 8,599 ft, updated 3 h ago · NWS forecast/.test(r.txt), 'source line');
    ok(/Sunrise .*sunset/.test(r.txt) && /moon, \d+% lit/.test(r.txt), 'sun and moon still shown');
    ok(r.counts.points === 1 && r.counts.hourly === 1 && r.counts.grid === 1, 'three NWS requests: ' + JSON.stringify(r.counts));
    ok(!r.meteo.length, 'no Open-Meteo requests');
    ok(!r.errors.length, 'page errors: ' + r.errors.join(' | '));
    // a second click in the same spot shows the button again, and pressing it reuses the cached forecast
    await r.page.evaluate(() => window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: -105.80447, lat: 40.62806}}));
    ok(await r.page.$eval('#r-wx', el => el.innerText.trim()) === 'Get Forecast', 'button back for the new click');
    await getForecast(r.page);
    ok(/40°F/.test(await r.page.$eval('#r-wx', el => el.innerText)), 'second click rendered');
    ok(r.nws.length === 3, 'second click reused the cache, requests: ' + r.nws.length);
  });
  await run(browser, 'grid data fails: no gusts, still a forecast', {fail: {grid: 'always'}}, async r => {
    ok(/40°F/.test(r.txt), 'forecast shown');
    ok(!/gusts/.test(r.txt), 'no gust text');
    ok(/Every 2 hours: °F · wind mph/.test(r.txt), 'legend without gusts');
    ok(/Wind SW 10 mph\n/.test(r.txt + '\n'), 'wind without gust');
    ok(/average 8,599 ft/.test(r.txt), 'elevation from the hourly answer');
    ok(r.counts.grid === 2, 'grid retried once');
  });
  await run(browser, 'hourly answers 500 once, retry succeeds', {fail: {hourly: 'once'}}, async r => {
    ok(/40°F/.test(r.txt), 'forecast shown after retry');
    ok(r.counts.hourly === 2, 'hourly fetched twice');
  });
  await run(browser, 'points endpoint down', {fail: {points: 'always'}}, async r => {
    ok(/The National Weather Service forecast did not load\./.test(r.txt), 'failure message');
    ok(/Sunrise/.test(r.txt) && /NWS forecast/.test(r.txt), 'sun times and NWS link still shown');
    ok(r.counts.points === 2, 'points retried once');
  });
  await run(browser, 'stale forecast with no hours ahead', {stale: true}, async r => {
    ok(/did not load/.test(r.txt), 'treated as no forecast');
  });
  await run(browser, 'thunder only in the grid weather', {thunderText: false, thunderGrid: true}, async r => {
    ok(/⚡ Thunderstorms possible/.test(r.txt), 'thunder from grid data');
    ok(/⚡/.test(await r.page.$eval('#r-wx .wx', e => e.textContent)), 'cell marked');
  });
  for (const [label, ctx] of [['phone, dark', {viewport: {width: 390, height: 844}, colorScheme: 'dark', isMobile: true, hasTouch: true}], ['laptop, light', {viewport: {width: 1280, height: 800}}]]) {
    await run(browser, `screenshot ${label}`, {ctx}, async r => {
      await r.page.$eval('#r-wx', el => el.scrollIntoView());
      await r.page.screenshot({path: path.join(__dirname, `wx-${label.replace(/\W+/g, '-')}.png`)});
      const over = await r.page.$eval('#r-wx', el => el.scrollWidth > el.clientWidth + 1);
      ok(!over, 'weather row overflows horizontally');
    });
  }
  await browser.close();
})();
