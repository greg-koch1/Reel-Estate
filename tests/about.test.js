// Offline browser test of the About the data page and gauge freshness. Against the stand-in services (fixtures/services.js) and data
// files the build makes from them: the menu opens About the data (focus, Esc, the close button and the backdrop close it); the page
// lists every layer, the base maps, credits and caveats, and says how fresh the gauge readings are, from a saved copy or straight from
// the agencies, and when the hourly update is late; a reading 6 hours old shows gray, with its last flow on the card; and the gauge
// layer says when its readings were collected. Terms of use and Privacy have their own dialog since December 12, 2026 (legal.test.js).
// Mocked MapLibre; runs in Colorado time, like the build.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {make, service} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const NEW = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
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
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
// the build, run against the stand-in services, into a fresh folder; at = when it ran
async function buildData(at, tag) {
  const {run} = await import(path.join(SITE, 'build', 'build.mjs'));
  const respond = make(at), out = fs.mkdtempSync(path.join(os.tmpdir(), `reel-data-${tag}-`));
  const fetchFn = async (url, init) => {
    const a = respond(url, init && init.body), r = a || {status: 404, body: {}}, buf = r.bin ? Buffer.from(r.bin) : Buffer.from(JSON.stringify(r.body));
    return {ok: r.status === 200, status: r.status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
  await run({out, site: 'https://site.invalid/', now: at, html: NEW, fetchFn, log: () => {}});
  return out;
}

async function open(browser, {html, data, tweak} = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver'});
  // a returning visitor near Big South, zoomed out far enough that the per-tile layers stay quiet
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {cond: true}, view: {c: [-105.8, 40.62], z: 8}})));
  const page = await ctx.newPage(), respond = make(Date.now());
  const log = {svc: {}, data: [], urls: [], errors: []};
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: html});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    let m;
    if ((m = /^https:\/\/reel\.test\/data\/(\w+)\.json$/.exec(u))) {
      log.data.push(m[1]);
      const f = data && path.join(data, `${m[1]}.json`);
      if (!f || !fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
      let body = fs.readFileSync(f, 'utf8');
      if (tweak) body = tweak(m[1], body);
      return route.fulfill({contentType: 'application/json', body});
    }
    // the snow map's tiles, if the build made any
    if ((m = /^https:\/\/reel\.test\/data\/(snow\/[\w/]+\.png)$/.exec(u))) {
      const f = data && path.join(data, m[1]);
      return f && fs.existsSync(f) ? route.fulfill({contentType: 'image/png', body: fs.readFileSync(f)}) : route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
    }
    const s = service(u);
    if (s) { log.svc[s] = (log.svc[s] || 0) + 1; log.urls.push(u); }
    const a = respond(u, route.request().postData());
    if (a) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  await page.waitForFunction(() => window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 3, null, {timeout: 20000});
  return {ctx, page, log};
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const H = 36e5;
const about = page => page.$eval('#about', d => d.open ? d.innerText.replace(/\s+/g, ' ') : null);
async function openAbout(page) {
  await page.click('#menubtn');
  await page.click('#menu [data-act="about"]');
  await page.waitForFunction(() => document.querySelector('#about').open);
}
// a saved gauge file with its first current gauge's reading moved back to hours before now
function ageFirst(body, hours) {
  const j = JSON.parse(body), t = j.gauges.k.indexOf('t'), o = j.gauges.k.indexOf('ok');
  const row = j.gauges.r.find(r => r[o]);
  row[t] = Date.now() - hours * H;
  return {body: JSON.stringify(j)};
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const fresh = await buildData(Date.now() - 30 * 6e4, 'fresh'), late = await buildData(Date.now() - 5 * H, 'late');

  // a saved copy from 30 minutes ago, with one reading made 7 hours old
  const A = await open(browser, {html: NEW, data: fresh, tweak: (k, b) => k === 'gauges' ? ageFirst(b, 7).body : b});
  await test('the menu holds About the data, Terms and privacy and Feedback, and picking About opens the page with focus on Close', async () => {
    await A.page.click('#menubtn');
    const items = await A.page.$$eval('#menu [role="menuitem"]', b => b.map(x => x.textContent));
    ok(JSON.stringify(items) === '["About the data","Terms and privacy","Feedback"]', JSON.stringify(items));
    await A.page.click('#menu [data-act="about"]');
    await A.page.waitForFunction(() => document.querySelector('#about').open);
    ok(await A.page.$eval('#menu', m => m.hidden), 'menu still open');
    ok(await A.page.evaluate(() => document.activeElement.id) === 'about-x', 'focus not on Close');
    await A.page.screenshot({path: path.join(__dirname, 'about-laptop.png')});
  });
  await test('About says how fresh the gauge readings are, from the saved copy', async () => {
    const t = await about(A.page);
    ok(/How fresh it is Flow gauges: readings collected 30 min ago\. \d+ of \d+ gauges reported in the last 6 hours; the rest show gray\./.test(t), t.slice(0, 400));
    ok(/Hourly update: TopoTrout last saved the gauges and fishing closures 30 min ago\./.test(t) && !/later than usual/.test(t), t.slice(0, 500));
    ok(/Daily update: the daily layers \(fishing spots, Gold Medal waters, snowpack, burn scars and others\) were last saved 30 min ago\./.test(t), 'daily line');
  });
  await test('About lists every layer in the panel, with its source and how often it updates', async () => {
    const n = await A.page.$$eval('#panel .ib[aria-controls^="about-"]', b => b.length);
    const lays = await A.page.$$eval('#about .lay', l => l.map(x => x.innerText));
    // every layer with an (i) button, plus the rivers checkbox above the sections, which has none and comes first
    ok(n === 20 && lays.length === n + 1 && /^Rivers, creeks and lakes/.test(lays[0]), `${lays.length} layers listed, ${n} (i) buttons; first ${lays[0]}`);
    ok(lays.every(x => /Source: /.test(x)), 'a layer without a source: ' + lays.find(x => !/Source: /.test(x)));
    const groups = await A.page.$$eval('#about h4', h => h.map(x => x.textContent));
    const panel = await A.page.$$eval('#panel .gname', g => g.map(x => x.textContent));
    ok(JSON.stringify(groups) === JSON.stringify(panel), `${groups} | ${panel}`);
  });
  await test('About credits the base maps, terrain sources, NASA GIBS, CPW and BLM, with the caveats, and never Esri', async () => {
    const t = await about(A.page);
    for (const re of [/Topo: USGS The National Map/, /Satellite: USDA NAIP aerial imagery \(1 m, taken 2017–2021\)/, /3DEP, SRTM and GMTED2010 courtesy of the U\.S\. Geological Survey, and ETOPO1 courtesy of NOAA/,
      /We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services \(GIBS\)/, /Colorado Parks and Wildlife\. CPW says its maps are a product and property of CPW/,
      /Public land: federal land and the land status on the spot card from Bureau of Land Management Surface Management Agency data; state parks, wildlife areas, fishing accesses and leased trust land from Colorado Parks and Wildlife\./, /The Place, road and lake names checkbox under Satellite turns the names off/, /readings are provisional/, /Public land on the map comes from the Bureau of Land Management's and Colorado Parks and Wildlife's maps, not a survey/, /city and county, tribal, military and most state land is left blank/, /printed regulations and closure notices are what count/,
      /not affiliated with or endorsed by/]) ok(re.test(t), re);
    ok(!/Esri/.test(t), 'mentions Esri');
    // the page draws the tiles site's copy of BLM's map, and BLM asks for changes to be described
    ok(/TopoTrout’s copy simplifies BLM’s boundaries to about 2 m\. Neither is a legal document or a land survey\./.test(t), 'how the copy differs from BLM\'s map');
    // one layer, named without its "5 of 7", with both sources
    const land = await A.page.$$eval('#about .lay', l => l.map(x => x.innerText).filter(x => /^(Public land|CPW wildlife areas)/.test(x)));
    ok(land.length === 1 && /^Public land\n/.test(land[0]) && /BLM national SMA dataset · CPW Fishing Atlas \(Colorado\)/.test(land[0]), JSON.stringify(land));
    const links = await A.page.$$eval('#about a', a => a.filter(x => x.target !== '_blank' || !/noopener/.test(x.rel)).length);
    ok(!links, `${links} links without target _blank and rel noopener`);
  });
  await test('About says what search finds, where its public land comes from, how often it is refreshed and what a name does not mean; the PAD-US version comes from the file', async () => {
    const t = await about(A.page), s = await A.page.evaluate(() => { let e = [...document.querySelectorAll('#about h3')].find(h => h.textContent === 'Search'), out = ''; while ((e = e.nextElementSibling) && e.tagName !== 'H3') out += e.innerText + ' '; return out.replace(/\s+/g, ' '); });
    for (const re of [/finds rivers, creeks and lakes on CPW’s list of waters; public land by name/, /national parks, monuments, preserves, historic sites, recreation areas, forests, grasslands, conservation areas and wildlife refuges; wilderness and wilderness study areas; wild and scenic rivers/,
      /towns, peaks, ridges and other places; trailheads, campgrounds and day-use sites; CPW’s fishing spots and Gold Medal waters; flow gauges, by name or station number; and GPS coordinates\./,
      /a name one letter off after those/, /CPW’s list of waters is TopoTrout’s weekly copy of the one Colorado Parks and Wildlife publishes, so typing doesn’t wait on CPW\./, /Place names come from the USGS Geographic Names Information System/,
      /Water results show the public land they’re in\./, /Federal names and boundaries come from the U\.S\. Geological Survey’s PAD-US 4\.1, and CPW’s come from CPW\./, /TopoTrout refreshes its copies of the waters, place names and public land weekly, and the rest as often as their layers\./,
      /doesn’t mean all the land inside it is public or open, so check land status and the managing agency’s rules/]) ok(re.test(s), `${re} not in: ${s}`);
    const cite = 'U.S. Geological Survey (USGS) Gap Analysis Project (GAP), 2025, Protected Areas Database of the United States (PAD-US) 4.1: U.S. Geological Survey data release, https://doi.org/10.5066/P96WBCHS';
    ok(t.includes(`Federal land names in search and on the spot card: ${cite}`), t.slice(t.indexOf('Federal land names'), t.indexOf('Federal land names') + 300));
    // a later release, once the weekly copy has it
    const C = await open(browser, {html: NEW, data: fresh, tweak: (k, b) => k === 'lands' ? JSON.stringify({...JSON.parse(b), padus: 'PADUS5_0ManagerName', year: 2028}) : b});
    await openAbout(C.page);
    await C.page.waitForFunction(() => /PAD-US\) 5\.0: /.test(document.querySelector('#about').innerText), null, {timeout: 5000});
    const u = await about(C.page);
    ok(u.includes(cite.replace('2025', '2028').replace('4.1', '5.0')) && !/PAD-US\) 4\.1/.test(u), 'the version is not the file\'s');
    await C.ctx.close();
  });
  await test('How fresh it is lists the weekly copies once search has loaded them: place names, public land names and CPW\'s list of waters', async () => {
    const B = await open(browser, {html: NEW, data: fresh});
    await openAbout(B.page);
    ok(!/Weekly update/.test(await about(B.page)), 'a weekly line before any weekly copy was loaded');
    await B.page.keyboard.press('Escape');
    await B.page.focus('#q');
    await B.page.waitForFunction(() => window.performance.getEntriesByType('resource').filter(e => /\/data\/(names|lands|waters)\.json$/.test(e.name)).length === 3, null, {timeout: 8000});
    await B.page.waitForTimeout(200);
    await openAbout(B.page);
    const t = await about(B.page);
    ok(/Weekly update: TopoTrout last saved its copies of the place names, public land names and CPW’s list of waters 30 min ago\./.test(t), t.slice(t.indexOf('How fresh'), t.indexOf('How fresh') + 600));
    await B.ctx.close();
  });
  await test('Esc, the Close button and a click on the backdrop each close it, and focus goes back to the menu button', async () => {
    await A.page.keyboard.press('Escape');
    ok(!(await A.page.$eval('#about', d => d.open)) && await A.page.evaluate(() => document.activeElement.id) === 'menubtn', 'Esc');
    await openAbout(A.page);
    await A.page.click('#about-x');
    ok(!(await A.page.$eval('#about', d => d.open)), 'Close');
    await openAbout(A.page);
    await A.page.mouse.click(8, 8);
    ok(!(await A.page.$eval('#about', d => d.open)), 'backdrop');
  });
  await test('the panel footer is one safety line with About the data and Terms links; About opens the page and gets focus back', async () => {
    const t = await A.page.$eval('#panel .src', e => e.innerText.trim());
    ok(t === 'Check land status, road closures and regulations on the ground. About the data · Terms', JSON.stringify(t));
    await A.page.$eval('#about-link', b => b.scrollIntoView());
    await A.page.click('#about-link');
    await A.page.waitForFunction(() => document.querySelector('#about').open);
    ok(await A.page.evaluate(() => document.activeElement.id) === 'about-x', 'focus not on Close');
    await A.page.keyboard.press('Escape');
    ok(!(await A.page.$eval('#about', d => d.open)) && await A.page.evaluate(() => document.activeElement.id) === 'about-link', 'focus not back on the link');
  });
  await test('the gauge layer says when its readings were collected', async () => {
    await A.page.evaluate(() => { const cb = document.querySelector('[data-l="gauges"]'); cb.checked = true; cb.dispatchEvent(new Event('change')); });
    ok(await A.page.$eval('[data-note="gauges"]', e => e.textContent) === 'updated 30 min ago', await A.page.$eval('[data-note="gauges"]', e => e.textContent));
    ok(/Gray: no reading in the last 6 hours, or USGS or DWR flags the latest one\./.test(await A.page.$eval('[data-key="gauges"]', e => e.innerText)), 'legend');
  });
  await test('a reading 7 hours old shows gray, and its card gives the last flow and its age', async () => {
    // the drawn features keep the file's order, and each carries its index
    const info = await A.page.evaluate(() => window.__map.src.gauges.data.features.map(x => ({lbl: x.properties.lbl, c: x.properties.c, i: x.properties.i, ll: x.geometry.coordinates})));
    const j = JSON.parse(ageFirst(fs.readFileSync(path.join(fresh, 'gauges.json'), 'utf8'), 7).body), o = j.gauges.k.indexOf('ok');
    const idx = j.gauges.r.findIndex(r => r[o]);
    const g = info.find(x => x.i === idx) || info[idx];
    ok(g && g.lbl === '' && g.c === '#a8b1b5', `drawn as ${JSON.stringify(g)}`);
    await A.page.evaluate(([i, ll]) => { window.__map.qrf = [{layer: {id: 'gauges'}, properties: {i}, geometry: {type: 'Point', coordinates: ll}}]; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: ll[0], lat: ll[1]}}); }, [g.i, g.ll]);
    await A.page.waitForFunction(() => /No recent reading/.test(document.querySelector('#i-feat').innerText), null, {timeout: 10000});
    const t = await A.page.$eval('#i-feat', e => e.innerText.replace(/\s+/g, ' '));
    ok(/No recent reading The latest reading was [\d,.]+ cfs, 7 h ago\. TopoTrout shows a reading as the current flow for 6 hours\./.test(t), t);
    const tAbout = (await openAbout(A.page), await about(A.page));
    const m = /(\d+) of (\d+) gauges reported in the last 6 hours/.exec(tAbout);
    const fileOk = j.gauges.r.filter(r => r[o]).length;
    ok(m && +m[1] === fileOk - 1, `About counts ${m && m[0]}, the file has ${fileOk} current`);
    await A.page.keyboard.press('Escape');
  });
  await test('no page errors (saved copy)', async () => ok(!A.log.errors.length, A.log.errors.join(' | ')));
  await A.ctx.close();

  // a saved copy 5 hours old: the page asks the agencies itself, and About says the hourly update is late
  const B = await open(browser, {html: NEW, data: late});
  await test('a late hourly update: About says so, and that the readings came straight from the agencies', async () => {
    await openAbout(B.page);
    const t = await about(B.page);
    ok(/Flow gauges: readings collected just now, straight from USGS and DWR\./.test(t), t.slice(0, 300));
    ok(/Hourly update: TopoTrout last saved the gauges and fishing closures 5 h ago\. That is later than usual, so this page asked the agencies directly instead\./.test(t), t.slice(0, 500));
    ok(await B.page.$eval('#about .fresh .warn', e => !!e), 'not marked as a warning');
    await B.page.screenshot({path: path.join(__dirname, 'about-late.png')});
  });
  await test('no page errors (late copy)', async () => ok(!B.log.errors.length, B.log.errors.join(' | ')));
  await B.ctx.close();

  // a phone: the page fits
  const C = await open(browser, {html: NEW, data: fresh, phone: true});
  await test('phone: About fits the screen and scrolls', async () => {
    await C.page.setViewportSize({width: 390, height: 844});
    await openAbout(C.page);
    const r = await C.page.$eval('#about', d => { const b = d.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom, d.scrollHeight > d.clientHeight]; });
    ok(r[0] >= 0 && r[1] <= 390 && r[2] >= 0 && r[3] <= 844 && r[4], JSON.stringify(r));
    ok(!(await C.page.$eval('#about', d => d.scrollWidth > d.clientWidth + 1)), 'scrolls sideways');
    await C.page.screenshot({path: path.join(__dirname, 'about-phone.png')});
  });
  await C.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
