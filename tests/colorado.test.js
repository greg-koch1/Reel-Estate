// Colorado only, with the real, self-hosted MapLibre: the map can't pan or zoom out past a little beyond the state, everything outside
// Colorado is faded, a click or a GPS spot outside the state says so instead of looking anything up, and the locate button says so
// for a phone outside the state. Serves the site folder at https://reel.test/ with the stand-in base map tiles from make-fixtures.py.
// SITE defaults to the repository root (this folder's parent).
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
// the state's corners and the area the map may show
const CO = {w: -109.06, e: -102.04, s: 36.99, n: 41.01}, VIEW = {w: -112.3, e: -100.6, s: 36.3, n: 41.7};

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  // a phone in Oklahoma City, for the locate button
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver', geolocation: {latitude: 35.4676, longitude: -97.5164}, permissions: ['geolocation']});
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
  const bounds = () => page.evaluate(() => { const b = window.__map.getBounds(); return {w: b.getWest(), e: b.getEast(), s: b.getSouth(), n: b.getNorth(), z: window.__map.getZoom()}; });
  const within = (b, tol = 0.01) => b.w >= VIEW.w - tol && b.e <= VIEW.e + tol && b.s >= VIEW.s - tol && b.n <= VIEW.n + tol;
  const settle = () => page.waitForFunction(() => !window.__map.isMoving(), null, {timeout: 15000});
  // click a place on the map: center the map there and click the middle of the canvas
  async function clickAt(lng, lat, zoom = 9) {
    await page.evaluate(([lng, lat, zoom]) => window.__map.jumpTo({center: [lng, lat], zoom}), [lng, lat, zoom]);
    // the page gives its map tiles and services a few seconds each, so a click waits until the browser has caught up with the drawing
    await idle(page);
    const pt = await page.evaluate(([lng, lat]) => { const p = window.__map.project([lng, lat]), r = window.__map.getCanvas().getBoundingClientRect(); return {x: r.left + p.x, y: r.top + p.y}; }, [lng, lat]);
    await page.mouse.click(pt.x, pt.y);
    await page.waitForFunction(() => !document.querySelector('#insp').hidden, null, {timeout: 10000});
  }

  await test('the map is held to Colorado and a little past it, and the rest of the world is faded', async () => {
    const st = await page.evaluate(() => { const m = window.__map, L = m.getStyle().layers.map(l => l.id), mb = m.getMaxBounds();
      return {L, mb: mb && [mb.getWest(), mb.getSouth(), mb.getEast(), mb.getNorth()], op: m.getPaintProperty('co-mask', 'fill-opacity')}; });
    ok(JSON.stringify(st.mb) === JSON.stringify([VIEW.w, VIEW.s, VIEW.e, VIEW.n]), `max bounds ${JSON.stringify(st.mb)}`);
    const i = st.L.indexOf('co-mask');
    ok(i > 0 && st.L[i + 1] === 'co-line' && st.L[i + 2] === 'pin', `mask order ${st.L.slice(-4)}`);
    ok(st.op > 0.5, `mask opacity ${st.op}`);
  });
  await test('zoomed all the way out, the whole state is in view and nothing far past it', async () => {
    await page.evaluate(() => window.__map.jumpTo({center: [-105.5, 39], zoom: 1}));
    await settle();
    const b = await bounds();
    ok(within(b), `view ${JSON.stringify(b)}`);
    ok(b.w <= CO.w && b.e >= CO.e && b.s <= CO.s && b.n >= CO.n, `state not all in view ${JSON.stringify(b)}`);
    // with the side panel open, the whole state can still sit beside it
    const fit = await page.evaluate(() => {
      const m = window.__map, r = m.getCanvas().getBoundingClientRect(), panel = document.querySelector('#panel') || document.querySelector('aside');
      const right = panel ? panel.getBoundingClientRect().right - r.left : 0;
      m.fitBounds([[-109.06, 36.99], [-102.04, 41.01]], {padding: {left: right + 10, right: 10, top: 10, bottom: 10}, duration: 0});
      return {right, west: m.project([-109.06, 39]).x, east: m.project([-102.04, 39]).x, width: r.width};
    });
    ok(fit.right > 100 && fit.west > fit.right && fit.east <= fit.width, `state beside the panel ${JSON.stringify(fit)}`);
    await idle(page);
    await page.screenshot({path: path.join(__dirname, 'colorado-statewide.png')});
  });
  await test("the map can't be dragged or sent far away", async () => {
    await page.evaluate(() => window.__map.jumpTo({center: [-95, 35], zoom: 8}));
    await settle();
    let b = await bounds();
    ok(within(b), `jumped to Oklahoma: ${JSON.stringify(b)}`);
    await page.evaluate(() => window.__map.jumpTo({center: [-105.5, 39.5], zoom: 7}));
    await settle();
    // from beside the panel to the far corner, further than the map can go. The mouse stays inside the window: a button let go outside it
    // never reaches the page, and the drag would go on
    await page.mouse.move(400, 700); await page.mouse.down();
    await page.mouse.move(1240, 200, {steps: 12}); await page.mouse.up();
    // the drag's coast can take a moment on a software renderer
    await page.waitForFunction(() => { const c = window.__map.getCenter(); return (Math.abs(c.lng + 105.5) > 0.01 || Math.abs(c.lat - 39.5) > 0.01) && !window.__map.isMoving(); }, null, {timeout: 90000});
    b = await bounds();
    ok(within(b), `dragged: ${JSON.stringify(b)}`);
  });
  await test('a link to a place far outside Colorado opens on the edge of the state', async () => {
    await page.evaluate(() => { location.hash = '#10/35.4676/-97.5164'; });
    await page.waitForTimeout(400); await settle();
    const b = await bounds();
    ok(within(b), `hash view ${JSON.stringify(b)}`);
  });
  await test('a click inside Colorado still opens the spot card', async () => {
    const before = reqs.length;
    await clickAt(-105.80445, 40.62808, 12);
    await page.waitForFunction(() => /Public land/.test(document.querySelector('#r-land').innerText), null, {timeout: 15000});
    await page.waitForFunction(() => /U\.S\. Forest Service: Comanche Peak Wilderness, Roosevelt National Forest/.test(document.querySelector('#r-land').innerText), null, {timeout: 15000});
    ok(!reqs.slice(before).some(r => /Manager_Name_PADUS/.test(r)) && reqs.some(r => /fedland-.*pmtiles$/.test(r)), 'the name came from PAD-US, not the map tiles');
    ok(await page.$eval('#r-wx', e => e.innerText.trim()) === 'Get Forecast', 'weather button');
    ok(!/Outside Colorado/.test(await page.$eval('#insp', e => e.innerText)), 'said outside');
  });
  await test('a click outside Colorado says so and looks nothing up but elevation', async () => {
    for (const [lng, lat, where] of [[-109.4, 39.1, 'Utah'], [-108.5, 36.8, 'New Mexico'], [-101.8, 38.5, 'Kansas']]) {
      const before = reqs.length;
      await clickAt(lng, lat);
      await page.waitForFunction(() => /Outside Colorado/.test(document.querySelector('#i-feat').innerText), null, {timeout: 5000});
      const t = await page.$eval('#insp', e => e.innerText.replace(/\s+/g, ' '));
      ok(/Outside Colorado TopoTrout maps Colorado only\. It has no land status or forecast here\./.test(t), `${where}: ${t}`);
      ok(await page.$eval('#r-land', e => e.innerText.trim()) === 'Outside Colorado' && await page.$eval('#r-wx', e => e.innerText.trim()) === 'Outside Colorado', `${where} rows: ${t}`);
      await page.waitForTimeout(300);
      const asked = reqs.slice(before).filter(r => /SMA|LandAccess|PADUS|weather\.gov/.test(r));
      ok(!asked.length, `${where} looked up ${asked}`);
    }
  });
  await test('just inside the border at the Four Corners and the Kansas line is Colorado', async () => {
    for (const [lng, lat] of [[-109.0, 37.02], [-102.1, 38.5], [-104.0, 40.98]]) {
      await clickAt(lng, lat, 11);
      await page.waitForFunction(() => /Public land|Private land|did not answer/.test(document.querySelector('#r-land').innerText), null, {timeout: 15000});
      ok(!/Outside Colorado/.test(await page.$eval('#insp', e => e.innerText)), `${lng}, ${lat} read as outside`);
    }
  });
  await test('a gauge just past the border (faded) opens the outside card, not the gauge', async () => {
    await page.evaluate(() => {
      const m = window.__map;
      m.getSource('gauges').setData({type: 'FeatureCollection', features: [{type: 'Feature', geometry: {type: 'Point', coordinates: [-101.9, 38.2]}, properties: {i: 0, r: 7, c: '#1d6fa5'}}]});
      m.setLayoutProperty('gauges', 'visibility', 'visible');
    });
    await clickAt(-101.9, 38.2);
    await page.waitForFunction(() => /Outside Colorado/.test(document.querySelector('#i-feat').innerText), null, {timeout: 5000});
  });
  await test('GPS coordinates outside Colorado say so in the search box, and Enter doesn\'t move the map', async () => {
    await page.evaluate(() => window.__map.jumpTo({center: [-105.5, 39.5], zoom: 9}));
    await settle();
    const c0 = await page.evaluate(() => window.__map.getCenter().toArray());
    await page.fill('#q', '35.4676, -97.5164');
    await page.waitForFunction(() => /outside Colorado/.test(document.querySelector('#results').innerText), null, {timeout: 5000});
    const t = await page.$eval('#results', e => e.innerText.replace(/\s+/g, ' '));
    ok(/is outside Colorado\. TopoTrout maps Colorado only\./.test(t) && !(await page.$('#results button')), t);
    await page.press('#q', 'Enter');
    await page.waitForTimeout(500);
    const c1 = await page.evaluate(() => window.__map.getCenter().toArray());
    ok(Math.abs(c1[0] - c0[0]) < 1e-6 && Math.abs(c1[1] - c0[1]) < 1e-6, `moved to ${c1}`);
    ok(/outside Colorado/.test(await page.$eval('#results', e => e.innerText)), 'message gone after Enter');
  });
  await test('GPS coordinates inside Colorado still go there', async () => {
    await page.fill('#q', '40.6281, -105.8045');
    await page.waitForFunction(() => /Go to these coordinates/.test(document.querySelector('#results').innerText), null, {timeout: 5000});
    ok(!/outside/.test(await page.$eval('#results', e => e.innerText)), 'said outside');
    await page.press('#q', 'Enter');
    await settle();
    const c = await page.evaluate(() => window.__map.getCenter().toArray());
    ok(Math.abs(c[0] + 105.8045) < 0.01 && Math.abs(c[1] - 40.6281) < 0.01, `center ${c}`);
  });
  await test('the locate button, outside Colorado, says so once and leaves the map in the state', async () => {
    // the notice goes away after 6 s, which a busy computer can take to get from one line here to the next, so each one is noted as it shows
    await page.evaluate(() => { window.__notices = []; new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__notices.push(n.innerText); }).observe(document.body, {childList: true}); });
    await page.click('.maplibregl-ctrl-geolocate');
    await page.waitForFunction(() => window.__notices.length, null, {timeout: 30000});
    await page.waitForTimeout(600);
    await page.screenshot({path: path.join(__dirname, 'colorado-only.png')});
    ok(within(await bounds()), 'map left Colorado');
    const said = await page.evaluate(() => window.__notices);
    ok(said.length === 1, `${said.length} notices: ${JSON.stringify(said)}`);
    ok(/You're outside Colorado\. TopoTrout maps Colorado only\./.test(said[0]), 'toast text ' + said[0]);
  });
  await test('no page errors', async () => ok(!errors.length, errors.join(' | ')));
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
