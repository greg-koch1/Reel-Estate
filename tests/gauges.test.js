// Offline test of the gauge fixes that came out of the December 6, 2026 gauge audit, against stand-in services with the cases the
// real feeds showed: DWR's "Stream Gage" list also holds reservoir storage, water levels and blank parameters; some stations are listed
// twice or report flow as DISCHRG1-3; DWR flags readings affected by ice or equipment problems but still gives a number; DWR's USGS
// number field sometimes holds other codes; USGS marks some readings estimated; dry channels have runs of zero percentiles. Also checks
// that DWR's clock times are read as Colorado time whatever the computer's time zone, and what the page's gauge cards say. Since
// December 12, 2026 a recent flagged reading that carries a flow shows that number on its card, gray and marked unreliable.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {execFileSync} = require('child_process');
const {make, denIso, denLocal} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }
const M = 6e4, H = 36e5, DAY = 864e5;

// the stand-in services, plus the edge cases
function edge(now) {
  const base = make(now), at = ago => Math.floor((now - ago) / M) * M;
  const row = (abbrev, name, extra) => Object.assign({abbrev, stationName: name, stationType: 'Stream Gage', waterSource: 'SOME CREEK', usgsStationId: null, latitude: 40.0 + Math.random() / 10, longitude: -105.5,
    measValue: 1, measDateTime: denIso(at(15 * M)), stage: null, parameter: 'DISCHRG', units: 'CFS', flagA: 'O', flagB: null, moreInformation: `https://dwr.state.co.us/Tools/Stations/${abbrev}`}, extra);
  const EXTRA = [
    row('LEVRESCO', 'LEGGETT-VALMONT RESERVOIR', {parameter: 'STORAGE', units: 'AF', measValue: 8450}),
    row('0107473A', 'LSP-044  DSS08BLZ', {parameter: 'WLEVEL', units: 'FT', measValue: 16.3}),
    row('NULLPRCO', 'SOMETHING WITH NO PARAMETER', {parameter: null, units: null, measValue: 5}),
    row('HOMOUTCO', 'HOMESTAKE RESERVOIR (OUTFLOW)', {measValue: 1.06}),
    row('HOMOUTCO', 'HOMESTAKE RESERVOIR (OUTFLOW)', {parameter: 'DISCHRG2', measValue: 1.02}),
    row('CHERESCO', 'CHEESMAN RESERVOIR', {measValue: 0}),
    row('CHERESCO', 'CHEESMAN RESERVOIR', {measValue: 0}),
    row('BTABCMCO', 'BIG THOMPSON RIVER ABOVE CANYON MOUTH AT CEDAR COVE, CO', {parameter: 'DISCHRG2', measValue: 31.2}),
    row('BOCOROCO', 'BOULDER CREEK NEAR ORODELL, CO', {measValue: 11.6, flagB: 'Ice', stage: 3.03}),
    row('GUNREDCO', 'GUNNISON RIVER BELOW REDLANDS DIVERSION DAM', {measValue: 185, flagB: 'Eqp'}),
    row('BKWTERCO', 'BACKWATER CREEK AT THE CONFLUENCE', {measValue: 42, flagB: 'Bkw'}),
    // flagged ice, but 8 hours old: an old reading, not a current unreliable one
    row('ICEOLDCO', 'OLD ICE CREEK', {measValue: 7.5, flagB: 'Ice', measDateTime: denIso(at(8 * H))}),
    row('JUNKIDCO', 'CREEK WITH A CODE IN THE USGS FIELD', {measValue: 4.2, usgsStationId: '22C'}),
    // off for the winter: DWR sends the row with no value
    row('SSNOFFCO', 'CREEK OFF FOR THE SEASON', {measValue: null, flagB: 'Ssn'})
  ];
  // USGS: Big Thompson at Loveland estimated, a site whose reading is marked ice, and two dry channels with zero percentiles
  const SITES = {
    'USGS-09999990': {ll: [-106.0, 40.0], v: '5.0', q: ['ICE']},
    'USGS-07137000': {ll: [-102.05, 38.0], v: '0.00', q: null, p: [[5, 0], [10, 0], [25, 0], [50, 0], [75, 0], [90, 5], [95, 24]], n: 35},
    'USGS-06751150': {ll: [-105.6, 40.85], v: '0.00', q: null, p: [[5, 0], [10, 0], [20, 0.07], [25, 0.21], [50, 3.2], [75, 9.4], [90, 40], [95, 50]], n: 28},
    // short records: USGS gives only the quartiles for a few years, and no 90th for some ten-year records
    'USGS-09031600': {ll: [-105.8, 39.9], v: '4.35', q: null, p: [[25, 5.12], [50, 6.15], [75, 7.08]], n: 6},
    'USGS-09352800': {ll: [-107.5, 37.5], v: '151', q: null, p: [[25, 26.45], [50, 38.65], [75, 57.675]], n: 5},
    'USGS-09999991': {ll: [-106.5, 39.5], v: '30', q: null, p: [[10, 8], [25, 10], [50, 14], [75, 20]], n: 12},
    'USGS-09999992': {ll: [-106.6, 39.6], v: '3', q: null, p: [[10, 8], [25, 10], [50, 14], [75, 20]], n: 12},
    // what USGS's API sends: no value with ICE, the word EQUIP, and a zero-flow reading
    'USGS-09999993': {ll: [-106.1, 40.1], v: null, q: ['ICE']},
    'USGS-09999995': {ll: [-106.3, 40.3], v: '12', q: ['EQUIP']},
    'USGS-09999994': {ll: [-106.2, 40.2], v: '0.00', q: ['ZEROFLOW']}
  };
  const feat = (id, s) => ({type: 'Feature', geometry: {type: 'Point', coordinates: s.ll}, properties: {monitoring_location_id: id, parameter_code: '00060', time: new Date(at(20 * M)).toISOString(), value: s.v, qualifier: s.q}});
  return (url, body) => {
    const u = decodeURIComponent(url);
    if (/telemetrystations\/telemetrystation\//.test(u)) { const a = base(url); return {status: a.status, body: {ResultCount: a.body.ResultList.length + EXTRA.length, ResultList: [...a.body.ResultList, ...EXTRA]}}; }
    if (/telemetrytimeseriesraw/.test(u) && /parameter=[^&]*DISCHRG/.test(u)) {
      const a = base(url), list = a.status === 200 ? a.body.ResultList.slice() : [], abbrevs = /abbrev=([^&]+)/.exec(u)[1].split(','), pars = /parameter=([^&]+)/.exec(u)[1].split(',');
      // Big Thompson above the canyon mouth reports flow as DISCHRG2: 25 cfs a day earlier; a DISCHRG reading at the same time must be ignored
      if (abbrevs.includes('BTABCMCO') && pars.includes('DISCHRG2')) list.push({abbrev: 'BTABCMCO', parameter: 'DISCHRG2', measDateTime: denLocal(at(15 * M) - DAY), measValue: 25, measUnit: 'cfs'});
      if (abbrevs.includes('BTABCMCO')) list.push({abbrev: 'BTABCMCO', parameter: 'DISCHRG', measDateTime: denLocal(at(15 * M) - DAY), measValue: 999, measUnit: 'cfs'});
      // the ice-flagged gauge had a reading a day earlier too: it must still get no trend
      if (abbrevs.includes('BOCOROCO')) list.push({abbrev: 'BOCOROCO', parameter: 'DISCHRG', measDateTime: denLocal(at(15 * M) - DAY), measValue: 6, measUnit: 'cfs'});
      return list.length ? {status: 200, body: {ResultCount: list.length, ResultList: list}} : {status: 404, body: {}};
    }
    if (/latest-continuous\/items/.test(u) && /parameter_code=00060/.test(u) && !/monitoring_location_id=/.test(u)) {
      const a = base(url);
      for (const f of a.body.features) if (f.properties.monitoring_location_id === 'USGS-06741510') f.properties.qualifier = ['ESTIMATED'];
      for (const [id, s] of Object.entries(SITES)) a.body.features.push(feat(id, s));
      return a;
    }
    let m;
    const NAMES = {'USGS-09999990': 'SOME RIVER ABOVE ICE, CO', 'USGS-07137000': 'FRONTIER DITCH NR COOLIDGE, KS', 'USGS-06751150': 'N FK CACHE LA POUDRE R BLW HALLIGAN RES NR VA DALE',
      'USGS-09031600': 'VASQUEZ DIVERSION 3 NR WINTER PARK, CO', 'USGS-09352800': 'LOS PINOS R ABV VALLECITO RES NR BAYFIELD, CO', 'USGS-09999991': 'TEN YEAR CREEK HIGH, CO', 'USGS-09999992': 'TEN YEAR CREEK LOW, CO',
      'USGS-09999993': 'ICY RIVER NR NOWHERE, CO', 'USGS-09999995': 'BROKEN GAGE CREEK, CO', 'USGS-09999994': 'DRY DITCH, CO'};
    if ((m = /monitoring-locations\/items\/(USGS-\d+)/.exec(u)) && SITES[m[1]]) return {status: 200, body: {type: 'Feature', id: m[1], properties: {monitoring_location_name: NAMES[m[1]]}}};
    if (/monitoring-locations\/items\?/.test(u)) { const a = base(url); for (const id of Object.keys(SITES)) if (u.includes(id)) a.body.features.push({type: 'Feature', id, properties: {monitoring_location_name: NAMES[id]}}); return a; }
    if ((m = /latest-continuous\/items\?f=json&monitoring_location_id=(USGS-\d+)/.exec(u)) && SITES[m[1]]) return {status: 200, body: {type: 'FeatureCollection', features: []}};
    if ((m = /continuous\/items\?f=json&monitoring_location_id=(USGS-\d+)/.exec(u)) && SITES[m[1]]) {
      const pts = [];
      for (let t = at(7 * DAY); t <= at(20 * M); t += H) pts.push({type: 'Feature', geometry: null, properties: {time: new Date(t).toISOString(), value: SITES[m[1]].v}});
      return {status: 200, body: {type: 'FeatureCollection', features: pts}};
    }
    if (/statistics\/v0\/observationNormals/.test(u)) {
      const a = base(url), ids = [...u.matchAll(/monitoring_location_id=(USGS-\d+)/g)].map(x => x[1]), mmdd = /start_date=(\d\d-\d\d)/.exec(u)[1];
      if (!/next_token/.test(u)) for (const id of ids) if (SITES[id] && SITES[id].p) a.body.features.push({type: 'Feature', id, properties: {monitoring_location_id: id, data: [{parameter_code: '00060', values: [{computation: 'percentile', time_of_year_type: 'day_of_year', time_of_year: mmdd, percentiles: SITES[id].p.map(x => String(x[0])), values: SITES[id].p.map(x => String(x[1])), sample_count: SITES[id].n}]}]}});
      return a;
    }
    return base(url, body);
  };
}
function fakeFetch(respond) {
  return async (url, init) => {
    const a = respond(url, init && init.body), r = a || {status: 404, body: {}}, buf = r.bin ? Buffer.from(r.bin) : Buffer.from(JSON.stringify(r.body));
    return {ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
}

(async () => {
  const {loadReelData, run} = await import(path.join(SITE, 'build', 'build.mjs'));
  const RD = loadReelData(HTML);
  const NOW = Date.now();
  const d = await RD.gauges(RD.io(fakeFetch(edge(NOW))), {now: NOW});
  const G = RD.read.gauges(JSON.parse(JSON.stringify(d))), by = id => G.filter(g => g.id === id);

  await test('DWR: reservoir storage, water levels and rows with no parameter are left out', async () => {
    for (const id of ['LEVRESCO', '0107473A', 'NULLPRCO']) ok(!by(id).length, `${id} still listed: ${JSON.stringify(by(id))}`);
  });
  await test('DWR: a station listed twice is one gauge, DISCHRG first', async () => {
    ok(by('HOMOUTCO').length === 1 && by('HOMOUTCO')[0].v === 1.06 && !by('HOMOUTCO')[0].par, JSON.stringify(by('HOMOUTCO')));
    ok(by('CHERESCO').length === 1, JSON.stringify(by('CHERESCO')));
  });
  await test('DWR: a station reporting flow as DISCHRG2 keeps it, and its trend uses DISCHRG2', async () => {
    const [g] = by('BTABCMCO');
    ok(g && g.ok && g.v === 31.2 && g.par === 'DISCHRG2', JSON.stringify(g));
    ok(g.v24 === 25 && g.tr === 'up', `trend from ${g.v24}, ${g.tr}`);
  });
  await test('DWR: readings flagged ice or equipment are not shown as current, and keep the flag', async () => {
    const [ice] = by('BOCOROCO'), [eqp] = by('GUNREDCO');
    ok(ice && !ice.ok && ice.v === 11.6 && ice.q === 'Ice', JSON.stringify(ice));
    ok(eqp && !eqp.ok && eqp.q === 'Eqp', JSON.stringify(eqp));
    ok(!(ice.tr === 'up' || ice.tr === 'down') && !ice.pc, 'flagged gauges get no trend or class: ' + JSON.stringify(ice));
  });
  await test("DWR: a code that isn't a USGS number isn't used as one", async () => {
    const [g] = by('JUNKIDCO');
    ok(g && g.ok && g.usgs === '' && !g.sid && !g.nost, JSON.stringify(g));
  });
  await test('DWR: the base stations still come through as before', async () => {
    const jw = by('JWCCHACO')[0];
    ok(jw && jw.ok && jw.v === 16 && jw.tf === 37 && jw.v24 === 20 && jw.tr === 'down' && !jw.par && !jw.q, JSON.stringify(jw));
    ok(!by('CLAFTCCO').length && !by('DIVERT01').length, 'a DWR twin of a reporting USGS gauge, and a diversion, left out');
    ok(Math.abs(jw.tt0 - Math.floor((NOW - 40 * M) / M) * M) < 1, 'DWR water temperature time read as Colorado time');
  });
  await test('USGS: an estimated reading is shown and says so; a reading marked ice is not shown as current', async () => {
    const [est] = by('USGS-06741510'), [ice] = by('USGS-09999990');
    ok(est && est.ok && est.q === 'ESTIMATED' && est.v === 30, JSON.stringify(est));
    ok(ice && !ice.ok && ice.q === 'ICE', JSON.stringify(ice));
  });
  await test("qualifiers: USGS's API words count as well as the short codes; estimated and zero flow are still shown", async () => {
    const Q = RD.util.QBAD;
    for (const x of ['ICE', 'Ice', 'EQUIP', 'Eqp', 'BACKWATER', 'Bkw', 'SEASONAL', 'Ssn', 'DISCONTINUED', 'Dis', 'RATINGDEV', 'Rat', 'MAINT', 'Mnt', 'FLOOD', 'Fld', 'Tst', '***']) ok(Q.test(x), `${x} should hold back the flow`);
    for (const x of ['ESTIMATED', 'e', 'ZEROFLOW', 'Zfl', 'DRY', 'Dry', 'P', 'A', 'O']) ok(!Q.test(x), `${x} should not hold back the flow`);
    const [eq] = by('USGS-09999995'), [zf] = by('USGS-09999994'), [ice] = by('USGS-09999993'), [ssn] = by('SSNOFFCO');
    ok(eq && !eq.ok && eq.q === 'EQUIP', `EQUIP: ${JSON.stringify(eq)}`);
    ok(zf && zf.ok && zf.v === 0 && zf.q === 'ZEROFLOW', `ZEROFLOW: ${JSON.stringify(zf)}`);
    ok(ice && !ice.ok && ice.v == null && ice.q === 'ICE', `ICE with no value: ${JSON.stringify(ice)}`);
    ok(ssn && !ssn.ok && ssn.v == null && ssn.q === 'Ssn', `a DWR row with no value has no flow, not 0: ${JSON.stringify(ssn)}`);
  });
  await test('normal flows: a run of zero percentiles reads as its middle, and the class follows USGS boundaries', async () => {
    const [dry] = by('USGS-07137000'), [low] = by('USGS-06751150');
    ok(dry.pct === 40 && dry.pc === 'norm' && dry.pa === 5 && dry.pb === 75, `dry ditch: ${JSON.stringify(dry)}`);
    ok(low.pct === 7.5 && low.pc === 'low' && low.pa === 5 && low.pb === 10, `zero at the 5th and 10th: ${JSON.stringify(low)}`);
    // the base gauges keep their classes: 55 cfs between the 50th and 75th percentiles, 0.9 cfs under the lowest, 110 over the 90th
    const pc = id => by(id)[0].pc;
    ok(pc('USGS-06752000') === 'norm' && pc('USGS-06751490') === 'mlow' && pc('PLAKERCO') === 'mhigh', [pc('USGS-06752000'), pc('USGS-06751490'), pc('PLAKERCO')].join());
  });
  await test('normal flows: a short record only says below or above normal where USGS gives no 10th or 90th percentile', async () => {
    const pc = id => (by(id)[0] || {}).pc;
    ok(pc('USGS-09031600') === 'low', `under the 25th of a quartiles-only record: ${pc('USGS-09031600')}`);
    ok(pc('USGS-09352800') === 'high', `over the 75th of a quartiles-only record: ${pc('USGS-09352800')}`);
    ok(pc('USGS-09999991') === 'high', `over the 75th with no 90th: ${pc('USGS-09999991')}`);
    ok(pc('USGS-09999992') === 'mlow', `under the 10th: ${pc('USGS-09999992')}`);
    const g = by('USGS-09031600')[0];
    ok(g.pext === 'lo' && g.plo === 25 && g.pct === 12.5, `card says below the 25th percentile: ${JSON.stringify(g)}`);
  });
  await test('trends: USGS border gauges count, from the same box as the gauge list', async () => {
    const u = edge(NOW), asked = [];
    await RD.gaugeTrends(RD.io(fakeFetch(x => { asked.push(decodeURIComponent(x)); return u(x); })), RD.read.gauges(JSON.parse(JSON.stringify(d))).map(g => Object.assign(g, {v24: null, tr: ''})), NOW);
    const q = asked.find(x => /continuous\/items/.test(x));
    ok(/bbox=-109\.1,36\.95,-102\.0,41\.05/.test(q) && !/state_code/.test(q), q);
    const span = /time=([^&]+)\/([^&]+)/.exec(q), w0 = Date.parse(span[1]), w1 = Date.parse(span[2]);
    ok(Math.abs(w0 - (NOW - DAY - 3 * H)) < 2000 && Math.abs(w1 - (NOW - DAY + 20 * M)) < 2000, `window ${span[1]} to ${span[2]}`);
  });
  await test('DWR clock times read as Colorado time, whatever the time zone of the computer', async () => {
    const code = `const fs = require('fs'); const html = fs.readFileSync(${JSON.stringify(path.join(SITE, 'index.html'))}, 'utf8');
      const RD = new Function(/<script id="reel-data">([\\s\\S]*?)<\\/script>/.exec(html)[1] + '\\n;return ReelData;')();
      const t = RD.util.dwrTime;
      console.log(JSON.stringify([t('2026-12-06T19:45:00') === Date.parse('2026-12-06T19:45:00-07:00'), t('2026-07-06 19:45') === Date.parse('2026-07-06T19:45:00-06:00'),
        t('2026-12-06T19:45:00-07:00') === Date.parse('2026-12-06T19:45:00-07:00'), t('2026-03-08T03:30:00') === Date.parse('2026-03-08T03:30:00-06:00'), t('2026-11-01T00:30:00') === Date.parse('2026-11-01T00:30:00-06:00')]));`;
    for (const tz of ['Asia/Tokyo', 'UTC', 'America/New_York', 'America/Denver']) {
      const out = execFileSync('node', ['-e', code], {env: {...process.env, TZ: tz}, encoding: 'utf8'}).trim();
      ok(out === '[true,true,true,true,true]', `${tz}: ${out}`);
    }
  });

  // ---------- the page: what the cards say ----------
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-gauges-'));
  await run({out: tmp, site: 'https://site.invalid/', now: NOW - 10 * M, html: HTML, fetchFn: fakeFetch(edge(NOW - 10 * M)), log: () => {}});
  const FILE = JSON.parse(fs.readFileSync(path.join(tmp, 'gauges.json'), 'utf8'));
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
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, timezoneId: 'America/Denver', colorScheme: 'light'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {water: true}, view: {c: [-105.8, 40.62], z: 8}})));
  const page = await ctx.newPage(), errors = [], asked = [], respond = edge(Date.now());
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: HTML});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (/reel\.test\/data\/gauges\.json/.test(u)) return route.fulfill({contentType: 'application/json', body: JSON.stringify(FILE)});
    asked.push(decodeURIComponent(u));
    // the DWR hourly series for the card: Big Thompson above the canyon mouth only under DISCHRG2, as Colorado clock times
    if (/telemetrytimeserieshour/.test(u)) {
      const d = decodeURIComponent(u);
      if (/abbrev=BTABCMCO&parameter=DISCHRG2/.test(d)) { const list = []; for (let t = Math.floor(Date.now() / H) * H - 6 * DAY; t <= Date.now(); t += H) list.push({abbrev: 'BTABCMCO', measDate: denLocal(t), measValue: 30 + (t % (5 * H) === 0 ? 2 : 0)}); return route.fulfill({contentType: 'application/json', body: JSON.stringify({ResultList: list})}); }
      return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
    }
    const a = respond(u, route.request().postData());
    if (a) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 5);
  const GF = RD.read.gauges(FILE);
  async function card(id) {
    const i = GF.findIndex(g => g.id === id), g = GF[i];
    await page.evaluate(([i, ll]) => { window.__map.qrf = [{layer: {id: 'gauges'}, properties: {i}, geometry: {type: 'Point', coordinates: ll}}]; window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: ll[0], lat: ll[1]}}); }, [i, g.ll]);
    await page.waitForFunction(() => !/Loading the last 7 days/.test(document.querySelector('#i-feat').innerText), null, {timeout: 15000});
    await page.waitForTimeout(250);
    return page.$eval('#i-feat', el => el.innerText.replace(/\s+/g, ' ').trim());
  }
  const head = () => page.$eval('#i-feat .fv', el => ({text: el.innerText.replace(/\s+/g, ' ').trim(), cls: el.className, col: getComputedStyle(el).color,
    water: getComputedStyle(document.documentElement).getPropertyValue('--water').trim(), muted: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim()}));
  const rgb = hex => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
  await test('cards: an ice-flagged DWR reading gives the reported number, gray and marked unreliable, and the map still draws it gray', async () => {
    const t = await card('BOCOROCO');
    ok(/ 12 cfs reported DWR marks this reading as affected by ice, so it isn't a reliable flow\. Ice backs water up at the gauge, so the flow it reports usually reads high\. Colorado DWR · \d+ min ago · gage height 3\.03 ft/.test(t), t);
    ok(!/No usable reading|Normal for|Rising|Falling|Steady|Daily low and high/.test(t), 'no class, trend or chart: ' + t);
    const fv = await head();
    ok(fv.text === '12 cfs reported' && /\bfvx\b/.test(fv.cls) && fv.col === rgb(fv.muted) && fv.col !== rgb(fv.water), JSON.stringify(fv));
    const f = await page.evaluate(() => window.__map.src.gauges.data.features.map(x => x.properties));
    const i = GF.findIndex(g => g.id === 'BOCOROCO');
    ok(f[i].lbl === '' && f[i].c === '#a8b1b5' && !f[i].tr, 'drawn gray, no label or trend: ' + JSON.stringify(f[i]));
  });
  await test('cards: equipment and backwater flags give the number too, with their own wording', async () => {
    const e = await card('GUNREDCO');
    ok(/ 185 cfs reported DWR marks this reading as affected by an equipment problem, so it isn't a reliable flow\. Treat it as a rough number\./.test(e), e);
    const b = await card('BKWTERCO');
    ok(/ 42 cfs reported DWR marks this reading as affected by backwater, so it isn't a reliable flow\. Backwater raises the water at the gauge, so the flow it reports usually reads high\./.test(b), b);
    const u = await card('USGS-09999995');
    ok(/ 12 cfs reported USGS marks this reading as affected by an equipment problem, so it isn't a reliable flow\. Treat it as a rough number\./.test(u), u);
  });
  await test('cards: a flagged reading older than 6 hours is an old reading, not given as a reported flow', async () => {
    const t = await card('ICEOLDCO');
    ok(/No recent reading DWR marks the latest reading \(7\.5 cfs, 8 h ago\) as affected by ice\./.test(t) && !/reported/.test(t), t);
    ok(!/\bfvx\b/.test((await head()).cls), 'blue heading class');
  });
  await test('cards: a flagged report with no flow says so, and gives no number', async () => {
    const a = await card('USGS-09999993');
    ok(/^Icy River nr Nowhere, CO No flow reported USGS marks the latest report \(\d+ min ago\) as affected by ice, and gives no flow\./.test(a) && !/NaN|0 cfs/.test(a), a);
    const b = await card('SSNOFFCO');
    ok(/No flow reported DWR marks the latest report \(\d+ min ago\) as outside the gauge's season, and gives no flow\./.test(b) && !/NaN|0 cfs/.test(b), b);
    const c = await card('USGS-09999994');
    ok(/Dry Ditch, CO 0\.0 cfs USGS marks this reading as zero flow\./.test(c), c);
  });
  await test('cards: an estimated USGS reading says so', async () => {
    const t = await card('USGS-06741510');
    ok(/^Big Thompson River at Loveland, CO 30 cfs USGS marks this reading as estimated\./.test(t), t);
    const fv = await head();
    ok(fv.col === rgb(fv.water), 'a usable reading stays blue: ' + JSON.stringify(fv));
  });
  await test('cards: a dry ditch reads as normal, between the 5th and 75th percentiles', async () => {
    const t = await card('USGS-07137000');
    ok(/^Frontier Ditch nr Coolidge, Ks 0\.0 cfs/.test(t) && /Normal for/.test(t) && /between the 5th and 75th percentiles, a common flow for the date/.test(t), t);
  });
  await test('cards: a DISCHRG2 station graphs its own readings', async () => {
    const t = await card('BTABCMCO');
    ok(/31 cfs/.test(t) && /Daily low and high/.test(t) && /▲ Rising 25% since this time yesterday \(25 → 31 cfs\)/.test(t), t);
    ok(asked.some(u => /telemetrytimeserieshour\/\?format=json&abbrev=BTABCMCO&parameter=DISCHRG2/.test(u)), 'asked for DISCHRG2');
  });
  await test('the gauge (i) note says what a flagged card shows', async () => {
    ok(/shows gray on the map, and its card gives the reported number marked as unreliable rather than as the current flow/.test(HTML), 'note wording');
  });
  await test('cards: no page errors', async () => ok(!errors.length, errors.join(' | ')));
  await card('BOCOROCO');
  await page.$eval('#i-feat', el => el.scrollIntoView());
  await page.screenshot({path: path.join(__dirname, 'card-ice.png'), fullPage: false});
  await browser.close();
  fs.rmSync(tmp, {recursive: true, force: true});
  process.exitCode = failures ? 1 : 0;
})();
