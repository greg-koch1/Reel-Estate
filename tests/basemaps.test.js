// Base maps, with the real, self-hosted MapLibre: only USGS's free maps (Topo, and NAIP imagery with USGS roads and place names on
// Satellite: road labels and landform names as one picture of the view, towns drawn by the map one label each, and a switch that turns the names off), no Esri tiles anywhere, and a visitor who last used the old Esri street map gets Topo. Serves the site folder at https://reel.test/ with the stand-in base map tiles from make-fixtures.py.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const MP = (name, pts) => ({type: 'Feature', properties: {gaz_name: name}, geometry: {type: 'MultiPoint', coordinates: pts}});
const PLACES = {
  1: [MP('Town of Vail', [[-106.36, 39.64], [-106.43, 39.62], [-106.40, 39.64]]), MP('City and County of Denver', [[-104.99, 39.74]]), MP('Durango High School District', [[-107.88, 37.28]])],
  2: [MP('Edwards Census Designated Place', [[-106.59, 39.64], [-106.60, 39.65]])],
  3: [MP('Vail', [[-106.37, 39.64]]), MP('Minturn', [[-106.43, 39.59]])]
};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const send = (route, f, extra) => {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
};

// Reel Estate's weekly copy of the place names, with peaks, ranges and gulches
const NAMESJSON = {v: 1, built: new Date().toISOString(), places: {k: ['n', 'x', 'y', 'r'], r: [['Vail', -106.4, 39.64, 1], ['Minturn', -106.43, 39.59, 3],
  ['Vail Mountain', -106.38, 39.6, 4], ['Gore Range', -106.3, 39.8, 5], ['Mill Creek', -106.37, 39.61, 6]]}};
// holdNames: names.json is answered only once the road labels have been asked for (or after 60 s, so a page that waits for it still ends)
async function open(browser, saved, names, holdNames = false) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver'});
  await ctx.addInitScript(s => localStorage.setItem('reel-estate-v1', JSON.stringify(s)), saved);
  const page = await ctx.newPage(), errors = [], reqs = [], times = {};
  let roadsAsked; const roads = new Promise(r => { roadsAsked = r; });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname);
    reqs.push(decodeURIComponent(u.href));
    const now = Date.now();
    if (/transportation\/MapServer\/export\?.*layers=show:2,3,16/.test(decodeURIComponent(u.href)) && !times.roads) { times.roads = now; roadsAsked(); }
    if (u.host === 'reel.test' && p === '/data/names.json') {
      times.namesAsked = times.namesAsked || now;
      if (holdNames) { let t; await Promise.race([roads, new Promise(r => { t = setTimeout(r, 60000); })]); clearTimeout(t); }
      times.roadsFirst = !!times.roads;
      times.namesSent = Date.now();
      if (names) return route.fulfill({contentType: 'application/json', body: JSON.stringify(names)});
    }
    if (u.host === 'reel.test' && p === '/') times.page = now;
    if (u.host === 'reel.test') return send(route, path.join(SITE, p === '/' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (/USGSTopo|USGSImageryOnly/.test(p)) return send(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached|\/export$/.test(p)) return send(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return send(route, path.join(FIX, 'dem.png'));
    // USGS's place list: Vail is stored as three points (USGS's own drawing labeled each one), and also as a populated place
    const pl = p.match(/geonames\/MapServer\/(\d)\/query$/);
    if (pl) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: PLACES[pl[1]] || []})});
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await page.waitForFunction(() => window.__map.loaded() && window.__map.areTilesLoaded(), null, {timeout: 90000});
  times.mapLoaded = await page.evaluate(() => Date.now());
  return {ctx, page, errors, reqs, times};
}
const settle = async page => { await page.waitForTimeout(400); await page.waitForFunction(() => !window.__map.isMoving() && window.__map.areTilesLoaded(), null, {timeout: 90000}); await idle(page); };
const visible = page => page.evaluate(() => Object.fromEntries(['b-topo', 'b-sat', 'b-roads', 'b-lbl', 'b-rlbl'].map(id => [id, window.__map.getLayoutProperty(id, 'visibility')])));
const since = (reqs, n, re) => reqs.slice(n).filter(r => re.test(r));
const NAMES = /geonames\/MapServer\/export\?/, PLACEQ = /geonames\/MapServer\/[123]\/query\?.*state_alpha='CO'.*f=geojson/, RLBL = /transportation\/MapServer\/export\?.*layers=show:2,3,16,17/;
const sizeOf = r => (r.match(/size=(\d+),(\d+)/) || []).slice(1).map(Number);
const bboxOf = r => (r.match(/bbox=([-\d.,]+)/) || [])[1];

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const A = await open(browser, {base: 'topo', open: {}, view: {c: [-105.4, 40.68], z: 9}});
  const {page, reqs} = A;

  await test('two base maps, Topo and Satellite; no Esri street map; the names switch only shows on Satellite', async () => {
    const b = await page.$$eval('[data-base]', bs => bs.map(x => x.textContent.trim() + ':' + x.getAttribute('aria-checked')));
    ok(JSON.stringify(b) === JSON.stringify(['Topo:true', 'Satellite:false']), JSON.stringify(b));
    ok(!(await page.evaluate(() => !!window.__map.getLayer('b-map') || !!window.__map.getSource('b-map'))), 'b-map still there');
    ok(await page.$eval('#namesw', e => e.hidden), 'names switch shown on Topo');
  });
  await test('Satellite is USGS NAIP imagery with USGS road lines in squares and road labels as one picture of the view', async () => {
    const before = reqs.length;
    await page.click('[data-base="sat"]');
    await settle(page); await page.waitForTimeout(600); await settle(page);
    const v = await visible(page);
    ok(v['b-sat'] === 'visible' && v['b-roads'] === 'visible' && v['b-lbl'] === 'visible' && v['b-rlbl'] === 'visible' && v['b-topo'] === 'none', JSON.stringify(v));
    ok(await page.$eval('#namesw', e => !e.hidden && e.querySelector('input').checked), 'names switch missing or off');
    const got = reqs.slice(before);
    ok(got.some(r => /basemap\.nationalmap\.gov\/arcgis\/rest\/services\/USGSImageryOnly\/MapServer\/tile\/\d+\/\d+\/\d+$/.test(r)), 'no imagery tiles');
    ok(got.some(r => /transportation\/MapServer\/export\?.*layers=show:8,9,29,30,31,32,33,35&/.test(r)), 'no road line squares');
    const names = since(reqs, before, NAMES), rl = since(reqs, before, RLBL);
    ok(!names.length && rl.length === 1, `expected no USGS names picture and one road label picture, got ${names.length} and ${rl.length}`);
    ok(/layers=show:2,3,16,17,19&/.test(rl[0]), 'road labels at zoom 9 should be Interstate and US shields and highway names: ' + rl[0]);
    ok(since(reqs, before, PLACEQ).length === 3, 'place list not asked for: ' + since(reqs, before, /geonames/).slice(0, 3).join(' | '));
    // the picture is the whole view plus a quarter on each side: 1280 x 860 becomes 1920 x 1290
    const [w, h] = sizeOf(rl[0]);
    ok(Math.abs(w - 1920) <= 2 && Math.abs(h - 1290) <= 2, `size ${w}x${h}`);
    ok(!got.some(r => /\{bbox-epsg-3857\}/.test(r)), 'a picture asked for with no area');
    await page.screenshot({path: path.join(__dirname, 'basemap-sat.png')});
  });
  await test('without TopoTrout\'s copy, towns and settlements come straight from USGS, one label each, on their middle stored point', async () => {
    const d = await page.evaluate(async () => (await window.__map.getSource('places').getData()).features.map(f => [f.properties.n, f.properties.r, f.geometry.coordinates.map(c => +c.toFixed(3))]));
    ok(JSON.stringify(d) === JSON.stringify([['Vail', 1, [-106.4, 39.64]], ['Denver', 1, [-104.99, 39.74]], ['Edwards', 2, [-106.59, 39.64]], ['Minturn', 3, [-106.43, 39.59]]]), JSON.stringify(d));
    const v = await page.evaluate(() => ['b-placedot', 'b-place1', 'b-place2', 'b-place3'].map(id => window.__map.getLayoutProperty(id, 'visibility')));
    ok(v.every(x => x === 'visible'), JSON.stringify(v));
    await page.evaluate(() => window.__map.jumpTo({center: [-106.39, 39.63], zoom: 10}));
    await settle(page); await page.waitForTimeout(400);
    const shown = await page.evaluate(() => window.__map.queryRenderedFeatures({layers: ['b-place1', 'b-place2', 'b-place3']}).map(f => f.properties.n));
    ok(shown.filter(n => n === 'Vail').length === 1 && shown.includes('Edwards') && !shown.includes('Minturn'), JSON.stringify(shown));
    await page.evaluate(() => window.__map.jumpTo({center: [-105.4, 40.68], zoom: 9}));
    await settle(page); await page.waitForTimeout(400);
  });
  await test('a short pan inside the margin keeps the same label picture', async () => {
    const before = reqs.length;
    await page.evaluate(() => window.__map.panBy([120, 80], {duration: 0}));
    await settle(page); await page.waitForTimeout(500);
    ok(!since(reqs, before, RLBL).length, 'asked again after a short pan');
  });
  await test('a long pan asks for a new picture, and only one', async () => {
    const before = reqs.length;
    await page.evaluate(() => window.__map.panBy([900, 0], {duration: 0}));
    await settle(page); await page.waitForTimeout(500);
    ok(since(reqs, before, RLBL).length === 1 && !since(reqs, before, PLACEQ).length, `${since(reqs, before, RLBL).length} label pictures`);
  });
  await test('without the copy, zoom 12 adds USGS\'s picture of peaks and other landforms; state shields wait for 11 and local road names for 13', async () => {
    let before = reqs.length;
    await page.evaluate(() => window.__map.jumpTo({center: [-105.4, 40.68], zoom: 12.5}));
    await settle(page); await page.waitForTimeout(500);
    ok(since(reqs, before, /geonames\/MapServer\/export\?.*layers=show:5&/).length === 1, 'no landform names at zoom 12.5');
    ok(since(reqs, before, /transportation\/MapServer\/export\?.*layers=show:2,3,16,17,18,19&/).length === 1, 'road labels at 12.5 should add state highway shields');
    before = reqs.length;
    await page.evaluate(() => window.__map.jumpTo({center: [-105.4, 40.68], zoom: 13.5}));
    await settle(page); await page.waitForTimeout(500);
    ok(since(reqs, before, /transportation\/MapServer\/export\?.*layers=show:2,3,16,17,18,19,20,21,22&/).length === 1, 'no local road names at 13.5');
    ok(!reqs.some(r => /transportation\/MapServer\/export\?.*layers=show:[\d,]*\b15\b/.test(r)), 'airport and heliport names asked for');
  });
  await test('names off hides the names and swaps the rivers for a nameless drawing from zoom 10', async () => {
    const before = reqs.length, nlBefore = reqs.filter(r => /nhd\/MapServer\/export/.test(r)).length;
    await page.click('#names');
    await settle(page); await page.waitForTimeout(500); await settle(page);
    const v = await visible(page);
    ok(v['b-lbl'] === 'none' && v['b-rlbl'] === 'none' && v['b-roads'] === 'visible' && v['b-sat'] === 'visible', JSON.stringify(v));
    ok((await page.evaluate(() => ['b-placedot', 'b-place1', 'b-place2', 'b-place3'].map(id => window.__map.getLayoutProperty(id, 'visibility')))).every(x => x === 'none'), 'town names still shown');
    const z = await page.evaluate(() => ['hydro', 'hydro-nl'].map(id => { const l = window.__map.getLayer(id); return [l.minzoom, l.maxzoom == null ? 24 : l.maxzoom, window.__map.getLayoutProperty(id, 'visibility')]; }));
    ok(JSON.stringify(z) === JSON.stringify([[0, 10, 'visible'], [10, 24, 'visible']]), JSON.stringify(z));
    ok(!nlBefore, `${nlBefore} nameless river pictures were asked for while names were on`);
    const nl = since(reqs, before, /hydro\.nationalmap\.gov\/arcgis\/rest\/services\/nhd\/MapServer\/export\?/);
    ok(nl.length && nl.every(r => /dynamicLayers=/.test(r) && /"showLabels":false/.test(r) && !/layers=show/.test(r)), 'no nameless rivers: ' + nl.slice(0, 1));
    ok(!since(reqs, before, NAMES).length, 'names asked for while off');
  });
  await test('names off is remembered, and Topo puts the regular rivers back', async () => {
    await page.waitForTimeout(500);
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('reel-estate-v1')));
    ok(s.names === false, JSON.stringify(s));
    await page.click('[data-base="topo"]');
    const v = await visible(page);
    ok(v['b-topo'] === 'visible' && v['b-sat'] === 'none' && v['b-roads'] === 'none' && v['b-lbl'] === 'none' && v['b-rlbl'] === 'none', JSON.stringify(v));
    const z = await page.evaluate(() => ['hydro', 'hydro-nl'].map(id => { const l = window.__map.getLayer(id); return [l.minzoom, l.maxzoom == null ? 24 : l.maxzoom, window.__map.getLayoutProperty(id, 'visibility')]; }));
    ok(JSON.stringify(z) === JSON.stringify([[0, 24, 'visible'], [10, 24, 'none']]), JSON.stringify(z));
    ok(await page.$eval('#namesw', e => e.hidden), 'switch shown on Topo');
    await page.click('[data-base="sat"]'); await settle(page);
    await page.click('#names'); await settle(page); await page.waitForTimeout(500);
    ok((await visible(page))['b-lbl'] === 'visible', 'names did not come back');
  });
  await test('credits name USGS and NAIP, not Esri', async () => {
    const t = await page.$eval('.maplibregl-ctrl-attrib', e => e.innerText + ' ' + e.innerHTML);
    ok(/USDA NAIP imagery/.test(t) && /USGS National Transportation Dataset/.test(t) && /USGS Geographic Names Information System/.test(t) && !/Esri|Maxar|HERE|Garmin/.test(t), t.slice(0, 300));
  });
  await test('nothing is ever asked of Esri', async () => ok(!reqs.some(r => /arcgisonline\.com|arcgis\.com\/.*World_/.test(r)), reqs.filter(r => /arcgisonline/.test(r)).slice(0, 3).join(' ')));
  await test('no page errors', async () => ok(!A.errors.length, A.errors.join(' | ')));
  await A.ctx.close();

  // the copy is held back until the road labels are asked for, as on a slow connection. The page gives up on a copy that is too
  // late, so what it draws from the copy is checked on a second page, where nothing is held
  const SAT = {base: 'sat', open: {}, view: {c: [-106.37, 39.63], z: 12.5}, names: true};
  const H = await open(browser, SAT, NAMESJSON, true);
  await test('a visitor on Satellite: the names start loading with the page, and the road labels don\'t wait for them', async () => {
    const T = H.times;
    for (const end = Date.now() + 65000; !T.namesSent && Date.now() < end;) await H.page.waitForTimeout(100);
    ok(T.namesAsked && T.namesAsked < T.mapLoaded, `names asked ${T.namesAsked - T.page} ms after the page, map loaded at ${T.mapLoaded - T.page} ms`);
    ok(T.namesSent && T.roadsFirst, `road labels asked ${T.roads - T.page} ms, names sent ${T.namesSent - T.page} ms`);
  });
  await H.ctx.close();

  const C = await open(browser, SAT, NAMESJSON);
  await C.page.waitForFunction(() => window.__map.getSource('places') && window.__map.querySourceFeatures('places').length > 0, null, {timeout: 30000}).catch(() => {});
  await test('with TopoTrout\'s weekly copy, every name is drawn by the map, peaks and gulches included, and USGS draws no names', async () => {
    await settle(C.page); await C.page.waitForTimeout(800); await settle(C.page);
    const d = await C.page.evaluate(async () => (await window.__map.getSource('places').getData()).features.map(f => f.properties.n + ':' + f.properties.r));
    ok(d.join() === 'Vail:1,Minturn:3,Vail Mountain:4,Gore Range:5,Mill Creek:6', d.join());
    ok(!C.reqs.some(r => /geonames\/MapServer\/(\d\/query|export)/.test(r)), 'USGS names asked for: ' + C.reqs.filter(r => /geonames/.test(r)).slice(0, 2).join(' | '));
    ok(C.reqs.some(r => /transportation\/MapServer\/export\?.*layers=show:2,3,16,17,18,19&/.test(r)), 'no road labels');
    const shown = await C.page.evaluate(() => window.__map.queryRenderedFeatures({layers: ['b-place1', 'b-place3', 'b-place4', 'b-place5', 'b-place6']}).map(f => f.properties.n));
    ok(['Vail', 'Vail Mountain', 'Mill Creek'].every(n => shown.includes(n)), JSON.stringify(shown));
    ok(!C.errors.length, C.errors.join(' | '));
    await C.page.screenshot({path: path.join(__dirname, 'basemap-names.png')});
  });
  await C.ctx.close();

  const D = await open(browser, SAT, null);
  await test('without the copy, opening on Satellite at zoom 12.5 still adds USGS\'s landform picture, once', async () => {
    await settle(D.page); await D.page.waitForTimeout(1200); await settle(D.page);
    ok(D.reqs.filter(r => /geonames\/MapServer\/export\?.*layers=show:5&/.test(r)).length === 1, D.reqs.filter(r => /geonames/.test(r)).map(r => r.slice(0, 120)).join(' | '));
    ok(D.reqs.filter(r => RLBL.test(r)).length === 1, 'road labels asked for more than once');
    ok(!D.errors.length, D.errors.join(' | '));
  });
  await D.ctx.close();

  const B = await open(browser, {base: 'map', open: {}, view: {c: [-105.4, 40.68], z: 9}});
  await test('a visitor who last used the Esri street map gets Topo', async () => {
    const b = await B.page.$$eval('[data-base]', bs => bs.filter(x => x.getAttribute('aria-checked') === 'true').map(x => x.dataset.base));
    ok(JSON.stringify(b) === '["topo"]', JSON.stringify(b));
    ok((await visible(B.page))['b-topo'] === 'visible', 'topo hidden');
    ok(!B.errors.length, B.errors.join(' | '));
  });
  await B.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
