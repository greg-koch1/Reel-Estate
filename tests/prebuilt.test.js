// Offline browser test of the prebuilt data files. The page as it was before them (fixtures/index-before.html) and the page now are
// opened against the same stand-in services (fixtures/services.js), the new page both without data files and with the files the build
// makes from those services. Every map source, five feature cards and the (i) notes must come out the same, and with the files the page
// must not ask the services for any statewide set. Files that are too old, from another format version or unreadable must be ignored.
// Since Rev 1 the spot card is cut down to land and weather, so the spot cards are compared between the new page with and without the
// files, not with the page from before. Runs in Colorado time, like the build.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {make, service} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const NEW = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
// the page before the data files is index.html at commit de5554a; it isn't kept in the repository, so make it from git history
const BEFORE = path.join(__dirname, 'fixtures', 'index-before.html');
if (!fs.existsSync(BEFORE)) {
  try { fs.writeFileSync(BEFORE, require('child_process').execFileSync('git', ['-C', SITE, 'show', 'de5554a:index.html'])); }
  catch (e) { console.log('SKIP prebuilt test: commit de5554a is not in this checkout (clone without --depth, or git fetch --unshallow)'); process.exit(0); }
}
const OLD = fs.readFileSync(BEFORE, 'utf8');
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
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const H = 36e5;
const LAYERS = ['gauges', 'wtemp', 'snotel', 'gold', 'cutt', 'ans', 'burn', 'closures', 'rec', 'spots'];
const SOURCES = ['gauges', 'snotel', 'rec', 'spots', 'gold', 'goldlake', 'burn', 'burnlbl', 'cuttpts', 'closures', 'ans', 'wash'];
const SETS = ['gauges', 'closures', 'spots', 'gold', 'snotel', 'rec', 'burns', 'cutt', 'ans'];
const SPOT_CARD = ['DOW_NAME', 'FA_NAME', 'PROP_NAME', 'ELEV_FT', 'STOCKED', 'OPP_FAMILY', 'OPP_RUSTIC', 'OPP_ICE', 'BOATING', 'SURVEY_URL', 'PROP_URL', 'COUNTYNAME', 'ACCESS_EASE', 'FISH_PRESSURE', 'HANDI_PIER', 'UNI_ID'];
// the spot cards (rows under a clicked spot), which Rev 1 cut down; the rest are feature cards
const SPOTS = ['bigSouth', 'platte'];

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
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.8, 40.62], z: 8}})));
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
  return {ctx, page, log};
}
// everything the map was given, with coordinates to a millionth of a degree and feature ids left out
const snapshot = page => page.evaluate(([SOURCES, SPOT_CARD]) => {
  const r6 = v => Array.isArray(v) ? v.map(r6) : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v;
  const sort = o => Object.fromEntries(Object.keys(o || {}).sort().map(k => [k, o[k]]));
  return Object.fromEntries(SOURCES.map(k => [k, JSON.stringify(((window.__map.src[k].data || {}).features || []).map(f => [f.geometry && f.geometry.type, r6(f.geometry && f.geometry.coordinates),
    k === 'spots' ? SPOT_CARD.map(x => f.properties[x]) : sort(f.properties)]))]));
}, [SOURCES, SPOT_CARD]);
async function layersOn(page) {
  await page.evaluate(L => { for (const k of L) { const cb = document.querySelector(`[data-l="${k}"]`); cb.checked = true; cb.dispatchEvent(new Event('change')); } }, LAYERS);
  // settle: the same snapshot three times in a row
  let last = '', same = 0;
  for (let i = 0; i < 60 && same < 3; i++) { await page.waitForTimeout(250); const s = JSON.stringify(await snapshot(page)); same = s === last ? same + 1 : 0; last = s; }
  return JSON.parse(last);
}
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());
const idle = page => page.waitForFunction(() => !/Checking|Looking for|Loading|Getting the forecast/.test(document.querySelector('#insp').innerText) && document.querySelector('#i-elev').textContent !== '…', null, {timeout: 15000});
async function spotCard(page, ll) {
  await page.evaluate(l => { window.__map.qrf = []; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: l}); }, ll);
  await idle(page);
  await page.waitForTimeout(300);
  return text(page, '#i-rows');
}
// a feature card: the first feature in a source that passes the test, clicked as if it were under the pointer
async function featCard(page, layer, src, pick, waitFor) {
  await page.evaluate(([layer, src, pick]) => {
    const f = window.__map.src[src].data.features.find(new Function('f', `return ${pick}`));
    window.__map.qrf = [{layer: {id: layer}, properties: f.properties, geometry: f.geometry}];
    window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1]}});
  }, [layer, src, pick]);
  if (waitFor) await page.waitForFunction(w => new RegExp(w).test(document.querySelector('#i-feat').innerText), waitFor, {timeout: 15000});
  await idle(page);
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__map.qrf = []; });
  return text(page, '#i-feat');
}
async function notes(page) {
  const out = {};
  for (const k of LAYERS) {
    await page.click(`button[aria-controls="about-${k}"]`, {force: true}).catch(() => page.evaluate(k => document.querySelector(`button[aria-controls="about-${k}"]`).click(), k));
    out[k] = await text(page, `#about-${k}`);
    await page.evaluate(k => document.querySelector(`button[aria-controls="about-${k}"]`).click(), k);
  }
  return out;
}
const rightNow = t => (/Right now: (.*?)(?:\n|Keep in mind|$)/.exec(t) || [])[1] || '';
// the seasonal closures' sentence came after the page before, and only the build can make them, so they are in seasonal.test.js
// since December 2026 a gauge counts as current for 6 hours, not a day; the fixtures' readings are all fresher or older than both
const noCopy = t => t.replace(/ TopoTrout updated its copy [^.]+\./g, '').replace('reported in the last day', 'reported in the last 6 hours')
  .replace(/ (?:\d+ waters? closed for the season today|Seasonal closures couldn't be loaded)\./, '');
// ages such as "14 min ago" depend on the second each run happens to start, so cards are compared without them
const noAge = t => t.replace(/\b\d+ (min|h) ago\b/g, '# ago');

async function tour(browser, opt, label) {
  const {ctx, page, log} = await open(browser, opt);
  const map = await layersOn(page);
  const svcAtLoad = {...log.svc};
  const cards = {
    bigSouth: await spotCard(page, {lng: -105.80445, lat: 40.62808}),
    platte: await spotCard(page, {lng: -105.3, lat: 39.3}),
    gaugeUsgs: await featCard(page, 'gauges', 'gauges', 'f.properties.fresh && f.geometry.coordinates[0] === -105.2242', 'NWS forecast'),
    gaugeDwr: await featCard(page, 'gauges', 'gauges', 'f.properties.fresh && f.geometry.coordinates[0] === -105.8569', 'Daily low and high'),
    snotel: await featCard(page, 'snotel', 'snotel', 'f.geometry.coordinates[1] === 40.53'),
    rec: await featCard(page, 'rec', 'rec', "f.properties.n === 'Big South Campground'"),
    spot: await featCard(page, 'spots', 'spots', "f.properties.UNI_ID === 4321")
  };
  const info = await notes(page);
  if (opt.shot) {
    // Conditions starts closed since the December 11 panel regroup, so open it before showing its gauge note
    if (await page.$eval('[data-grp="cond"]', s => s.classList.contains('shut'))) await page.click('[data-grp="cond"] .gx');
    await page.click('button[aria-controls="about-gauges"]');
    await page.$eval('#about-gauges', el => el.scrollIntoView());
    await page.screenshot({path: path.join(__dirname, opt.shot)});
  }
  await ctx.close();
  return {label, map, cards, info, log, svcAtLoad};
}
// the cards to compare: every card between two new pages, the feature cards only against the page from before
const compared = (a, b) => Object.keys(a.cards).filter(k => !(SPOTS.includes(k) && (a.label === 'before' || b.label === 'before')));

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const now = Date.now();
  const fresh = await buildData(now, 'fresh');
  const old = await tour(browser, {html: OLD}, 'before');
  const live = await tour(browser, {html: NEW}, 'live');
  const pre = await tour(browser, {html: NEW, data: fresh, shot: 'prebuilt-gauge-note.png'}, 'prebuilt');

  for (const [a, b] of [[old, live], [old, pre], [live, pre]]) {
    await test(`${b.label} vs ${a.label}: every map source is the same`, async () => {
      const diff = SOURCES.filter(k => a.map[k] !== b.map[k]);
      ok(!diff.length, diff.map(k => `${k}\n  ${a.label}: ${a.map[k].slice(0, 400)}\n  ${b.label}: ${b.map[k].slice(0, 400)}`).join('\n'));
      ok(JSON.parse(a.map.gauges).length === 9 && JSON.parse(a.map.closures).length === 6 && JSON.parse(a.map.rec).length === 4, 'fixtures loaded');
    });
    await test(`${b.label} vs ${a.label}: ${a.label === 'before' ? 'feature cards' : 'spot cards and feature cards'} read the same`, async () => {
      for (const k of compared(a, b)) ok(noAge(a.cards[k]) === noAge(b.cards[k]), `${k}\n--- ${a.label}\n${a.cards[k]}\n--- ${b.label}\n${b.cards[k]}`);
    });
    await test(`${b.label} vs ${a.label}: the (i) notes give the same counts`, async () => {
      for (const k of LAYERS) ok(rightNow(noCopy(a.info[k])) === rightNow(noCopy(b.info[k])), `${k}: ${rightNow(a.info[k])} | ${rightNow(b.info[k])}`);
    });
    await test(`${b.label}: no page errors`, async () => ok(!b.log.errors.length && !a.log.errors.length, [...a.log.errors, ...b.log.errors].join(' | ')));
  }
  await test('the cards show what the fixtures hold', async () => {
    const c = pre.cards;
    ok(/Cache la Poudre Riv at Mo of Cn, nr Ft Collins, CO\s+55 cfs/.test(c.gaugeUsgs) && /Normal for/.test(c.gaugeUsgs) && /▲ Rising 22% since this time yesterday \(45 → 55 cfs\)/.test(c.gaugeUsgs), c.gaugeUsgs);
    ok(/Water 40°F/.test(c.gaugeUsgs) && /NWS forecast: about 50 cfs by/.test(c.gaugeUsgs), c.gaugeUsgs);
    ok(/Joe Wright Creek below Chambers Lake\s+16 cfs/.test(c.gaugeDwr) && /▼ Falling 20%/.test(c.gaugeDwr) && /Water 37°F, 4\d min ago/.test(c.gaugeDwr) && /No long-term record to compare with/.test(c.gaugeDwr), c.gaugeDwr);
    ok(/Joe Wright\s+3\.5 in/.test(c.snotel) && /60% of median/.test(c.snotel), c.snotel);
    ok(/Big South Campground/.test(c.rec) && /season May 15–Oct 1/.test(c.rec), c.rec);
    ok(/Big South access/.test(c.spot) && /Access: moderate · Fishing pressure: low/.test(c.spot), c.spot);
    // the stand-in services don't answer the land maps, so the cut-down spot card says so and offers the forecast
    for (const k of SPOTS) ok(/^Land\s+The land status service did not answer\.\s+Weather\s+Get Forecast$/.test(c[k]), `${k}: ${c[k]}`);
  });
  await test('with the files, the page asks no service for a statewide set', async () => {
    ok(JSON.stringify(pre.log.data.slice(0, 3).sort()) === '["gauges","gold","spots"]', 'files read on open: ' + pre.log.data.join());
    ok(SETS.every(s => pre.log.data.includes(s)) && !pre.log.data.includes('flowstats') && !pre.log.data.includes('status'), pre.log.data.join());
    for (const s of ['snotel', 'rec', 'fire', 'cutt', 'spots', 'gold', 'closures', 'ans', 'nwps-list']) ok(!pre.log.svc[s], `${s}: ${pre.log.svc[s]}`);
    // only the gauge cards' own requests: the 7-day series, the gauge height and NOAA's forecast
    const statewide = pre.log.urls.filter(u => /latest-continuous\/items\?f=json&bbox|monitoring-locations|observationNormals|state_code=08|telemetrystation\/|telemetrytimeseriesraw/.test(decodeURIComponent(u)));
    ok(!statewide.length, statewide.join('\n'));
    ok(!Object.keys(pre.svcAtLoad).length, 'requests before any click: ' + JSON.stringify(pre.svcAtLoad));
    console.log(`   requests to services with every layer on, before any click: before ${Object.values(old.svcAtLoad).reduce((a, b) => a + b, 0)}, live ${Object.values(live.svcAtLoad).reduce((a, b) => a + b, 0)}, with files 0`);
  });
  await test('with the files, the (i) notes say how old each copy is and how often it is refreshed', async () => {
    ok(/TopoTrout updated its copy (just now|\d+ min ago)\./.test(pre.info.gauges) && /collects the latest readings about once an hour/.test(pre.info.gauges), pre.info.gauges);
    ok(/TopoTrout checks it about once an hour/.test(pre.info.closures) && /CPW last edited the list on October 30, 2026\. TopoTrout updated its copy/.test(pre.info.closures), pre.info.closures);
    for (const k of ['snotel', 'rec', 'spots', 'burn', 'ans']) ok(/TopoTrout updated its copy/.test(pre.info[k]) && /refreshes its copy (daily|every morning)/.test(pre.info[k]), `${k}: ${pre.info[k]}`);
    for (const k of LAYERS) ok(!/TopoTrout updated its copy/.test(live.info[k]), `live ${k} claims a copy`);
  });

  // copies the page must not use
  const stale = await buildData(now - 4 * H, 'stale');
  const r1 = await tour(browser, {html: NEW, data: stale}, 'gauges and closures 4 hours old');
  await test('gauges and closures over 3 hours old are skipped; the daily sets from the same run are used', async () => {
    ok(r1.map.gauges === old.map.gauges && r1.map.closures === old.map.closures, 'gauges or closures differ from live');
    ok(r1.svcAtLoad.usgs > 0 && r1.svcAtLoad.dwr > 0 && r1.svcAtLoad.closures > 0, JSON.stringify(r1.svcAtLoad));
    ok(!r1.svcAtLoad.snotel && !r1.svcAtLoad.spots && !r1.svcAtLoad.rec, JSON.stringify(r1.svcAtLoad));
    ok(/TopoTrout updated its copy 4 h ago\./.test(r1.info.snotel), r1.info.snotel);
  });
  const old3 = await buildData(now - 72 * H, 'old');
  const r2 = await tour(browser, {html: NEW, data: old3}, 'everything 3 days old');
  await test('daily sets over 50 hours old are skipped', async () => {
    for (const k of SOURCES) ok(r2.map[k] === old.map[k], k);
    ok(r2.svcAtLoad.snotel > 0 && r2.svcAtLoad.spots > 0 && r2.svcAtLoad.rec > 0, JSON.stringify(r2.svcAtLoad));
  });
  const r3 = await tour(browser, {html: NEW, data: fresh, tweak: (n, b) => n === 'gauges' ? '{"v":1,"built":' : b.replace('"v":1,', '"v":2,')}, 'unreadable or another version');
  await test('unreadable files and files from another format version are skipped', async () => {
    for (const k of SOURCES) ok(r3.map[k] === old.map[k], k);
    for (const k of Object.keys(live.cards)) ok(noAge(r3.cards[k]) === noAge(live.cards[k]), `${k}\n--- live\n${live.cards[k]}\n--- now\n${r3.cards[k]}`);
    ok(r3.svcAtLoad.usgs > 0 && r3.svcAtLoad.spots > 0, JSON.stringify(r3.svcAtLoad));
    ok(!r3.log.errors.length, r3.log.errors.join(' | '));
  });
  const day = await buildData(now - 30 * H, 'yesterday');
  const r4 = await tour(browser, {html: NEW, data: day, tweak: (n, b) => ['gauges', 'closures'].includes(n) ? fs.readFileSync(path.join(fresh, `${n}.json`), 'utf8') : b}, 'daily sets 30 hours old');
  await test('a daily set 30 hours old is still used, and its note gives the date', async () => {
    ok(!r4.svcAtLoad.snotel && !r4.svcAtLoad.rec, JSON.stringify(r4.svcAtLoad));
    const d = new Date(now - 30 * H).toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
    ok(r4.info.snotel.includes(`TopoTrout updated its copy on ${d}.`), r4.info.snotel);
  });

  await browser.close();
  for (const d of [fresh, stale, old3, day]) fs.rmSync(d, {recursive: true, force: true});
  process.exitCode = failures ? 1 : 0;
})();
