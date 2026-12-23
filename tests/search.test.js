// Offline test of the search box. First coordinate search: mocked MapLibre that records easeTo, CPW search fixture, everything else empty.
// Then search with CPW's waters as the weekly file: the data the build makes from the stand-in services (fixtures/services.js), with the
// waters of fixtures/lands.js's GOAL and a few place names of our own; towns, peaks, flow gauges, rec sites, CPW's fishing spots and Gold
// Medal waters found by name and opened; and the time each keystroke takes on a slowed-down phone, with a waters file as big as CPW's.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const SITE = process.env.SITE || path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const {make} = require('./fixtures/services.js'), {GOAL} = require('./fixtures/lands.js');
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
// rows' text as read, not as drawn: the rows scrolled out of the list's view aren't drawn (content-visibility), and innerText skips them
const results = page => page.$$eval('#results li', ls => ls.map(l => (l.querySelector('.rn') ? [...l.querySelectorAll('.rn, .rm')].map(e => e.textContent).join(' ') : l.textContent).replace(/\s+/g, ' ').trim()));
async function test(name, fn) {
  try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); }
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser, {viewport: {width: 1280, height: 800}});
  const q = page.locator('#q');

  await test('placeholder names waters, land, places and coordinates', async () => {
    ok(await q.getAttribute('placeholder') === 'Water, land, place or coordinates', 'placeholder');
    ok(await page.textContent('label[for="q"]') === 'Find a river, a lake, public land or a place, or go to GPS coordinates', 'label');
  });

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

  // ---------- with CPW's waters as the weekly file ----------
  const STUB2 = STUB.replace("this.eases = [];", "this.eases = []; this.fits = []; this.vis = {}; for (const l of o.style.layers) this.vis[l.id] = (l.layout && l.layout.visibility) || 'visible';")
    .replace("setLayoutProperty() {}", "setLayoutProperty(id, p, v) { if (p === 'visibility') this.vis[id] = v; }")
    .replace("getLayoutProperty() { return 'visible'; }", "getLayoutProperty(id, p) { return p === 'visibility' ? this.vis[id] : undefined; }")
    .replace("fitBounds(b) { this.fitted = b; }", "fitBounds(b) { this.fitted = b; this.fits.push(b); }");
  const at = Date.now() - 30 * 6e4, data = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-search-'));
  {
    const {run} = await import(path.join(SITE, 'build', 'build.mjs')), respond = make(at, {extra: GOAL, th: true});
    const fetchFn = async (url, init) => {
      const a = respond(url, init && init.body), r = a || {status: 404, body: {}}, buf = r.bin ? Buffer.from(r.bin) : Buffer.from(JSON.stringify(r.body));
      return {ok: r.status === 200, status: r.status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
    };
    await run({out: data, site: 'https://site.invalid/', now: at, html: PAGE, fetchFn, log: () => {}});
  }
  // place names of our own, where the real ones are: a town and the same name as a place close by, a pass, a peak, a community, and a
  // town over the line in Wyoming
  const PLACES = [['Estes Park', -105.5217, 40.3772, 1], ['Estes Park', -105.519, 40.379, 6], ['Cameron Pass', -105.8669, 40.5205, 6], ['Longs Peak', -105.6155, 40.255, 4],
    ['Deckers', -105.2283, 39.2533, 3], ['Laramie', -105.5911, 41.3114, 1], ['Never Summer Mountains', -105.95, 40.45, 5]];
  const names = j => (j.places.r = [...j.places.r, ...PLACES], j);
  async function openData(o = {}) {
    const ctx = await browser.newContext({viewport: o.viewport || {width: 1280, height: 800}, isMobile: !!o.phone, hasTouch: !!o.phone, timezoneId: 'America/Denver'});
    await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.6, 40.4], z: 9}})));
    const page = await ctx.newPage(), respond = make(Date.now(), {extra: GOAL, th: true}), log = {cpw: [], data: [], land: [], errors: []};
    page.on('pageerror', e => log.errors.push(String(e)));
    await page.route('**/*', async route => {
      const u = route.request().url();
      if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: o.page || PAGE});
      if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB2});
      if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
      let m;
      if ((m = /^https:\/\/reel\.test\/data\/(\w+)\.json$/.exec(u))) {
        log.data.push(m[1]);
        const f = path.join(data, `${m[1]}.json`);
        if (!fs.existsSync(f) || (o.drop || []).includes(m[1])) return route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
        let j = JSON.parse(fs.readFileSync(f, 'utf8'));
        if (m[1] === 'names') j = names(j);
        if (o.tweak) j = o.tweak(m[1], j);
        return route.fulfill({contentType: 'application/json', body: JSON.stringify(j)});
      }
      if (/NonDisplay2025\/MapServer\/1[01]\/query/.test(u) && route.request().method() === 'GET') log.cpw.push(u);
      if (/Manager_Name_PADUS|LandAccess2025/.test(u)) log.land.push(u);
      const a = respond(u, route.request().postData());
      return a ? route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)}) : route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
    });
    await page.goto('https://reel.test/');
    await page.waitForFunction(() => window.__map && window.__map.src.gold && window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 3, null, {timeout: 20000});
    return {ctx, page, log};
  }
  const rowsOf = page => page.$$eval('#results li', ls => ls.map(l => { const n = l.querySelector('.rn'); return n ? [n.textContent, l.querySelector('.rm').textContent.replace(/ · (under 1 mi|[\d,]+ mi)$/, '')] : l.textContent; }));
  const find = async (page, v) => {
    await page.fill('#q', ''); await page.fill('#q', v);
    const t = Date.now();
    for (;;) { const r = await rowsOf(page); if (r.length && !r.some(x => /^Searching/.test(x))) return r; if (Date.now() - t > 8000) throw new Error(`${v}: ${JSON.stringify(r)}`); await page.waitForTimeout(30); }
  };
  const choose = (page, n, meta) => page.evaluate(([n, meta]) => [...document.querySelectorAll('#results button')].find(b => b.querySelector('.rn').textContent === n && (!meta || meta.test(b.querySelector('.rm').textContent))).click(), [n, meta]);
  const lastEase = page => page.evaluate(() => window.__map.eases.at(-1));
  const card = page => page.$eval('#insp', e => e.hidden ? null : e.innerText.replace(/\s+/g, ' '));
  const isOn = (page, k) => page.$eval(`[data-l="${k}"]`, e => e.checked);
  const F = await openData(), fp = F.page;
  await fp.focus('#q');
  // MapLibre says idle once the map has settled; the stand-in map says it when asked
  const settle = page => page.evaluate(() => window.__map.fire('idle'));
  const asked = (L, ks) => ks.every(k => L.data.includes(k));
  await test('the map settling after it starts loads the copies search reads, so the first letters typed find them ready', async () => {
    const D = await openData();
    await D.page.waitForTimeout(300);
    const before = D.log.data.filter(k => ['waters', 'names', 'lands', 'rec'].includes(k));
    await settle(D.page);
    for (let i = 0; i < 100 && !asked(D.log, ['waters', 'names', 'lands', 'rec']); i++) await D.page.waitForTimeout(50);
    // the copies are made ready in the moment after they come in
    await D.page.waitForTimeout(600);
    // settling again asks nothing more
    await settle(D.page);
    const now = await D.page.evaluate(() => { const q = document.querySelector('#q'); q.value = 'estes'; q.dispatchEvent(new Event('input', {bubbles: true})); return [...document.querySelectorAll('#results .rn')].map(e => e.textContent); });
    const once = ['waters', 'names', 'lands', 'rec'].every(k => D.log.data.filter(x => x === k).length === 1);
    ok(!before.length && once && now.includes('Estes Park') && !D.log.land.length && !D.log.errors.length, JSON.stringify({before, data: D.log.data, now, land: D.log.land.length, errors: D.log.errors}));
    await D.ctx.close();
  });
  await test('without a public land copy, the map settling asks no land source itself; the box\'s first use does', async () => {
    const D = await openData({drop: ['lands']});
    await settle(D.page);
    for (let i = 0; i < 100 && !asked(D.log, ['waters', 'names', 'rec']); i++) await D.page.waitForTimeout(50);
    await D.page.waitForTimeout(500);
    const idle = D.log.land.length;
    await D.page.focus('#q');
    for (let i = 0; i < 100 && !D.log.land.length; i++) await D.page.waitForTimeout(50);
    ok(asked(D.log, ['waters', 'names', 'rec', 'lands']) && !idle && D.log.land.length > 0, JSON.stringify({data: D.log.data, idle, land: D.log.land.length}));
    await D.ctx.close();
  });
  await test('waters.json: the first use of the box loads the public land, the waters, the place names and the rec sites; nothing goes to CPW while typing', async () => {
    await find(fp, 'estes park');
    for (const v of ['cameron pass', 'longs peak', 'deckers', 'rawah lake 1', 'agnes lake', 'frying pan', 'arkansaw', 'south plate', 'no name creek', 'cheesman', 'poudre']) await find(fp, v);
    ok(['lands', 'waters', 'names', 'rec'].every(k => F.log.data.filter(x => x === k).length === 1) && !F.log.cpw.length, JSON.stringify({data: F.log.data, cpw: F.log.cpw.length}));
  });
  await test('waters.json: a town, a pass, a peak and a community come before waters named after them', async () => {
    const e = await find(fp, 'estes park');
    ok(JSON.stringify(e[0]) === '["Estes Park","Town"]' && e.filter(x => x[0] === 'Estes Park').length === 1, JSON.stringify(e));
    ok(JSON.stringify((await find(fp, 'cameron pass'))[0]) === '["Cameron Pass","Place"]', JSON.stringify(await rowsOf(fp)));
    const l = await find(fp, 'longs peak');
    ok(JSON.stringify(l.slice(0, 2).map(x => x[0])) === '["Longs Peak","Longs Peak Reservoir"]' && l[0][1] === 'Peak' && /^Lake · /.test(l[1][1]), JSON.stringify(l));
    const d = await find(fp, 'deckers');
    ok(JSON.stringify(d.slice(0, 2).map(x => x[0])) === '["Deckers","Deckers Lake"]' && d[0][1] === 'Community', JSON.stringify(d));
    ok(JSON.stringify((await find(fp, 'never summer'))[0]) === '["Never Summer Mountains","Range or ridge"]', JSON.stringify(await rowsOf(fp)));
  });
  await test('waters.json: places outside the state are left out', async () => {
    ok(!(await find(fp, 'laramie')).some(x => x[0] === 'Laramie'), JSON.stringify(await rowsOf(fp)));
  });
  // the state each row is in, as its button says
  const states = page => page.$$eval('#results button', bs => Object.fromEntries(bs.map(b => [`${b.querySelector('.rn').textContent} · ${b.querySelector('.rm').textContent.split(' · ')[0]}`, b.dataset.st || ''])));
  await test('waters.json: a place, a trailhead and a flow gauge take their state from where they are', async () => {
    const want = {'estes park': 'Estes Park · Town', 'big south': 'Big South Trailhead · Trailhead', '06752000': 'Cache la Poudre Riv at Mo of Cn, nr Ft Collins, CO · Flow gauge'};
    for (const [v, row] of Object.entries(want)) { await find(fp, v); const st = await states(fp); ok(st[row] === 'co', `${v}: ${JSON.stringify(st)}`); }
  });
  await test('waters.json: the searches that failed on December 20 find what was meant', async () => {
    for (const v of ['rawah lake 1', 'rawah #1', 'rawah lake no 1', 'Rawah Lake No. 1', 'rawah lake number 1']) ok((await find(fp, v))[0][0] === 'Rawah Lake Number 1', `${v}: ${JSON.stringify(await rowsOf(fp))}`);
    const a = await find(fp, 'agnes lake');
    ok(JSON.stringify(a.filter(x => x[0] === 'Lake Agnes').map(x => x[1].replace(/^.* · /, ''))) === '["Jackson County","Grand County"]', JSON.stringify(a));
    ok(JSON.stringify((await find(fp, 'frying pan')).map(x => x[0])) === '["Fryingpan River","Fryingpan River","Frying Pan Creek"]', JSON.stringify(await rowsOf(fp)));
    const f = (await find(fp, 'fryingpan')).map(x => x[0]);
    ok(f.slice(0, 2).join() === 'Fryingpan River,Fryingpan River' && f.includes('Frying Pan Creek'), JSON.stringify(f));
    ok((await find(fp, 'arkansaw'))[0][0] === 'Arkansas River', JSON.stringify(await rowsOf(fp)));
    ok((await find(fp, 'south plate')).filter(x => /^Stream/.test(x[1]))[0][0] === 'South Platte River', JSON.stringify(await rowsOf(fp)));
    ok((await find(fp, 'no name creek'))[0][0] === 'No Name Creek', JSON.stringify(await rowsOf(fp)));
    const c = await find(fp, 'cheesman');
    ok(JSON.stringify(c) === '[["Cheesman Lake","Lake · Douglas and Jefferson counties"]]', JSON.stringify(c));
  });
  await test('waters.json: a flow gauge by its station number, with or without USGS-, and by its name, stream or DWR id', async () => {
    for (const v of ['06752000', 'USGS-06752000', 'usgs 06752000']) { const r = await find(fp, v); ok(JSON.stringify(r) === '[["Cache la Poudre Riv at Mo of Cn, nr Ft Collins, CO","Flow gauge · USGS 06752000"]]', `${v}: ${JSON.stringify(r)}`); }
    for (const v of ['joe wright creek below', 'jwcchaco', 'JWCCHACO']) ok((await find(fp, v)).some(x => x[1] === 'Flow gauge · DWR JWCCHACO'), `${v}: ${JSON.stringify(await rowsOf(fp))}`);
    ok((await find(fp, 'poudre riv at mo')).some(x => x[1] === 'Flow gauge · USGS 06752000') && (await find(fp, 'south platte river near kersey'))[0][1] === 'Flow gauge · DWR PLAKERCO', 'by name: ' + JSON.stringify(await rowsOf(fp)));
    await find(fp, '06752000');
    await choose(fp, 'Cache la Poudre Riv at Mo of Cn, nr Ft Collins, CO');
    const e = await lastEase(fp);
    ok(await isOn(fp, 'gauges') && e.zoom === 13 && e.center.join() === '-105.2242,40.6644' && /Cache la Poudre/.test(await card(fp) || ''), JSON.stringify({e, card: await card(fp)}));
  });
  await test('waters.json: a trailhead opens its card with the rec layer on', async () => {
    const r = await find(fp, 'big south');
    ok(r.some(x => x[0] === 'Big South Trailhead' && /^Trailhead/.test(x[1])), JSON.stringify(r));
    await choose(fp, 'Big South Trailhead');
    await fp.waitForFunction(() => !document.querySelector('#insp').hidden && /Big South Trailhead/.test(document.querySelector('#insp').innerText));
    const e = await lastEase(fp);
    ok(await isOn(fp, 'rec') && e.zoom === 14 && e.center.join() === '-105.8037,40.6268', JSON.stringify(e));
  });
  await test('waters.json: trailheads from the new lists are found and opened, with the agency that runs each', async () => {
    for (const [q, name, by, more] of [['greyrock', 'Greyrock Trailhead', 'Forest Service', /status: open with reduced services · season from Mid-June/], ['bear lake', 'Bear Lake Trailhead', 'National Park Service'], ['major creek', 'Major Creek Trailhead', 'Bureau of Land Management'],
      ['m 59 river', 'M 59 River Trail', 'Listed by USGS']]) {
      const r = await find(fp, q);
      ok(r.some(x => x[0] === name && x[1].startsWith(`Trailhead · ${by}`)), `${q}: ${JSON.stringify(r)}`);
      await choose(fp, name);
      await fp.waitForFunction(n => !document.querySelector('#insp').hidden && document.querySelector('#insp').innerText.includes(n), name);
      const t = await fp.$eval('#insp', e => e.innerText);
      ok(t.includes(by) && (!more || more.test(t)) && /Site page/.test(t) === (q === 'greyrock'), t);
    }
  });
  await test('waters.json: a CPW fishing spot opens its card with the layer on', async () => {
    const r = await find(fp, 'cache la poudre river');
    ok(r.some(x => x[0] === 'Cache la Poudre River' && x[1] === 'CPW fishing spot · Roosevelt National Forest'), JSON.stringify(r));
    ok((await find(fp, 'roosevelt national forest')).some(x => x[1] === 'CPW fishing spot · Roosevelt National Forest'), 'by its property: ' + JSON.stringify(await rowsOf(fp)));
    await find(fp, 'cache la poudre river');
    await choose(fp, 'Cache la Poudre River', /^CPW fishing spot/);
    const e = await lastEase(fp);
    ok(await isOn(fp, 'spots') && e.zoom === 14 && /Big South access|CACHE LA POUDRE|Cache la Poudre/i.test(await card(fp) || ''), JSON.stringify({e, card: await card(fp)}));
  });
  await test('waters.json: a Gold Medal stretch and lake fit the map and open their card with the layer on', async () => {
    const r = await find(fp, 'cache la poudre river');
    ok(r.some(x => x[0] === 'Cache la Poudre River' && x[1] === 'Gold Medal water · Pingree Park Road bridge downstream to Hewlett Gulch'), JSON.stringify(r));
    await choose(fp, 'Cache la Poudre River', /^Gold Medal/);
    ok(await isOn(fp, 'gold') && (await fp.evaluate(() => window.__map.fits.length)) > 0 && /Gold Medal/.test(await card(fp) || ''), JSON.stringify({card: await card(fp)}));
    const l = await find(fp, 'joe wright');
    ok(l.some(x => x[0] === 'Joe Wright Reservoir' && x[1] === 'Gold Medal water'), JSON.stringify(l));
    await choose(fp, 'Joe Wright Reservoir', /^Gold Medal/);
    ok(/Gold Medal water Joe Wright Reservoir/.test(await card(fp) || ''), await card(fp));
  });
  await test('waters.json: a town flies there with no card; a peak opens the spot card, as coordinates do', async () => {
    await fp.click('#i-close');
    await find(fp, 'estes park');
    await choose(fp, 'Estes Park');
    let e = await lastEase(fp);
    ok(e.zoom === 12 && e.center.join() === '-105.5217,40.3772' && !(await card(fp)) && await fp.inputValue('#q') === 'Estes Park', JSON.stringify({e, card: await card(fp)}));
    await find(fp, 'longs peak');
    await choose(fp, 'Longs Peak');
    e = await lastEase(fp);
    ok(e.zoom === 13.5 && e.center.join() === '-105.6155,40.255' && await fp.textContent('#i-ll') === '40.25500, -105.61550', JSON.stringify({e, ll: await fp.textContent('#i-ll')}));
  });
  await test('waters.json: no page errors', async () => ok(!F.log.errors.length, F.log.errors.join(' | ')));
  await F.ctx.close();

  // Another state is another entry in the page's list of states: with a made-up Wyoming entry, a town, a trailhead and a flow gauge over the
  // line are found, as Wyoming's, with no other change
  {
    const WY = "wy: {name: 'Wyoming', agency: 'Wyoming Game and Fish Department', short: 'WGFD', ring: [[-111.0569, 45.0059], [-104.0522, 45.0034], [-104.0532, 41.0017], [-111.0466, 40.9979], [-111.0569, 45.0059]]},\n    ";
    const at = PAGE.indexOf("  const STATES = {\n    co: {"), page = PAGE.slice(0, at) + PAGE.slice(at).replace('    co: {', `    ${WY}co: {`);
    const over = (k, j) => {
      if (k === 'rec') j.sites.r.push(['th', 'Happy Jack Trailhead', 'USFS', -105.42, 41.24, 'Trailhead', 'Medicine Bow National Forest', 'open', '', null, null, null]);
      if (k === 'gauges') { const i = j.gauges.k.indexOf('id'), r = j.gauges.r.find(x => x[i] === 'USGS-06752000').slice(); for (const [f, v] of [['id', 'USGS-06659580'], ['sid', 'USGS-06659580'], ['name', 'Laramie River near Woods Landing, WY'], ['lng', -106.04], ['lat', 41.06]]) r[j.gauges.k.indexOf(f)] = v; j.gauges.r.push(r); }
      return j;
    };
    for (const [name, o, want] of [['without it they are left out', {tweak: over}, ''], ['with it they are Wyoming\'s', {tweak: over, page}, 'wy']]) await test(`another state: ${name}`, async () => {
      const W = await openData(o);
      await W.page.focus('#q');
      const got = {};
      for (const [v, row] of [['laramie', 'Laramie · Town'], ['happy jack', 'Happy Jack Trailhead · Trailhead'], ['laramie river near woods', 'Laramie River near Woods Landing, WY · Flow gauge']]) { await find(W.page, v); got[row] = (await states(W.page))[row]; }
      await find(W.page, 'estes park');
      const co = (await states(W.page))['Estes Park · Town'];
      ok(Object.values(got).every(st => want ? st === want : st === undefined) && co === 'co' && !W.log.errors.length, JSON.stringify({got, co, errors: W.log.errors}));
      await W.ctx.close();
    });
  }

  // A phone, four times slower, with a waters file as big as CPW's (15,000 rows), 6,000 place names and 1,500 public lands. A keystroke's time
  // runs from the key to the list laid out: the input handler, the steps it left waiting, and the list's layout, but not the wait for the next
  // frame. How long that takes depends on how busy the computer running the test is, so the browser also times a fixed piece of work like
  // search's (strings, sorting, a list of elements laid out) just before and after, and search is judged as a multiple of it: on a quiet
  // computer that work takes about REF_MS, and the limit, LIMIT_MS there, grows and shrinks with it. A run that fails is tried once more
  const REF_MS = 45, LIMIT_MS = 50;
  const reference = page => page.evaluate(() => {
    const work = () => {
      const t = performance.now(), words = [];
      for (let i = 0; i < 2000; i++) words.push(`w${i * 7919 % 100003}`.padEnd(10, 'x'));
      const hay = words.join('|');
      let c = 0;
      for (let i = 0; i < 300; i++) if (hay.indexOf(`w${i * 31 % 9973}x`) >= 0) c++;
      const objs = words.map((w, i) => ({w, d: (i * 2654435761 % 1000) / 7})).sort((a, b) => a.d - b.d || (a.w < b.w ? -1 : 1));
      const ul = document.createElement('ul');
      ul.style.cssText = 'position:absolute;left:-9999px;width:360px';
      for (let i = 0; i < 30; i++) { const li = document.createElement('li'); li.textContent = `${objs[i].w} · ${c}`; ul.append(li); }
      document.body.append(ul);
      void ul.offsetHeight;
      ul.remove();
      return performance.now() - t;
    };
    work();
    const r = [];
    for (let i = 0; i < 7; i++) r.push(work());
    return r.sort((a, b) => a - b)[3];
  });
  const keystroke = (page, s) => page.evaluate(async s => {
    const q = document.querySelector('#q'), t = performance.now();
    q.value = s;
    q.dispatchEvent(new Event('input', {bubbles: true}));
    for (let k = 0; k < 30; k++) await null;
    void document.body.offsetHeight;
    return performance.now() - t;
  }, s);
  await test('waters.json: keystrokes take under 50 ms on a slowed-down phone with full-size files, on average and for most (judged against a fixed piece of work)', async () => {
    const W = ['Bear', 'Elk', 'Beaver', 'Willow', 'Aspen', 'Cottonwood', 'Spring', 'Lost', 'Trout', 'Rock', 'Deer', 'Cabin', 'Clear', 'Middle', 'Silver', 'Little', 'Big', 'Black', 'Red', 'Horse', 'Mill', 'Cow', 'Buck', 'Pine', 'Twin', 'Crystal', 'Indian', 'Snow', 'Granite', 'Cedar'];
    const K = ['Creek', 'Lake', 'Reservoir', 'River', 'Gulch', 'Pond', 'Fork', 'Lakes'];
    const nameAt = i => `${W[i % 30]} ${W[Math.floor(i / 30) % 30]} ${K[Math.floor(i / 900) % 8]}${i % 7 ? '' : ` #${i % 5 + 1}`}`;
    const tweak = (k, j) => {
      if (k === 'waters') for (let i = 0; i < 15000; i++) { const x = -109 + (i % 120) * 0.05, y = 37 + Math.floor(i / 120) * 0.032; j.waters.r.push([nameAt(i), i % 3 ? 'Stream' : 'Lake', ['Larimer'], [20000 + i], [x, y, x + 0.01, y + 0.01], [[Math.round(x * 100), Math.round(y * 100), 1, 0, 0, 1]], i % 2 ? 'Roosevelt National Forest' : '', i % 2 ? ['Roosevelt National Forest'] : []]); }
      if (k === 'names') for (let i = 0; i < 6000; i++) j.places.r.push([`${W[i % 30]} ${['Mountain', 'Peak', 'Park', 'Hill', 'Spring', 'Butte'][i % 6]} ${i}`, -108.9 + (i % 80) * 0.08, 37.1 + Math.floor(i / 80) * 0.05, 1 + i % 6]);
      if (k === 'lands') { const r0 = j.lands.r[0]; for (let i = 0; i < 1500; i++) j.lands.r.push([`${W[i % 30]} ${W[(i * 7) % 30]} SWA ${i}`, ...r0.slice(1)]); }
      return j;
    };
    const P = await openData({viewport: {width: 390, height: 844}, phone: true, tweak});
    await P.page.click('#ptoggle');
    await P.page.focus('#q');
    await find(P.page, 'bea');
    const cdp = await P.ctx.newCDPSession(P.page), runs = [];
    for (let run = 0; run < 2 && !(runs.length && runs[runs.length - 1].ok); run++) {
      await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
      const ref0 = await reference(P.page), times = [];
      for (const v of ['bear creek', 'silver lake #2', 'south platte', 'cottonwod gulch', 'snow lake no 2', 'lst trout', 'poudre', 'arkansaw', 'south plate', 'bea', 'elk', 'twin lakes']) {
        await P.page.fill('#q', '');
        for (let i = 1; i <= v.length; i++) times.push([v.slice(0, i), await keystroke(P.page, v.slice(0, i))]);
      }
      const ref = (ref0 + await reference(P.page)) / 2, limit = LIMIT_MS * ref / REF_MS;
      await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
      const by = times.slice().sort((a, b) => a[1] - b[1]), at = f => by[Math.min(by.length - 1, Math.floor(by.length * f))][1], worst = by[by.length - 1], mean = times.reduce((a, b) => a + b[1], 0) / times.length;
      runs.push({ok: mean < limit && at(0.5) < limit, mean, median: at(0.5), worst, ref, limit});
      console.log(`  keystrokes on a phone 4x slower${run ? ' (again)' : ''}: ${times.length}, mean ${mean.toFixed(1)} ms, median ${at(0.5).toFixed(1)}, 95th percentile ${at(0.95).toFixed(1)}, worst ${worst[1].toFixed(1)} ms ("${worst[0]}"); the fixed work ${ref.toFixed(1)} ms (${REF_MS} on a quiet computer), so the limit is ${limit.toFixed(1)} ms, search ${(mean / ref).toFixed(2)}x the fixed work on average`);
    }
    const r = await find(P.page, 'silver lake #2');
    ok(runs[runs.length - 1].ok && r[0][0] === 'Spring Silver Lake #2' && !P.log.cpw.length && !P.log.errors.length, JSON.stringify({runs, errors: P.log.errors, r: r.slice(0, 3)}));
    await P.ctx.close();
  });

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
