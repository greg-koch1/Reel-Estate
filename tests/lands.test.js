// Offline test of public land in the search box: land found by name next to CPW's waters, and the public land each water result is in.
// Mocked MapLibre that records where the map goes and what it highlights; PAD-US, CPW's properties and CPW's waters are the stand-ins in
// fixtures/lands.js, which run the page's own filters. The weekly file is built here with the page's RD.lands, as the site's build does.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), {pathToFileURL} = require('url');
const {answer} = require('./fixtures/lands.js');
const SITE = process.env.SITE || path.join(__dirname, '..'), PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'), DAY = 864e5;
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.eases = []; this.fits = [];
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }, updateImage() {}};
      this.lay = new window.Map(o.style.layers.map(l => [l.id, l])); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.get(id); }
    setLayoutProperty() {} setPaintProperty() {} setFilter() {} setLayerZoomRange() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; }
    easeTo(o) { this.eases.push(o); if (o.center) this.c = o.center; if (o.zoom != null) this.z = o.zoom; }
    fitBounds(b, o) { this.fits.push({b, o}); } setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return []; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0, FILE = null;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

// which of the search's requests this is
const KINDS = [['file', /\/data\/lands\.json$/], ['shapes', /NonDisplay2025\/MapServer\/1[01]\/query\?objectIds/], ['waters', /NonDisplay2025\/MapServer\/1[01]\/query/], ['padus', /Manager_Name_PADUS.*\/query$/], ['cpwland', /LandAccess2025\/MapServer\/0\/query$/]];
const kindOf = u => (KINDS.find(([, re]) => re.test(u)) || [null])[0];

// o.file: the age in days of the published lands.json, or null for none; o.net: {down, busy} for the stand-ins, changed as a test goes.
// net.hold(kind) keeps that kind of request waiting until the function it returns is called
async function open(browser, o = {}) {
  const ctx = await browser.newContext({viewport: o.phone ? {width: o.phone, height: 780} : {width: 1280, height: 800}, isMobile: !!o.phone, hasTouch: !!o.phone});
  // a returning visitor, so the example spot doesn't open on load
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.6, 40.4], z: 9}})));
  const page = await ctx.newPage(), errors = [], log = [], held = {}, net = o.net || {};
  net.hold = k => { let go; held[k] = new Promise(r => { go = r; }); return () => { delete held[k]; go(); }; };
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', async route => {
    const req = route.request(), u = req.url(), p = new URL(u).pathname, body = req.postData(), kind = kindOf(u);
    const json = (status, b) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(b)}).catch(() => {});
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (/\/vendor\/public-sans\//.test(p)) { const f = path.join(SITE, p); return fs.existsSync(f) ? route.fulfill({contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', body: fs.readFileSync(f)}) : route.fulfill({status: 404, body: ''}); }
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    if (kind) log.push({kind, u, body});
    if (held[kind]) await held[kind];
    if (kind === 'file') { const age = o.file === undefined ? 1 : o.file; return age == null ? json(404, {}) : json(200, {...FILE, built: new Date(Date.now() - age * DAY).toISOString()}); }
    const a = answer(u, body, net);
    return a ? json(a.status, a.body) : json(404, {});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.src.gold);
  return {ctx, page, errors, log, net, count: k => log.filter(x => x.kind === k).length};
}
// the list as [name, what's under it], with a muted line as its text alone
const rows = page => page.$$eval('#results li', ls => ls.map(l => { const n = l.querySelector('.rn'); return n ? [n.textContent, l.querySelector('.rm').textContent] : l.textContent; }));
const names = async page => (await rows(page)).map(r => Array.isArray(r) ? r[0] : `(${r})`);
// waits until the list passes a test (given its rows), and returns them
async function until(page, what, fn, ms = 8000) {
  const t = Date.now();
  for (;;) { const r = await rows(page); if (fn(r)) return r; if (Date.now() - t > ms) throw new Error(`${what}: ${JSON.stringify(r)}`); await page.waitForTimeout(40); }
}
const settled = r => r.length > 0 && !r.some(x => /^Searching/.test(x));
const search = async (page, v) => { await page.fill('#q', ''); await page.fill('#q', v); return until(page, v, settled); };
const of = (r, n) => (r.find(x => x[0] === n) || [])[1];
const hl = page => page.evaluate(() => (window.__map.src.hl.data || {features: []}).features.map(f => ({k: f.properties.k, g: f.geometry})));
const drawn = async (page, k) => { await page.waitForFunction(k => ((window.__map.src.hl.data || {}).features || []).some(f => f.properties.k === k), k); return hl(page); };
const fit = page => page.evaluate(() => window.__map.fits.at(-1));
const pick = (page, n) => page.evaluate(n => [...document.querySelectorAll('#results button')].find(b => b.querySelector('.rn').textContent === n).click(), n);
const cardOpen = page => page.$eval('#insp', e => !e.hidden);

(async () => {
  const {loadReelData} = await import(pathToFileURL(path.join(SITE, 'build', 'build.mjs')).href), RD = loadReelData(PAGE);
  FILE = {v: RD.V, ...await RD.lands(RD.io(async (url, init) => { const a = answer(url, init && init.body); return {ok: a.status === 200, status: a.status, json: async () => a.body, text: async () => JSON.stringify(a.body)}; }))};
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});

  // ---------- public land by name ----------
  const A = await open(browser), {page, net} = A;
  await test('the list of public land is asked for once, when the search box is first used', async () => {
    await page.waitForTimeout(400);
    ok(!A.log.length, 'asked before the box was used: ' + A.log.map(x => x.kind));
    await page.focus('#q');
    await page.waitForTimeout(300);
    await page.evaluate(() => document.activeElement.blur());
    await page.focus('#q');
    await search(page, 'rawah');
    ok(A.count('file') === 1, 'asked ' + A.count('file') + ' times');
  });
  await test('"comanche" shows the wilderness and the grassland before CPW answers, then its waters join, ranked first', async () => {
    const go = net.hold('waters');
    await page.fill('#q', 'comanche');
    const r = await until(page, 'land rows', r => r.length > 1);
    ok(JSON.stringify(r) === JSON.stringify([['Comanche National Grassland', 'National grassland · Forest Service'], ['Comanche Peak Wilderness', 'Wilderness · Forest Service'], 'Searching CPW waters…']), JSON.stringify(r));
    go();
    const s = await until(page, 'waters', settled);
    ok(JSON.stringify(s.map(x => x[0])) === '["Comanche Lake","Comanche National Grassland","Comanche Peak Wilderness"]', JSON.stringify(s));
  });
  await test('names are found the ways people type them', async () => {
    for (const [v, want] of [['rmnp', ['Rocky Mountain National Park']], ['mt zirkel', ['Mount Zirkel Wilderness']], ['Mount Zirkel', ['Mount Zirkel Wilderness']], ['bents old fort', ["Bent's Old Fort National Historic Site"]],
      ['Bent’s Old Ft', ["Bent's Old Fort National Historic Site"]], ['state wildlife area', ['Cline Ranch SWA', 'Forest Lakes SWA', 'Lone Dome SWA', 'Lone Dome SWA', 'Rio Grande SWA']], ['cline ranch swa', ['Cline Ranch SWA']],
      ['state trust land', ["Dick's Peak STL"]], ['blue sky', ['Mount Evans Wilderness']], ['mount evans', ['Mount Evans Wilderness']], ['dominguez escalante', ['Dominguez-Escalante National Conservation Area']], ['mcinnis', ['McInnis Canyons National Conservation Area']],
      ['barr lake st', ['Barr Lake State Park']], ['arkansas headwaters recreation area', ['Arkansas Headwaters RA - Big Bend']]]) {
      const got = (await search(page, v), await names(page));
      ok(JSON.stringify(got) === JSON.stringify(want), `${v}: ${JSON.stringify(got)}`);
    }
  });
  await test('a land row says its kind and who manages it', async () => {
    ok(of(await search(page, 'indian peaks'), 'Indian Peaks Wilderness') === 'Wilderness · Forest Service, Park Service', JSON.stringify(await rows(page)));
    ok(of(await search(page, 'dick'), "Dick's Peak STL") === 'Leased state trust land · CPW', JSON.stringify(await rows(page)));
    ok(of(await search(page, 'hack lake'), 'Hack Lake Wilderness Study Area') === 'Wilderness study area · BLM', JSON.stringify(await rows(page)));
  });
  await test('names that start with the query come first, then a word that does, then the rest', async () => {
    const r = (await search(page, 'ranch'), await names(page));
    ok(JSON.stringify(r) === '["Cline Ranch SWA"]', JSON.stringify(r));
    const s = (await search(page, 'peak'), await names(page));
    ok(JSON.stringify(s) === JSON.stringify(['Comanche Peak Wilderness', "Dick's Peak STL", 'Indian Peaks Wilderness']), JSON.stringify(s));
    // "lake" starts no land's name here, only waters' and land's later words; "roos" starts one; "orse" is only ever inside a name
    const t = (await search(page, 'lake'), await names(page));
    ok(t.length === 10 && t.slice(0, 7).every(n => / Lake\b/.test(n)) && JSON.stringify(t.slice(7)) === '["Barr Lake State Park","Forest Lakes SWA","Hack Lake Wilderness Study Area"]', JSON.stringify(t));
    const u = (await search(page, 'poudre'), await names(page));
    ok(JSON.stringify(u) === '["Cache la Poudre River","Cache La Poudre Wild and Scenic River"]', JSON.stringify(u));
    const w = (await search(page, 'orse'), await names(page));
    ok(JSON.stringify(w) === '["Horseshoe Lake","Horsetooth Reservoir"]', JSON.stringify(w));
  });
  await test('"rio grande" has 13 waters: 12 results show, and the forest and the state wildlife area are among them', async () => {
    const r = await search(page, 'rio grande');
    ok(r.length === 12 && r.every(Array.isArray) && JSON.stringify(r.slice(-2).map(x => x[0])) === '["Rio Grande National Forest","Rio Grande SWA"]' && r.slice(0, 10).every(x => /^(Lake|Stream) · /.test(x[1])), JSON.stringify(r));
  });
  await test('no match says so', async () => {
    const r = await search(page, 'zzzz');
    ok(JSON.stringify(r) === '["No waters or public land match that name."]', JSON.stringify(r));
  });
  await test('clicking a land result fits the map to it and draws its outline, and opens no spot card', async () => {
    const go = net.hold('padus');
    await page.fill('#q', 'rawah wild');
    await until(page, 'Rawah Wilderness', r => of(r, 'Rawah Wilderness'));
    await pick(page, 'Rawah Wilderness');
    const f = await fit(page);
    ok(JSON.stringify(f.b) === '[-106.1,40.6,-105.9,40.8]' && f.o.padding === 80 && f.o.maxZoom === 14, 'the fit waited for the outline: ' + JSON.stringify(f));
    ok(!(await hl(page)).length && await page.$eval('#results', e => e.hidden) && await page.inputValue('#q') === 'Rawah Wilderness', 'list closed, name in the box');
    go();
    const h = await drawn(page, 'land');
    ok(h.length === 1 && h[0].g.coordinates[0].length === 5 && !(await cardOpen(page)), JSON.stringify(h));
    const q = new URLSearchParams(A.log.filter(x => x.kind === 'padus').at(-1).body);
    ok(q.get('where') === "State_Nm='CO' AND FeatClass='Designation' AND Des_Tp='WA' AND Unit_Nm IN ('Rawah Wilderness')" && q.get('maxAllowableOffset') === '0.0005' && q.get('f') === 'geojson', q.toString());
  });
  await test('an outline is found for a name with an apostrophe, a unit with two records, and CPW\'s properties', async () => {
    const draw = async (v, n) => { await page.evaluate(() => { window.__map.src.hl.data = null; }); await search(page, v); await pick(page, n); return drawn(page, 'land'); };
    ok((await draw('bents old fort', "Bent's Old Fort National Historic Site")).length === 1, "Bent's Old Fort");
    // two agencies' records of the same boundary are drawn once; two pieces of one park are both drawn
    ok((await draw('browns canyon', 'Browns Canyon National Monument')).length === 1, 'Browns Canyon drawn twice');
    ok((await draw('north sterling', 'North Sterling State Park')).length === 2, 'North Sterling');
    ok((await draw('cline', 'Cline Ranch SWA')).length === 1, 'Cline Ranch');
    await draw('rio grande nat', 'Rio Grande National Forest');
    const q = new URLSearchParams(A.log.filter(x => x.kind === 'padus').at(-1).body);
    ok(Math.abs(+q.get('maxAllowableOffset') - 2.08 / 600) < 1e-6, 'a big forest is simplified by its width: ' + q.get('maxAllowableOffset'));
  });
  await test('the outline has a dashed style of its own, replaces a stream\'s highlight, and clears like one', async () => {
    const style = await page.evaluate(() => { const l = window.__map.getLayer('hl-land'); return [l.source, !!l.paint['line-dasharray'], JSON.stringify(l.filter)]; });
    ok(style.join() === 'hl,true,["==",["get","k"],"land"]', style.join());
    await search(page, 'half creek'); await pick(page, 'Half Creek');
    ok(JSON.stringify((await drawn(page, 'stream')).map(f => f.k)) === '["stream"]', 'stream');
    await search(page, 'rawah wild'); await pick(page, 'Rawah Wilderness');
    ok(JSON.stringify((await drawn(page, 'land')).map(f => f.k)) === '["land"]', 'the stream is still highlighted');
    await page.fill('#q', '40.62808, -105.80445'); await page.press('#q', 'Enter');
    ok(!(await hl(page)).length && await cardOpen(page), 'the outline is still there with a spot open');
    await page.evaluate(() => document.querySelector('#insp .iclose, #i-close').click());
  });
  await test('Enter picks the first result', async () => {
    await page.evaluate(() => { window.__map.src.hl.data = null; });
    await search(page, 'mt zirkel'); await page.press('#q', 'Enter');
    ok(JSON.stringify((await fit(page)).b) === '[-106.86,40.55,-106.57,40.99]', JSON.stringify(await fit(page)));
    await drawn(page, 'land');
  });
  await test('coordinates still come before names', async () => {
    const before = A.count('waters');
    await page.fill('#q', '40.62808, -105.80445');
    await page.waitForTimeout(450);
    ok(/^40\.62808° N/.test((await names(page))[0]) && (await rows(page)).length === 1 && A.count('waters') === before, JSON.stringify(await rows(page)));
  });
  await test('an outline that can\'t be had leaves the map on the land, with no message', async () => {
    await search(page, 'rawah wild');
    net.down = {padus: true};
    await page.evaluate(() => { window.__map.src.hl.data = null; });
    await pick(page, 'Rawah Wilderness');
    await page.waitForTimeout(300);
    net.down = {};
    ok(JSON.stringify((await fit(page)).b) === '[-106.1,40.6,-105.9,40.8]' && !(await hl(page)).length && !(await page.$('.toast')) && !(await cardOpen(page)), 'outline down');
  });
  await test('a result the keyboard is on keeps the keyboard when the waters arrive', async () => {
    const go = net.hold('waters');
    await page.fill('#q', 'comanche');
    await until(page, 'land rows', r => r.length === 3);
    await page.evaluate(() => [...document.querySelectorAll('#results button')][1].focus());
    go();
    await until(page, 'waters', settled);
    ok(await page.evaluate(() => document.activeElement.querySelector('.rn') && document.activeElement.querySelector('.rn').textContent) === 'Comanche Peak Wilderness', 'focus lost');
  });
  await test('CPW down: the land matches stay, with a line that says so; waters down with no land match says only that', async () => {
    net.down = {waters: true};
    const r = await search(page, 'comanche');
    ok(JSON.stringify(r.map(x => Array.isArray(x) ? x[0] : x)) === JSON.stringify(['Comanche National Grassland', 'Comanche Peak Wilderness', "The CPW waters search didn't answer."]), JSON.stringify(r));
    ok(await page.$eval('#results li:last-child', e => e.classList.contains('muted')), 'muted');
    ok(JSON.stringify(await search(page, 'zzzz')) === `["The CPW waters search didn't answer."]`, JSON.stringify(await rows(page)));
    net.down = {};
  });

  // ---------- the public land each water is in ----------
  await test('the list of waters shows before the land lookups finish, and one call to each source fills them all in', async () => {
    const B = await open(browser), go = B.net.hold('padus');
    await search(B.page, 'rawah');
    await B.page.waitForTimeout(700);
    ok(B.count('padus') === 1 && of(await rows(B.page), 'Rawah Lake Number 1') === 'Lake · Larimer County', JSON.stringify(await rows(B.page)));
    go();
    const r = await until(B.page, 'land filled in', r => /Rawah Wilderness/.test(of(r, 'Rawah Lake Number 1')));
    ok(of(r, 'Rawah Lake Number 1') === 'Lake · Rawah Wilderness · Larimer County' && of(r, 'Rawah Lake Number 2') === 'Lake · Rawah Wilderness · Larimer County', JSON.stringify(r));
    ok(B.count('shapes') === 1 && B.count('padus') === 1 && B.count('cpwland') === 1, JSON.stringify(B.log.map(x => x.kind)));
    // known now, so not asked again
    ok(of(await search(B.page, 'rawah lake'), 'Rawah Lake Number 1') === 'Lake · Rawah Wilderness · Larimer County', 'forgotten');
    await B.page.waitForTimeout(500);
    ok(B.count('padus') === 1 && !B.errors.length, B.errors.join(' | ') || 'asked again');
    await B.ctx.close();
  });
  const filled = async (v, n) => { const c = A.count('padus') + A.count('cpwland'); await search(page, v); await page.waitForTimeout(150); const t = Date.now(); while (A.count('padus') + A.count('cpwland') < c + 2 && Date.now() - t < 1500) await page.waitForTimeout(30); await page.waitForTimeout(200); return of(await rows(page), n); };
  for (const [name, v, n, want] of [
    ['a lake in a forest', 'bellaire', 'Bellaire Lake', 'Lake · Roosevelt National Forest · Larimer County'],
    ['a water on no listed land shows no land name', 'horsetooth', 'Horsetooth Reservoir', 'Lake · Larimer County'],
    ['a lake on private land inside a forest shows no land name', 'inholding', 'Inholding Lake', 'Lake · Larimer County'],
    ['a CPW property is named before the forest around it', 'forest lake', 'Forest Lake', 'Lake · Forest Lakes SWA · Larimer County'],
    ['a lake bent around dry land is tested on its water', 'horseshoe', 'Horseshoe Lake', 'Lake · Roosevelt National Forest · Larimer County'],
    ['a stream half on forest land', 'half creek', 'Half Creek', 'Stream · Partly Roosevelt National Forest · Larimer County'],
    ['a stream all in a forest', 'forest creek', 'Forest Creek', 'Stream · Roosevelt National Forest · Larimer County'],
    ['a stream all in a forest and partly in its wilderness', 'border creek', 'Border Creek', 'Stream · Roosevelt National Forest · Larimer County'],
    ['a river corridor is named only where nothing else is', 'corridor creek', 'Corridor Creek', 'Stream · Partly Roosevelt National Forest · Larimer County']])
    await test(`water results: ${name}`, async () => { const got = await filled(v, n); ok(got === want, String(got)); });
  await test('water results: a lookup that fails leaves "Lake · County", and the next search asks again', async () => {
    for (const down of [{padus: true}, {cpwland: true}, {shapes: true}]) {
      const B = await open(browser, {net: {down}});
      await search(B.page, 'rawah');
      await B.page.waitForTimeout(800);
      ok(of(await rows(B.page), 'Rawah Lake Number 1') === 'Lake · Larimer County', JSON.stringify(down) + JSON.stringify(await rows(B.page)));
      B.net.down = {};
      await search(B.page, 'rawah lake');
      await until(B.page, 'asked again', r => of(r, 'Rawah Lake Number 1') === 'Lake · Rawah Wilderness · Larimer County');
      ok(!B.errors.length, B.errors.join(' | '));
      await B.ctx.close();
    }
  });
  await test('water results: a busy PAD-US is asked again after 5 seconds', async () => {
    const B = await open(browser, {net: {busy: {left: 1}}}), t = Date.now();
    await search(B.page, 'rawah');
    await until(B.page, 'filled in late', r => of(r, 'Rawah Lake Number 1') === 'Lake · Rawah Wilderness · Larimer County', 12000);
    ok(Date.now() - t > 4500 && B.count('padus') === 2, `${Date.now() - t} ms, ${B.count('padus')} calls`);
    await B.ctx.close();
  });
  await test('switching the base map and a layer after a search still works', async () => {
    await search(page, 'rawah');
    for (const b of ['sat', 'topo']) { await page.evaluate(b => document.querySelector(`[data-base="${b}"]`).click(), b); await page.waitForTimeout(150); }
    await page.evaluate(() => document.querySelector('[data-l="cpw"]').click());
    await page.waitForTimeout(150);
    ok(!A.errors.length, A.errors.join(' | '));
  });
  await A.ctx.close();

  // ---------- without a fresh copy ----------
  await test('lands.json missing or more than 15 days old: the names come from the two sources, once, and are the same', async () => {
    const list = async o => { const B = await open(browser, o), out = []; for (const v of ['wilderness', 'national', 'rmnp', 'state', 'canyon']) { await search(B.page, v); out.push(await until(B.page, v, r => settled(r) && r.some(Array.isArray))); } const n = B.log.filter(x => x.kind === 'padus' && /GIS_Acres/.test(x.body)).length, e = B.errors; await B.ctx.close(); ok(!e.length, e.join(' | ')); return {n, t: JSON.stringify(out)}; };
    const copy = await list({file: 14}), none = await list({file: null}), old = await list({file: 16});
    ok(copy.n === 0 && none.n === 1 && old.n === 1, JSON.stringify([copy.n, none.n, old.n]));
    ok(copy.t === none.t && copy.t === old.t, copy.t + '\n' + none.t + '\n' + old.t);
  });
  await test('no copy and no PAD-US: waters and coordinates still work', async () => {
    const B = await open(browser, {file: null, net: {down: {padus: true}}});
    ok(JSON.stringify((await search(B.page, 'comanche')).map(r => r[0])) === '["Comanche Lake"]', JSON.stringify(await rows(B.page)));
    ok(JSON.stringify(await search(B.page, 'zzzz')) === '["No CPW waters match that name."]', JSON.stringify(await rows(B.page)));
    await B.page.fill('#q', '40.62808, -105.80445'); await B.page.press('#q', 'Enter');
    ok(await cardOpen(B.page) && !B.errors.length, B.errors.join(' | ') || 'coordinates');
    await B.ctx.close();
  });

  // ---------- the box itself ----------
  await test('the placeholder fits, in the page\'s own font, in the laptop panel and on a 360 px phone', async () => {
    for (const phone of [0, 360]) {
      const B = await open(browser, {phone});
      if (phone) await B.page.click('#ptoggle');
      const m = await B.page.evaluate(async () => {
        const q = document.querySelector('#q'), cs = getComputedStyle(q), s = document.createElement('span');
        await document.fonts.load(`${cs.fontWeight} ${cs.fontSize} "Public Sans"`); await document.fonts.ready;
        s.textContent = q.placeholder; s.style.cssText = `position:fixed;white-space:nowrap;font:${cs.font}`; document.body.append(s);
        const b = q.getBoundingClientRect(), w = s.getBoundingClientRect().width; s.remove();
        return {text: q.placeholder, font: [...document.fonts].some(f => /Public Sans/.test(f.family) && f.status === 'loaded'), w, room: q.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), clip: {x: b.x + 4, y: b.y + 4, width: parseFloat(cs.paddingLeft) + w, height: b.height - 8}};
      });
      ok(m.text === 'Water, public land or coordinates' && m.font && m.w > 100 && m.w <= m.room, `${phone || 'laptop'}: ${JSON.stringify(m)}`);
      // the browser may keep part of that room for its clear button, so the text is also compared with how it looks in a wider box
      const shown = await B.page.screenshot({clip: m.clip, path: path.join(__dirname, `lands-box-${phone || 'laptop'}.png`)});
      await B.page.evaluate(() => { const q = document.querySelector('#q'); q.style.width = `${q.offsetWidth + 80}px`; document.querySelector('#panel').style.overflow = 'visible'; document.querySelector('#pbody').style.overflow = 'visible'; });
      ok(shown.equals(await B.page.screenshot({clip: m.clip})), `${phone || 'laptop'}: the end of the placeholder is cut off`);
      await B.ctx.close();
    }
  });
  await test('phone: a land result folds the panel, so its outline shows', async () => {
    const B = await open(browser, {phone: 390});
    await B.page.click('#ptoggle');
    await search(B.page, 'rawah');
    await B.page.screenshot({path: path.join(__dirname, 'lands-phone.png')});
    await pick(B.page, 'Rawah Wilderness');
    await drawn(B.page, 'land');
    ok(!(await B.page.$eval('#panel', e => e.classList.contains('open'))) && !(await cardOpen(B.page)) && !B.errors.length, B.errors.join(' | ') || 'panel still open');
    await B.ctx.close();
  });
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
