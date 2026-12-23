// Rev 1 smoke test with the real, self-hosted MapLibre: the style loads without the parcel layers, the map draws, a click on the map
// opens the cut-down spot card, and the menu works, with no page errors. Serves the site folder at https://reel.test/ with the stand-in
// base map tiles from make-fixtures.py. SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const lands = require('./fixtures/lands.js'), fedland = require('./fixtures/fedland.js');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const send = (route, f, extra) => {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
};

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {access: true}, view: {c: [-105.80445, 40.62808], z: 12}})));
  const page = await ctx.newPage(), errors = [], reqs = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  const RD = fedland.reelData(fs.readFileSync(path.join(SITE, 'index.html'), 'utf8')), ARCHIVE = fedland.archive(RD, [[-105.80445, 40.62808]]);
  await unhurried(page);
  await page.route('**/*', async route => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname);
    reqs.push(u.host + p);
    if (/\/reel-estate-tiles\//.test(p)) return route.fulfill(fedland.serve(ARCHIVE, u.href, route.request().headers()));
    if (u.host === 'reel.test') return send(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (/USGSTopo|World_Street_Map/.test(p)) return send(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return send(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return send(route, path.join(FIX, 'dem.png'));
    if (/BLM_Natl_SMA_Cached_without_PriUnk\/MapServer\/1\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', geometry: null, properties: {ADMIN_AGENCY_CODE: 'USFS'}}]})});
    if (/Manager_Name_PADUS\/FeatureServer\/0\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify(lands.answer(u.href, route.request().postData()).body)});
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded(), null, {timeout: 90000});
  await idle(page);

  await test('real MapLibre: the style loads with no parcel source or layers, and the map draws from vendor/', async () => {
    const st = await page.evaluate(() => ({src: Object.keys(window.__map.getStyle().sources), lay: window.__map.getStyle().layers.map(l => l.id)}));
    ok(!st.src.some(k => /parcel/.test(k)) && !st.lay.some(k => /parcel/.test(k)), JSON.stringify(st.src));
    ok(st.lay.includes('hydro') && st.lay.includes('pin'), 'expected layers missing');
    ok(reqs.some(r => r === 'reel.test/vendor/maplibre-gl/5.24.1/maplibre-gl.js') && !reqs.some(r => /unpkg\.com/.test(r)), 'MapLibre not from vendor/');
  });
  await test('real MapLibre: a click on the map opens the cut-down spot card', async () => {
    const pt = await page.evaluate(() => { const p = window.__map.project([-105.80445, 40.62808]); return {x: p.x, y: p.y}; });
    await page.mouse.click(pt.x, pt.y);
    await page.waitForFunction(() => !document.querySelector('#insp').hidden && /Public land/.test(document.querySelector('#r-land').innerText), null, {timeout: 15000});
    ok((await page.$$eval('#i-rows dt', d => d.map(x => x.textContent))).join() === 'Land,Weather', 'rows');
    ok(await page.$eval('#r-wx', e => e.innerText.trim()) === 'Get Forecast', 'weather button');
    await page.waitForFunction(() => /U\.S\. Forest Service: Comanche Peak Wilderness, Roosevelt National Forest/.test(document.querySelector('#r-land').innerText), null, {timeout: 15000});
    await page.screenshot({path: path.join(__dirname, 'rev1-real-map.png')});
  });
  await test('real MapLibre: the menu opens and closes', async () => {
    await page.click('#menubtn');
    ok(await page.$eval('#menu', m => !m.hidden), 'menu closed');
    await page.keyboard.press('Escape');
    ok(await page.$eval('#menu', m => m.hidden) && await page.$eval('#insp', e => !e.hidden), 'Esc closed the menu and left the spot card open');
  });
  await test('real MapLibre: no page errors', async () => ok(!errors.length, errors.join(' | ')));
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
