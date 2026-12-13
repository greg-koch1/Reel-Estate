// Replays real gauge cards offline: the page opens with the gauges file the live site published and, for the gauges the audit
// sampled, exactly what their cards asked USGS, DWR and NOAA for at that moment (audit/results/replay.json). The clock is set to
// the audit's time. Each card must show what the published file and those answers hold: flow, class, percentile and median, water
// temperature, change since yesterday, gage height, the daily lows and highs worked out here from the raw readings, and the NWS
// forecast. Needs the audit results: AUDIT (default audit/results in the repository).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const AUDIT = process.env.AUDIT || path.join(SITE, 'audit', 'results');
// the audit results live on the gauge-audit branch, not on main
if (!fs.existsSync(path.join(AUDIT, 'replay.json'))) { console.log(`SKIP gauge-cards test: no audit results at ${AUDIT} (check out the gauge-audit branch's audit/results and set AUDIT)`); process.exit(0); }
const PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const FILE = JSON.parse(fs.readFileSync(path.join(AUDIT, 'live', 'gauges.json'), 'utf8'));
const REPLAY = JSON.parse(fs.readFileSync(path.join(AUDIT, 'replay.json'), 'utf8'));
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.qrf = []; this.style = o.style;
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty() {} setPaintProperty() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z; }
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
const rows = t => t.r.map(r => Object.fromEntries(t.k.map((k, i) => [k, r[i]])));
const G = rows(FILE.gauges);
// number formats as the page writes them
const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', {maximumFractionDigits: d, minimumFractionDigits: d});
const fmtFlow = v => fmt(v, v < 10 ? 1 : 0);
const FLOWTXT = {mlow: 'Much below normal', low: 'Below normal', norm: 'Normal', high: 'Above normal', mhigh: 'Much above normal'};
const dayKey = ms => new Date(ms).toLocaleDateString('en-US', {timeZone: 'America/Denver', weekday: 'short', month: 'short', day: 'numeric'}).replace(',', '');
// Colorado clock time without an offset (DWR's hourly series), worked out here
function denverLocal(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(s), base = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const off = ms => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'}).formatToParts(new Date(ms)).map(x => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ms / 6e4) * 6e4; };
  let t = base - off(base + 7 * 36e5); t = base - off(t); return t;
}

async function open(browser) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, timezoneId: 'America/Denver'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.8, 40.62], z: 8}})));
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date(REPLAY.now));
  const log = {errors: [], asked: []};
  page.on('pageerror', e => log.errors.push(String(e)));
  const byId = new Map(REPLAY.gauges.map(g => [g.id, g]));
  const json = (route, body, status = 200) => route.fulfill({status, contentType: 'application/json', body: JSON.stringify(body)});
  await page.route('**/*', async route => {
    const u = decodeURIComponent(route.request().url());
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (/reel\.test\/data\/gauges\.json/.test(u)) return json(route, FILE);
    let m;
    if ((m = /continuous\/items\?f=json&monitoring_location_id=(USGS-\d+)&parameter_code=00060/.exec(u)) && byId.has(m[1])) { log.asked.push(u); return json(route, byId.get(m[1]).series); }
    if ((m = /latest-continuous\/items\?f=json&monitoring_location_id=(USGS-\d+)/.exec(u)) && byId.has(m[1])) return json(route, byId.get(m[1]).latest);
    if ((m = /telemetrytimeserieshour\/\?format=json&abbrev=([^&]+)&parameter=DISCHRG/.exec(u)) && byId.has(m[1])) { log.asked.push(u); return json(route, byId.get(m[1]).series); }
    if ((m = /nwps\/v1\/gauges\/(\w+)\/stageflow\/forecast/.exec(u))) { for (const g of REPLAY.gauges) if (g.forecasts[m[1]]) return json(route, g.forecasts[m[1]]); }
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 100);
  return {ctx, page, log};
}
const text = (page, sel) => page.$eval(sel, el => el.innerText.replace(/[ \t]+/g, ' ').trim());

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const {ctx, page, log} = await open(browser);
  await test('the map draws every gauge in the published file, with its flow label and color', async () => {
    const f = await page.evaluate(() => window.__map.src.gauges.data.features.map(x => x.properties));
    ok(f.length === G.length, `${f.length} drawn, ${G.length} in the file`);
    const COL = {mlow: '#b2182b', low: '#f08c00', norm: '#2f9e44', high: '#22b8cf', mhigh: '#1c3f94'};
    // a reading counts as current for 6 hours (since December 2026), so one current in the file can be gray at replay time
    const now = +new Date(REPLAY.now);
    for (let i = 0; i < G.length; i++) {
      const p = f[i], g = Object.assign({}, G[i]);
      g.ok = g.ok && now - g.t < 6 * 36e5;
      ok(p.lbl === (g.ok ? `${fmtFlow(g.v)} cfs` : ''), `${g.id}: label ${p.lbl}`);
      ok(p.c === (g.ok ? (COL[g.pc] || '#5c6f7b') : '#a8b1b5'), `${g.id}: color ${p.c} for class ${g.pc}`);
      ok((p.tt || null) === (g.tf != null ? `${g.tf}°F` : null), `${g.id}: temperature label ${p.tt}`);
      ok((p.tr || null) === (g.ok && g.tr === 'up' ? 'tr-up' : g.ok && g.tr === 'down' ? 'tr-dn' : null), `${g.id}: trend ${p.tr}`);
    }
  });
  for (const r of REPLAY.gauges) {
    const i = G.findIndex(g => g.id === r.id), g = G[i];
    await test(`${r.src} ${r.id} ${g.name}: the card matches the file and the raw readings`, async () => {
      await page.evaluate(([i, ll]) => { window.__map.qrf = [{layer: {id: 'gauges'}, properties: {i}, geometry: {type: 'Point', coordinates: ll}}]; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: ll[0], lat: ll[1]}}); }, [i, [g.lng, g.lat]]);
      await page.waitForFunction(() => !/Loading the last 7 days/.test(document.querySelector('#i-feat').innerText), null, {timeout: 15000});
      await page.waitForTimeout(300);
      const t = await text(page, '#i-feat');
      ok(t.startsWith(g.name), 'name: ' + t.slice(0, 80));
      ok(t.includes(`${fmtFlow(g.v)} cfs`), 'flow');
      if (g.pc) {
        ok(t.includes(FLOWTXT[g.pc]), 'class');
        ok(t.includes(`median ${fmtFlow(g.med)} cfs (running ${fmt(g.v / g.med * 100)}% of it)`), 'median: ' + t);
        if (g.nyr) ok(t.includes(`${fmt(g.nyr)} years of record`), 'years');
      }
      if (g.tf != null) ok(t.includes(`Water ${g.tf}°F`), 'temperature');
      if (g.v24 != null) {
        const word = g.tr === 'up' ? '▲ Rising' : g.tr === 'down' ? '▼ Falling' : 'Steady';
        ok(t.includes(word) && t.includes(`(${fmtFlow(g.v24)} → ${fmtFlow(g.v)} cfs)`), 'trend: ' + t);
      }
      // the 7-day table, worked out here: hourly means of the raw readings, then each Colorado day's low and high
      const raw = r.src === 'USGS' ? (r.series.features || []).map(f => [Date.parse(f.properties.time), parseFloat(f.properties.value)])
        : (r.series.ResultList || []).map(x => [denverLocal(x.measDate), x.measValue == null ? NaN : Number(x.measValue)]);
      const from = REPLAY.now - 7 * 864e5, hours = new Map();
      for (const [tt, v] of raw) { if (!Number.isFinite(tt) || !Number.isFinite(v) || v < 0 || tt < from - 36e5) continue; const k = Math.floor(tt / 36e5), o = hours.get(k) || [0, 0]; o[0] += v; o[1]++; hours.set(k, o); }
      const days = new Map();
      for (const [k, [s, n]] of [...hours].sort((a, b) => a[0] - b[0])) { const tt = k * 36e5 + 18e5, v = s / n, key = dayKey(tt), o = days.get(key) || {lo: v, hi: v}; o.lo = Math.min(o.lo, v); o.hi = Math.max(o.hi, v); days.set(key, o); }
      const table = await page.$$eval('#i-feat .ftable tbody tr', trs => trs.map(tr => [...tr.children].map(td => td.textContent)));
      const obsRows = table.filter(x => !/forecast/.test(x[0]));
      ok(obsRows.length === days.size, `${obsRows.length} table days, ${days.size} worked out`);
      for (const [d, lo, hi] of obsRows) { const o = days.get(d); ok(o && lo === fmtFlow(o.lo) && hi === fmtFlow(o.hi), `${d}: card ${lo}–${hi}, raw ${o && fmtFlow(o.lo)}–${o && fmtFlow(o.hi)}`); }
      // gage height from USGS's latest readings
      if (r.src === 'USGS') {
        const gh = (r.latest.features || []).map(f => f.properties).filter(p => p.parameter_code === '00065').sort((a, b) => Date.parse(b.time) - Date.parse(a.time))[0];
        if (gh && REPLAY.now - Date.parse(gh.time) < 1728e5) ok(t.includes(`gage height ${fmt(parseFloat(gh.value), 2)} ft`), 'gage height ' + gh.value);
      }
      // the NWS forecast line: the forecast's last value in cfs
      const fcs = Object.values(r.forecasts).filter(Boolean);
      if (/NWS forecast/.test(t) && /about [\d,.]+ cfs by/.test(t)) {
        const ends = fcs.map(j => { const mult = String(j.secondaryUnits).toLowerCase() === 'kcfs' ? 1000 : 1; const pts = (j.data || []).filter(p => Date.parse(p.validTime) > REPLAY.now - 36e5); return pts.length ? fmtFlow(Number(pts[pts.length - 1].secondary) * mult) : null; });
        ok(ends.some(e => e && t.includes(`about ${e} cfs by`)), `forecast end: card "${(/about [\d,.]+ cfs by [^,(]+/.exec(t) || [])[0]}", NOAA ${ends.join(' / ')}`);
      }
      await page.screenshot({path: path.join(__dirname, `card-${r.id}.png`), clip: {x: 920, y: 0, width: 360, height: 900}});
    });
  }
  await test('no page errors', async () => ok(!log.errors.length, log.errors.join(' | ')));
  await ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
