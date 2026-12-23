// Offline test of names in the search box: public land next to CPW's waters, nearest first, the public land each water result is in, and
// narrowing a water's name to a county or a public land.
// Mocked MapLibre that records where the map goes and what it highlights; PAD-US, CPW's properties and CPW's waters are the stand-ins in
// fixtures/lands.js, which run the page's own filters. The weekly file is built here with the page's RD.lands, as the site's build does.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), {pathToFileURL} = require('url');
const {answer, BLUE, CREEKS, LONG, TURNED, GOAL} = require('./fixtures/lands.js');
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
    getBounds() { const [x, y] = this.c, [w, h] = this.half || [0.1, 0.075]; return {getWest: () => x - w, getEast: () => x + w, getNorth: () => y + h, getSouth: () => y - h}; }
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
const KINDS = [['file', /\/data\/lands\.json$/], ['wfile', /\/data\/waters\.json$/], ['shapes', /NonDisplay2025\/MapServer\/1[01]\/query$/], ['waters', /NonDisplay2025\/MapServer\/1[01]\/query\?/], ['padus', /Manager_Name_PADUS.*\/query$/], ['cpwland', /LandAccess2025\/MapServer\/0\/query$/]];
const kindOf = u => (KINDS.find(([, re]) => re.test(u)) || [null])[0];

// o.file: the age in days of the published lands.json, or null for none; o.waters: a waters.json to serve (none without), o.wage its age in days; o.net: {down, busy} for the stand-ins, changed as a test goes.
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
    if (kind === 'wfile') return o.waters ? json(200, {...o.waters, built: new Date(Date.now() - (o.wage || 1) * DAY).toISOString()}) : json(404, {});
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
// what's under a name, without the distance at its end; far has the distance alone
const MI = / · (under 1 mi|[\d,]+ mi)$/;
const of = (r, n) => { const x = r.find(x => x[0] === n); return x && x[1].replace(MI, ''); };
const far = x => (MI.exec(x[1]) || [])[1], miles = x => far(x) === 'under 1 mi' ? 0 : parseInt(far(x), 10);
// puts the middle of the map at c, with half the view's width and height in degrees
const move = (page, c, half) => page.evaluate(([c, half]) => { window.__map.c = c; window.__map.half = half; }, [c, half]);
const HOME = [-105.6, 40.4];
const hl = page => page.evaluate(() => (window.__map.src.hl.data || {features: []}).features.map(f => ({k: f.properties.k, g: f.geometry})));
const drawn = async (page, k) => { await page.waitForFunction(k => ((window.__map.src.hl.data || {}).features || []).some(f => f.properties.k === k), k); return hl(page); };
const fit = page => page.evaluate(() => window.__map.fits.at(-1));
const pick = (page, n) => page.evaluate(n => [...document.querySelectorAll('#results button')].find(b => b.querySelector('.rn').textContent === n).click(), n);
const cardOpen = page => page.$eval('#insp', e => !e.hidden);

(async () => {
  const {loadReelData} = await import(pathToFileURL(path.join(SITE, 'build', 'build.mjs')).href), RD = loadReelData(PAGE);
  FILE = {v: RD.V, ...await RD.lands(RD.io(async (url, init) => { const a = answer(url, init && init.body); return {ok: a.status === 200, status: a.status, json: async () => a.body, text: async () => JSON.stringify(a.body)}; }))};
  // CPW's waters as the weekly file, built with the page's RD.waters from the same stand-ins and the lands file, as the site's build does
  const ALL = {10: [...TURNED[10], ...LONG[10], ...GOAL[10]], 11: [...BLUE[11], ...TURNED[11], ...GOAL[11]]};
  const stub = extra => async (url, init) => { const a = answer(url, init && init.body, {extra}); return {ok: a.status === 200, status: a.status, json: async () => a.body, text: async () => JSON.stringify(a.body)}; };
  const {stats, note, ...WATERS} = {v: RD.V, ...await RD.waters(RD.io(stub(ALL)), {lands: RD.read.lands(FILE), waits: [0, 0]})};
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
  await test('"comanche" shows the wilderness and the grassland before CPW answers, then its waters join, nearest first', async () => {
    const go = net.hold('waters');
    await page.fill('#q', 'comanche');
    const r = await until(page, 'land rows', r => r.length > 1);
    ok(JSON.stringify(r) === JSON.stringify([['Comanche Peak Wilderness', 'Wilderness · Forest Service · 11 mi'], ['Comanche National Grassland', 'National grassland · Forest Service · 191 mi'], 'Searching CPW waters…']), JSON.stringify(r));
    go();
    const s = await until(page, 'waters', settled);
    ok(JSON.stringify(s.map(x => x[0])) === '["Comanche Peak Wilderness","Comanche Lake","Comanche National Grassland"]', JSON.stringify(s));
  });
  await test('names are found the ways people type them', async () => {
    for (const [v, want] of [['rmnp', ['Rocky Mountain National Park']], ['mt zirkel', ['Mount Zirkel Wilderness']], ['Mount Zirkel', ['Mount Zirkel Wilderness']], ['bents old fort', ["Bent's Old Fort National Historic Site"]],
      ['Bent’s Old Ft', ["Bent's Old Fort National Historic Site"]], ['state wildlife area', ['Forest Lakes SWA', 'Cline Ranch SWA', 'Rio Grande SWA', 'Lone Dome SWA', 'Lone Dome SWA']], ['cline ranch swa', ['Cline Ranch SWA']],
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
    ok(JSON.stringify(s) === JSON.stringify(['Comanche Peak Wilderness', 'Indian Peaks Wilderness', "Dick's Peak STL"]), JSON.stringify(s));
    // "lake" starts no name here, only later words of waters and land; "orse" is only ever inside a name
    const l = await search(page, 'lake'), t = l.map(x => x[0]);
    ok(l.length === 10 && l.every((x, i) => !i || miles(x) >= miles(l[i - 1])) && ['Comanche Lake', 'Barr Lake State Park', 'Forest Lakes SWA', 'Hack Lake Wilderness Study Area'].every(n => t.includes(n)), JSON.stringify(l));
    // a nearer name that only has the word comes after a farther one that starts with it
    const f = await search(page, 'forest');
    ok(JSON.stringify(f.map(x => x[0]).slice(0, 3)) === '["Forest Creek","Forest Lakes SWA","Forest Lake"]' && miles(f[3]) < miles(f[2]), JSON.stringify(f));
    const u = (await search(page, 'poudre'), await names(page));
    ok(JSON.stringify(u) === '["Cache la Poudre River","Cache La Poudre Wild and Scenic River"]', JSON.stringify(u));
    const w = (await search(page, 'orse'), await names(page));
    ok(JSON.stringify(w) === '["Horsetooth Reservoir","Horseshoe Lake"]', JSON.stringify(w));
  });
  await test('"rio grande" has 13 waters, a forest and a state wildlife area: all 15 show, nearest first', async () => {
    const r = await search(page, 'rio grande');
    ok(r.length === 15 && r.every(Array.isArray) && r.every((x, i) => !i || miles(x) >= miles(r[i - 1])) && r.at(-1)[0] === 'Rio Grande SWA' && r.some(x => x[0] === 'Rio Grande National Forest'), JSON.stringify(r));
  });
  await test('every row ends with its distance from the middle of the map, in whole miles', async () => {
    const r = await search(page, 'rawah');
    ok(r.length === 3 && far(r.find(x => x[0] === 'Rawah Wilderness')) === '21 mi' && r.every(x => MI.test(x[1])), JSON.stringify(r));
    // inside a land's box, though its name starts with something else
    ok((await search(page, 'rmnp'))[0][1] === 'National park · Park Service · under 1 mi', JSON.stringify(await rows(page)));
    // on the lake, off it, and along a stream rather than at one of its ends
    for (const [c, v, want] of [[[-105.165, 40.55], 'horsetooth', 'Lake · Larimer County · under 1 mi'], [[-105.165, 40.6], 'horsetooth', 'Lake · Larimer County · 3 mi'], [[-105.8, 40.95], 'forest creek', 'Stream · Larimer County · 3 mi']]) {
      await move(page, c);
      const w = await search(page, v);
      ok(w[0][1].replace(/ · (Partly )?Roosevelt National Forest/, '') === want, `${v}: ${JSON.stringify(w)}`);
    }
    await move(page, HOME);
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
    ok(await page.evaluate(() => document.activeElement.querySelector('.rn') && document.activeElement.querySelector('.rn').textContent) === 'Comanche National Grassland' && (await names(page)).indexOf('Comanche National Grassland') === 2, 'focus lost');
  });
  await test('CPW down: the land matches stay, with a line that says so; waters down with no land match says only that', async () => {
    net.down = {waters: true};
    const r = await search(page, 'comanche');
    ok(JSON.stringify(r.map(x => Array.isArray(x) ? x[0] : x)) === JSON.stringify(['Comanche Peak Wilderness', 'Comanche National Grassland', "The CPW waters search didn't answer."]), JSON.stringify(r));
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
    await page.evaluate(() => document.querySelector('[data-l="land"]').click());
    await page.waitForTimeout(150);
    ok(!A.errors.length, A.errors.join(' | '));
  });

  // ---------- nearest first, however many there are ----------
  const N = await open(browser, {net: {extra: BLUE}}), np = N.page;
  // the CPW name searches since the last look, as {layer, q}
  const asked = X => { const l = X.log.filter(x => x.kind === 'waters').map(x => ({layer: /\/(1[01])\/query/.exec(x.u)[1], q: new URL(x.u).searchParams})); return l.slice(X.seen || 0, (X.seen = l.length)); };
  const county = x => (/([A-Za-z ]+) County/.exec(x[1]) || [])[1].trim();
  // the whole name first, then the names that start with it; nearest first in each
  const tiers = (r, n) => { const k = r.filter(x => x[0] === n).length, w = r.slice(0, 30); return k > 1 && w.slice(0, k).every(x => x[0] === n) && w.every((x, i) => !i || i === k || miles(x) >= miles(w[i - 1])); };
  await test('"blue lake": the ones nearest the middle of the map come first, at Indian Peaks and at Durango', async () => {
    await move(np, [-105.65, 40.08]);
    const r = await search(np, 'blue lake');
    ok(JSON.stringify(r.slice(0, 2).map(x => [x[0], county(x), far(x)])) === '[["Blue Lake","Boulder","2 mi"],["Blue Lake","Larimer","13 mi"]]' && r.findIndex(x => x[0] === 'Blue Lake Upper') === r.filter(x => x[0] === 'Blue Lake').length, JSON.stringify(r.slice(0, 3)));
    ok(tiers(r, 'Blue Lake'), JSON.stringify(r));
    await move(np, [-107.88, 37.275]);
    const d = await search(np, 'blue lake');
    ok(d[0][0] === 'Blue Lake' && county(d[0]) === 'La Plata' && far(d[0]) === '11 mi' && county(d[1]) === 'Hinsdale', JSON.stringify(d.slice(0, 3)));
  });
  await test('CPW is asked for rough outlines with the names, in one request for each list', async () => {
    asked(N);
    await search(np, 'blue lake');
    const l = asked(N), q = l[0].q;
    ok(l.map(x => x.layer).sort().join() === '10,11' && q.get('returnGeometry') === 'true' && q.get('outSR') === '4326' && q.get('maxAllowableOffset') === '0.01' && q.get('geometryPrecision') === '3' && l.every(x => !x.q.has('geometry')), l.map(x => String(x.q)).join(' | '));
  });
  await test('30 of the 33 show, then a muted line that says so and how to narrow it', async () => {
    const r = await search(np, 'blue lake');
    ok(r.length === 31 && r.slice(0, 30).every(Array.isArray) && r[30] === 'Showing 30 of 33. Add a county or area, like "blue lake boulder" or "blue lake indian peaks".', JSON.stringify(r.slice(-2)));
    ok(await np.$eval('#results li:last-child', e => e.classList.contains('muted') && !e.querySelector('button')), 'muted');
    await np.screenshot({path: path.join(__dirname, 'lands-many.png')});
    ok(!(await search(np, 'blue lakes')).some(x => typeof x === 'string'), 'a line under a short list');
  });
  await test('the same distance: A to Z, then by county', async () => {
    const twins = {10: ['Weld', 'Adams'].map((COUNTYNAME, i) => ({p: {OBJECTID_1: 9000 + i, Search_Nam: 'Twin Creek', COUNTYNAME}, g: {type: 'LineString', coordinates: [[-105, 40], [-105, 40.1]]}}))};
    const B = await open(browser, {net: {extra: twins}});
    ok((await search(B.page, 'twin creek')).map(county).join() === 'Adams,Weld', JSON.stringify(await rows(B.page)));
    await move(B.page, [-105.8, 40.05]);
    const r = await search(B.page, 'arapaho');
    ok(JSON.stringify(r.map(x => [x[0], far(x)])) === '[["Arapaho National Forest","under 1 mi"],["Arapaho National Recreation Area","under 1 mi"]]', JSON.stringify(r));
    await B.ctx.close();
  });
  await test('more matches than CPW sends: the creeks near the middle of the map are asked for too, and come first', async () => {
    const B = await open(browser, {net: {extra: CREEKS}});
    await move(B.page, [-105.08, 40.58], [0.6, 0.4]);
    const r = await search(B.page, 'cre'), near = r.slice(0, 30).filter(x => /^Nearby/.test(x[0])), l = asked(B);
    ok(near.length === 5 && JSON.stringify(near.map(x => x[0])) === JSON.stringify(r.filter(x => /^Nearby/.test(x[0])).map(x => x[0])) && r[0][0] === 'Nearby Creek 1', JSON.stringify(r.slice(0, 8)));
    ok(r.length === 31 && r[30] === 'Showing 30 of more than 2,000. Add a county or area, like "blue lake boulder" or "blue lake indian peaks".', r[30]);
    // the view, 1.2 by 0.8 degrees, widened by half
    ok(l.length === 3 && l[2].layer === '10' && l[2].q.get('geometry') === '-105.98,39.98,-104.18,41.18' && l[2].q.get('where') === l.find(x => x.layer === '10').q.get('where'), l.map(x => `${x.layer} ${x.q.get('geometry')}`).join(' | '));
    await B.ctx.close();
  });
  await test('the same with much of the state in view: the box is halved until CPW sends all of it', async () => {
    const B = await open(browser, {net: {extra: CREEKS}});
    // widened by half it takes in all of Colorado, which was asked already; the first box asked still has over 2,000
    await move(B.page, [-105.08, 40.58], [4.5, 5]);
    const r = await search(B.page, 'cre'), boxes = asked(B).map(x => x.q.get('geometry')).filter(Boolean);
    ok(r[0][0] === 'Nearby Creek 1' && r.slice(0, 30).filter(x => /^Nearby/.test(x[0])).length === 5, JSON.stringify(r.slice(0, 6)));
    ok(boxes.length === 2 && boxes[0] === '-108.455,36.83,-101.705,44.33' && boxes[1] === '-106.7675,38.705,-103.3925,42.455', boxes.join(' | '));
    // when that second question fails, what CPW sent first is shown
    B.net.down = {waters: (layer, q) => q.has('geometry')};
    const s = await search(B.page, 'cree');
    ok(s.length === 31 && s.slice(0, 30).every(Array.isArray) && !B.errors.length, JSON.stringify(s.slice(0, 3)));
    await B.ctx.close();
  });

  // ---------- names CPW writes main name first: "Thompson River, Big" ----------
  const T = await open(browser, {net: {extra: TURNED}}), tp = T.page;
  const found = async v => (await search(tp, v), JSON.stringify(await names(tp)));
  await test('"big thompson" finds Thompson River, Big, shown the way people say it', async () => {
    ok(await found('big thompson') === '["Big Thompson River","North Fork Big Thompson River"]', JSON.stringify(await rows(tp)));
    ok(/^Stream · (.* · )?Larimer County$/.test(of(await rows(tp), 'Big Thompson River')), JSON.stringify(await rows(tp)));
    for (const v of ['north fork big thompson river', 'North Fork of the Big Thompson', 'north fork of big thompson']) ok(await found(v) === '["North Fork Big Thompson River"]', `${v}: ${JSON.stringify(await rows(tp))}`);
    ok(await found('thompson river, big') === '["Big Thompson River","North Fork Big Thompson River"]', 'typed as CPW writes it: ' + JSON.stringify(await rows(tp)));
    ok(JSON.parse(await found('thompson')).sort().join() === 'Big Thompson River,Little Thompson River,North Fork Big Thompson River', JSON.stringify(await rows(tp)));
  });
  await test('a name with every word typed, in another order, comes after, and "south boulder" is a name, not "south" in Boulder County', async () => {
    asked(T);
    for (const v of ['south boulder creek', 'south boulder']) ok(await found(v) === '["South Boulder Creek","South Fork Middle Boulder Creek"]', `${v}: ${JSON.stringify(await rows(tp))}`);
    ok(!asked(T).some(x => /COUNTYNAME/.test(x.q.get('where'))), 'asked for Boulder County');
  });
  await test('they are ranked by the name shown: Boulder Creek before a nearer South Boulder Creek', async () => {
    await move(tp, [-105.42, 39.95]);
    const r = await search(tp, 'boulder creek');
    await move(tp, HOME);
    ok(JSON.stringify(r.map(x => x[0])) === '["Boulder Creek","South Boulder Creek","South Fork Middle Boulder Creek"]' && miles(r[1]) < miles(r[0]), JSON.stringify(r));
  });
  await test('lakes: the number stays last, and a list of lakes stays as CPW writes it', async () => {
    for (const [v, want] of [['upper crater lake', 'Upper Crater Lake #1'], ['little mitchell', 'Little Mitchell Lake #1'], ['snare lakes', 'Snare Lakes: #3, #4, #5, & #6']]) ok(await found(v) === JSON.stringify([want]), `${v}: ${JSON.stringify(await rows(tp))}`);
  });
  await test('the Poudre is found, and shown, by its full name; by its short one it still comes before land that has it later', async () => {
    const POUDRE = ['Cache la Poudre River', 'South Fork Cache la Poudre River', 'North Fork Cache la Poudre River'], waters = async v => (await search(tp, v)).filter(x => /^(Stream|Lake) · /.test(x[1])).map(x => x[0]);
    for (const v of ['cache', 'cache la', 'cache la poudre', 'Cache La Poudre River', 'poudre river']) { const r = await waters(v); ok(r[0] === POUDRE[0] && r.slice().sort().join() === POUDRE.slice().sort().join(), `${v}: ${r}`); }
    for (const [v, want] of [['south fork of the poudre', POUDRE[1]], ['south poudre', POUDRE[1]], ['poudre river, south', POUDRE[1]], ['north fork poudre', POUDRE[2]], ['north fork of the cache la poudre', POUDRE[2]]]) ok((await waters(v)).join() === want, `${v}: ${await waters(v)}`);
    ok((await waters('cache la poudre larimer')).length === 3, 'narrowed: ' + JSON.stringify(await rows(tp)));
  });
  await test('Saint or St, Mount or Mt, Fort or Ft: typed either way, found either way', async () => {
    for (const v of ['saint vrain', 'st vrain', 'St. Vrain']) { const r = JSON.parse(await found(v)).filter(n => !/^\(/.test(n)); ok(['Saint Vrain Creek', 'North Saint Vrain Creek', 'St. Vrain State Park Coot Pond'].every(n => r.includes(n)) && r.indexOf('North Saint Vrain Creek') > r.indexOf('Saint Vrain Creek'), `${v}: ${r}`); }
    ok(!JSON.parse(await found('saint vrain')).includes('East Vrain Pond'), '"St Vrain" inside another word');
    for (const v of ['north st vrain', 'North St. Vrain Creek', 'north saint vrain']) ok(await found(v) === '["North Saint Vrain Creek"]', `${v}: ${JSON.stringify(await rows(tp))}`);
    for (const v of ['mount massive lake', 'mt. massive lake', 'mt massive lake']) ok(await found(v) === '["Mt Massive Lake Upper"]', `${v}: ${JSON.stringify(await rows(tp))}`);
    ok(await found('mt elbert') === '["Mount Elbert Forebay"]' && await found('fort collins') === '["Ft Collins Golf Course Pd"]', JSON.stringify(await rows(tp)));
    ok(await found('st vrain creek boulder') === '["Saint Vrain Creek","North Saint Vrain Creek"]', 'narrowed: ' + JSON.stringify(await rows(tp)));
  });
  await test('they can be narrowed to an area and picked like any other', async () => {
    ok(await found('big thompson rmnp') === '["Big Thompson River","North Fork Big Thompson River"]', JSON.stringify(await rows(tp)));
    ok(await found('south boulder creek boulder county') === '["South Boulder Creek","South Fork Middle Boulder Creek"]', JSON.stringify(await rows(tp)));
    await search(tp, 'big thompson');
    await pick(tp, 'Big Thompson River');
    await drawn(tp, 'stream');
    ok(await tp.inputValue('#q') === 'Big Thompson River' && (await fit(tp)).b.map(x => x.toFixed(3)).join() === '-105.620,40.360,-105.600,40.365' && !T.errors.length, JSON.stringify(await fit(tp)) + T.errors.join(' | '));
  });
  await T.ctx.close();

  // ---------- a water's name, then the county or public land it's in ----------
  const brief = r => JSON.stringify(r.map(x => Array.isArray(x) ? [x[0], x[1].replace(MI, '')] : x));
  const UPPER = '["Blue Lake Upper","Lake · Indian Peaks Wilderness · Boulder County"]', LOWER = '["Blue Lake","Lake · Indian Peaks Wilderness · Boulder County"]';
  await test('"blue lake boulder" gives the two in Boulder County, however the county is typed', async () => {
    await move(np, [-105.65, 40.08]);
    for (const v of ['blue lake boulder', 'Blue Lake Boulder County', 'blue lake, boulder']) {
      const r = await search(np, v);
      ok(r.length === 2 && r.every(x => county(x) === 'Boulder' && MI.test(x[1])) && r.map(x => x[0]).sort().join() === 'Blue Lake,Blue Lake Upper', `${v}: ${JSON.stringify(r)}`);
    }
    const w = asked(N).at(-1).q.get('where');
    ok(/LIKE '%BLUE LAKE%' .* AND UPPER\(COUNTYNAME\) IN \('BOULDER'\)$/.test(w), 'asked CPW for the county only: ' + w);
    ok((await search(np, 'blue lake clear creek')).map(county).join() === 'Clear Creek', JSON.stringify(await rows(np)));
  });
  await test('"blue lake" is a name, not "blue" in Lake County; "blue lake lake" is Blue Lake in Lake County', async () => {
    asked(N);
    ok((await search(np, 'blue lake')).length === 31 && !asked(N).some(x => /COUNTYNAME/.test(x.q.get('where'))), 'asked for Lake County');
    for (const v of ['blue lake lake', 'blue lake lake county']) ok((await search(np, v)).map(x => [x[0], county(x)]).join() === 'Blue Lake,Lake', `${v}: ${JSON.stringify(await rows(np))}`);
    // a land's own name can end in a county's, too
    ok((await search(np, 'north sterling state park')).map(x => x[0]).join() === 'North Sterling State Park', JSON.stringify(await rows(np)));
  });
  await test('"blue lake indian peaks" gives both, tagged with the wilderness from the start', async () => {
    const B = await open(browser, {net: {extra: BLUE}});
    await move(B.page, [-107, 39]);
    for (const v of ['blue lake indian peaks', 'blue lake indian peaks wilderness']) {
      const r = await search(B.page, v);
      ok(brief(r) === `[${LOWER},${UPPER}]` || brief(r) === `[${UPPER},${LOWER}]`, `${v}: ${JSON.stringify(r)}`);
    }
    const box = asked(B).filter(x => x.q.has('geometry'));
    ok(box.length === 4 && box.every(x => x.q.get('geometry') === '-105.8371,39.9284,-105.5423,40.1908' && /LIKE '%BLUE LAKE%' /.test(x.q.get('where')) && !/INDIAN/.test(x.q.get('where'))), box.map(x => String(x.q)).join(' | '));
    ok(!B.errors.length, B.errors.join(' | '));
    await B.ctx.close();
  });
  await test('"blue lake rmnp" gives the one in Rocky Mountain National Park, which its wilderness names', async () => {
    for (const v of ['blue lake rmnp', 'blue lake rocky mountain national park', 'blue lake rocky mountain']) {
      const r = await search(np, v);
      ok(brief(r) === '[["Blue Lake","Lake · Rocky Mountain National Park Wilderness · Larimer County"]]', `${v}: ${JSON.stringify(r)}`);
    }
  });
  await test('land that holds a water counts when its row names a more specific one; private land inside it does not', async () => {
    ok(brief(await search(np, 'forest lake roosevelt')) === '[["Forest Lake","Lake · Forest Lakes SWA · Larimer County"]]', JSON.stringify(await rows(np)));
    for (const v of ['half creek roosevelt nat', 'half creek roosevelt national forest']) ok(brief(await search(np, v)) === '[["Half Creek","Stream · Partly Roosevelt National Forest · Larimer County"]]', `${v}: ${JSON.stringify(await rows(np))}`);
    ok(brief(await search(np, 'inholding lake roosevelt')) === '["No waters or public land match that name."]', JSON.stringify(await rows(np)));
  });
  await test('the area can be typed in part: the start of its name, or of some of its words', async () => {
    await move(np, [-105.65, 40.08]);
    for (const v of ['blue lake in', 'blue lake ind', 'blue lake indian peak', 'blue lake indian peaks wild', 'blue lake ind pea', 'blue la ind']) {
      const r = await search(np, v);
      ok(brief(r) === `[${LOWER},${UPPER}]` || brief(r) === `[${UPPER},${LOWER}]`, `${v}: ${JSON.stringify(r)}`);
    }
    for (const v of ['blue lake rmn', 'blue lake rocky', 'blue lake rocky park']) ok(brief(await search(np, v)) === '[["Blue Lake","Lake · Rocky Mountain National Park Wilderness · Larimer County"]]', `${v}: ${JSON.stringify(await rows(np))}`);
    for (const [v, c] of [['blue lake bould', 'Boulder,Boulder'], ['blue lake boulder co', 'Boulder,Boulder'], ['blue lake clear c', 'Clear Creek']]) ok((await search(np, v)).map(county).join() === c, `${v}: ${JSON.stringify(await rows(np))}`);
    // not from the middle of a word, and not an area that isn't there
    for (const v of ['blue lake eaks', 'blue lake xyz', 'blue lake peaks ind']) ok(brief(await search(np, v)) === '["No waters or public land match that name."]', `${v}: ${JSON.stringify(await rows(np))}`);
  });
  await test('a part that fits several areas finds the waters in all of them, nearest first; an area typed in full is only that one', async () => {
    ok((await search(np, 'blue lake la')).map(county).join() === 'Larimer,Larimer,Lake,La Plata', JSON.stringify(await rows(np)));
    ok((await search(np, 'blue lake grand')).map(county).join() === 'Grand', JSON.stringify(await rows(np)));
  });
  await test('too many waters to look up the land of them all: the best 600 are, and the line says there can be more', async () => {
    const B = await open(browser, {net: {extra: CREEKS}});
    await move(B.page, [-106.5, 37.6]);
    const r = await search(B.page, 'southern rio');
    ok(r.length === 31 && r[30] === 'Showing 30 of at least 600. Type more of the name.' && r.slice(0, 30).every(x => / Rio Grande National Forest /.test(x[1])) && !B.errors.length, JSON.stringify([r[0], r.at(-1), B.errors]));
    await B.ctx.close();
  });
  await test('a long river with a short stretch in the park is in it, wherever its test points fall', async () => {
    const B = await open(browser, {net: {extra: LONG}});
    for (const n of ['Plains River', 'Loop River']) { const r = await search(B.page, `${n} rmnp`); ok(r.length === 1 && r[0][0] === n, `${n}: ${JSON.stringify(r)}`); }
    await B.ctx.close();
  });
  await test('typed on while the tags of "blue lake" are still coming, "indian peaks" waits for them', async () => {
    const B = await open(browser, {net: {extra: BLUE}}), go = B.net.hold('padus');
    await move(B.page, [-105.65, 40.08]);
    await search(B.page, 'blue lake');
    for (let i = 0; i < 50 && !B.count('padus'); i++) await B.page.waitForTimeout(40);
    await B.page.fill('#q', 'blue lake indian peaks');
    await B.page.waitForTimeout(700);
    ok((await rows(B.page)).join() === 'Searching CPW waters…' && B.count('padus') === 1, JSON.stringify(await rows(B.page)));
    go();
    const r = await until(B.page, 'both', settled);
    ok(r.length === 2 && r.every(x => / · Indian Peaks Wilderness · Boulder County · [12] mi$/.test(x[1])) && B.count('padus') === 1, JSON.stringify(r));
    await B.ctx.close();
  });
  await test('tags that come in late keep the distance of the list they land in', async () => {
    const B = await open(browser), go = B.net.hold('padus');
    await search(B.page, 'rawah');
    for (let i = 0; i < 50 && !B.count('padus'); i++) await B.page.waitForTimeout(40);
    await move(B.page, [-105.95, 40.69]);
    await search(B.page, 'rawah lake');
    go();
    const r = await until(B.page, 'tagged', r => / Rawah Wilderness /.test(r[0][1]));
    ok(r.every(x => x[1] === 'Lake · Rawah Wilderness · Larimer County · under 1 mi'), JSON.stringify(r));
    await B.ctx.close();
  });
  await test('the public land lookup down: waters in the land\'s box show, with a line that says they weren\'t checked', async () => {
    const B = await open(browser, {net: {extra: BLUE, down: {padus: true}}});
    const r = await search(B.page, 'blue lake indian peaks');
    ok(r.length === 3 && r[2] === "The public land lookup didn't answer, so some of these may be outside Indian Peaks Wilderness.", JSON.stringify(r));
    const w = await search(B.page, 'blue lake wild');
    ok(w.length > 3 && w.at(-1) === "The public land lookup didn't answer, so some of these may be outside the land you typed.", JSON.stringify(w));
    await B.ctx.close();
  });
  await test('one of CPW\'s lists down: a name is not read as an area on half an answer', async () => {
    net.down = {waters: layer => layer === '11'};
    const r = await search(page, 'bellaire larimer');
    net.down = {};
    ok(JSON.stringify(r) === `["The CPW waters search didn't answer."]`, JSON.stringify(r));
  });
  await test('too many in one county: the line asks for more of the name, not for another area', async () => {
    const B = await open(browser, {net: {extra: CREEKS}});
    const r = await search(B.page, 'northern moffat');
    ok(r.length === 31 && r[30] === 'Showing 30 of 300. Type more of the name.', JSON.stringify(r.slice(-2)));
    await B.ctx.close();
  });
  await test('no page errors in any of it', async () => ok(!N.errors.length && !A.errors.length, [...N.errors, ...A.errors].join(' | ')));
  await N.ctx.close();
  await A.ctx.close();

  // ---------- with CPW's waters as a weekly file ----------
  const F = await open(browser, {waters: WATERS, net: {extra: ALL}}), L = await open(browser, {net: {extra: ALL}}), fp = F.page;
  const ofKind = (X, k) => X.log.filter(x => x.kind === k).length;
  await test('waters.json: asked for once with the public land, when the box is first used; no CPW or PAD-US request while typing', async () => {
    await fp.waitForTimeout(300);
    ok(!F.log.length, 'asked before the box was used: ' + F.log.map(x => x.kind));
    await fp.focus('#q');
    for (const v of ['comanche', 'blue lake', 'blue lake boulder', 'blue lake indian peaks', 'half creek roosevelt', 'saint vrain', 'poudre', 'zzzz']) await search(fp, v);
    ok(ofKind(F, 'wfile') === 1 && ofKind(F, 'file') === 1 && !['waters', 'padus', 'cpwland', 'shapes'].some(k => ofKind(F, k)), JSON.stringify(F.log.map(x => x.kind)));
  });
  await test('waters.json: "comanche" and "mt zirkel" find the same as without it', async () => {
    await move(fp, HOME);
    ok(JSON.stringify((await search(fp, 'comanche')).map(x => x[0])) === '["Comanche Peak Wilderness","Comanche Lake","Comanche National Grassland"]', JSON.stringify(await rows(fp)));
    ok(JSON.stringify(await names((await search(fp, 'mt zirkel'), fp))) === '["Mount Zirkel Wilderness"]', JSON.stringify(await rows(fp)));
  });
  await test('waters.json: "blue lake" nearest first in each rank; Blue Lakes side by side are one row: Ouray\'s four, Summit\'s two and three of Huerfano\'s', async () => {
    await move(fp, [-105.65, 40.08]);
    const r = await search(fp, 'blue lake');
    ok(JSON.stringify(r.slice(0, 2).map(x => [x[0], county(x), far(x)])) === '[["Blue Lake","Boulder","2 mi"],["Blue Lake","Larimer","13 mi"]]' && tiers(r, 'Blue Lake'), JSON.stringify(r.slice(0, 3)));
    const n = c => r.filter(x => x[0] === 'Blue Lakes' && county(x) === c).length;
    ok(r.length === 33 - 3 - 2 - 1 && r.every(Array.isArray) && n('Ouray') === 1 && n('Huerfano') === 2 && n('Summit') === 1, JSON.stringify(r));
    ok(of(r, 'Blue Lake Upper') === 'Lake · Indian Peaks Wilderness · Boulder County', JSON.stringify(r));
  });
  await test('waters.json: more matches than CPW sends at once: the line counts every one', async () => {
    const {stats: _s, note: _n, ...BIG} = {v: RD.V, ...await RD.waters(RD.io(stub(CREEKS)), {lands: RD.read.lands(FILE), waits: [0, 0]})};
    const B = await open(browser, {waters: BIG, net: {extra: CREEKS}});
    const r = await search(B.page, 'southern creek');
    ok(r.length === 31 && r[30] === 'Showing 30 of 2,500. Add a county or area, like "blue lake boulder" or "blue lake indian peaks".' && B.count('waters') === 0, JSON.stringify(r.slice(-2)));
    const n = await search(B.page, 'northern moffat');
    ok(n.length === 31 && n[30] === 'Showing 30 of 300. Type more of the name.', JSON.stringify(n.slice(-2)));
    await B.ctx.close();
  });
  await test('waters.json: "blue lake boulder", "blue lake indian peaks" and "blue lake rmnp" narrow as they do without it', async () => {
    for (const v of ['blue lake boulder', 'Blue Lake Boulder County', 'blue lake bould']) ok(brief(await search(fp, v)) === `[${LOWER},${UPPER}]`, `${v}: ${JSON.stringify(await rows(fp))}`);
    for (const v of ['blue lake indian peaks', 'blue lake ind pea']) ok(brief(await search(fp, v)) === `[${LOWER},${UPPER}]`, `${v}: ${JSON.stringify(await rows(fp))}`);
    for (const v of ['blue lake rmnp', 'blue lake rocky']) ok(brief(await search(fp, v)) === '[["Blue Lake","Lake · Rocky Mountain National Park Wilderness · Larimer County"]]', `${v}: ${JSON.stringify(await rows(fp))}`);
    ok(brief(await search(fp, 'half creek roosevelt')) === '[["Half Creek","Stream · Partly Roosevelt National Forest · Larimer County"]]' && brief(await search(fp, 'inholding lake roosevelt')) === '["No waters or public land match that name."]', JSON.stringify(await rows(fp)));
  });
  await test('waters.json: Saint or St, and a lake number typed any way', async () => {
    await move(fp, HOME);
    for (const v of ['saint vrain', 'st vrain', 'St. Vrain']) { const r = (await names((await search(fp, v), fp))).filter(n => !/^\(/.test(n)); ok(['Saint Vrain Creek', 'North Saint Vrain Creek', 'St. Vrain State Park Coot Pond'].every(n => r.includes(n)) && r.indexOf('North Saint Vrain Creek') > r.indexOf('Saint Vrain Creek') && !r.includes('East Vrain Pond'), `${v}: ${r}`); }
    for (const v of ['rawah lake 1', 'rawah #1', 'Rawah Lake No. 1', 'rawah lake number 1']) ok((await names((await search(fp, v), fp)))[0] === 'Rawah Lake Number 1', `${v}: ${JSON.stringify(await rows(fp))}`);
    ok((await names((await search(fp, 'snow lake 2'), fp)))[0] === 'Snow Lake #2' && (await names((await search(fp, 'no name creek'), fp)))[0] === 'No Name Creek', JSON.stringify(await rows(fp)));
  });
  await test('waters.json and CPW give the same waters in the same order for "poudre", "blue lake", "blue lake boulder" and "saint vrain"', async () => {
    // merged duplicates aside: the same name in the same county once
    const waters = async (X, v) => [...new Set((await search(X.page, v)).filter(x => Array.isArray(x) && /^(Stream|Lake) · /.test(x[1])).map(x => `${x[0]} · ${county(x)}`))];
    for (const [c, vs] of [[HOME, ['poudre', 'saint vrain']], [[-105.65, 40.08], ['blue lake', 'blue lake boulder']]]) {
      await move(fp, c); await move(L.page, c);
      for (const v of vs) { const a = await waters(F, v), b = await waters(L, v); ok(a.length > 1 && JSON.stringify(a) === JSON.stringify(b), `${v}:\n${a.join(' | ')}\n${b.join(' | ')}`); }
    }
  });
  await test('waters.json: a lake in two counties is one row, and picking it draws both parts from the ids stored with it', async () => {
    await move(fp, HOME);
    const r = await search(fp, 'cheesman');
    ok(brief(r) === '[["Cheesman Lake","Lake · Douglas and Jefferson counties"]]', JSON.stringify(r));
    const live = await search(L.page, 'cheesman');
    ok(live.filter(Array.isArray).length === 2, JSON.stringify(live));
    await pick(fp, 'Cheesman Lake');
    const h = await drawn(fp, 'stream'), asked = F.log.filter(x => x.kind === 'shapes').map(x => new URLSearchParams(x.body).get('objectIds'));
    ok(h.filter(x => x.k === 'stream').length === 2 && JSON.stringify(asked) === '["9605,9606"]' && await fp.inputValue('#q') === 'Cheesman Lake', JSON.stringify({h: h.map(x => x.k), asked}));
    const b = (await fit(fp)).b.map(x => x.toFixed(2)).join();
    ok(b === '-105.31,39.16,-105.27,39.22', b);
  });
  await test('waters.json: the outline can\'t be had: the map fits the box stored with the water', async () => {
    F.net.down = {shapes: true, waters: true};
    await search(fp, 'far lake');
    await pick(fp, 'Far Lake');
    await fp.waitForTimeout(400);
    F.net.down = {};
    const b = (await fit(fp)).b;
    ok(b && b.every(Number.isFinite) && b[2] > b[0] && !F.errors.length, JSON.stringify(b) + F.errors.join(' | '));
  });
  await test('waters.json more than 15 days old: CPW is asked as before', async () => {
    const B = await open(browser, {waters: WATERS, wage: 16, net: {extra: ALL}});
    ok((await search(B.page, 'cheesman')).filter(Array.isArray).length === 2 && B.count('waters') > 0 && !B.errors.length, JSON.stringify(await rows(B.page)));
    await B.ctx.close();
  });
  await test('waters.json: no page errors', async () => ok(!F.errors.length && !L.errors.length, [...F.errors, ...L.errors].join(' | ')));
  await F.ctx.close(); await L.ctx.close();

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
        // not clientWidth: Chrome 159 leaves an input's padding out of it, and older ones count it
        const room = b.width - ['borderLeftWidth', 'borderRightWidth', 'paddingLeft', 'paddingRight'].reduce((t, k) => t + parseFloat(cs[k]), 0);
        return {text: q.placeholder, font: [...document.fonts].some(f => /Public Sans/.test(f.family) && f.status === 'loaded'), w, room, clip: {x: b.x + 4, y: b.y + 4, width: parseFloat(cs.paddingLeft) + w, height: b.height - 8}};
      });
      ok(m.text === 'Water, land, place or coordinates' && m.font && m.w > 100 && m.w <= m.room, `${phone || 'laptop'}: ${JSON.stringify(m)}`);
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
