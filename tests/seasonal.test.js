// Seasonal fishing closures and the corrections to CPW's own records (December 2026), against CPW's answers of December 23, 2026
// (fixtures/cpw-seasonal.json).
// - The corrections (STATES.co.fixes): each applies to what CPW sends today, stops when CPW changes it, and is then reported.
// - The dates in a rule (RD.seasonRule), what is closed on a date (RD.shutOn), and the build's weekly seasonal set.
// - The page, with a mocked MapLibre that records what it is given, and the browser's clock set to the dates that matter: what is drawn,
//   the cards, the (i) note, the day changing, a visitor in another time zone, and the set missing or too old.
// The same layer on the real map is in regs.test.js.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {make} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const CPW = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'cpw-seasonal.json'), 'utf8'));
const ok = (c, m) => { if (!c) throw new Error(m); };
const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m || ''} ${JSON.stringify(a)}`);
const clone = x => JSON.parse(JSON.stringify(x));
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }
const H = 36e5, DAY = 864e5, NOW = Date.parse('2026-12-23T12:00:00-07:00');
const SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQv8-zuZoYsA6jhM2l76icNnlVKK6NR36qeamBg_6s2f0POK6-nA0s66Nt_TcanQeClTXBvBvZGJls9/pubhtml';
const SMITH = 'https://cpw.state.co.us/news/10302026/cpw-enacts-emergency-public-fish-salvage-smith-reservoir';
const AREA188 = 'From Morrow Point Reservoir dam downstream for 130 yards';
const RULE282 = 'On the south side of the reservoir and from the west face of the dam, fishing is prohibited, as posted.';
// the 8 entries with dates that cover part of a water, or apply only as posted
const PART = [57, 59, 98, 219, 341, 406, 500, 624];
const CLOSED = {
  '2026-12-23': [43, 58, 282, 635, 636],
  '2027-01-01': [43, 58, 103, 146, 229, 282, 635, 636],
  '2027-04-01': [23, 43, 44, 58, 72, 103, 146, 153, 175, 229, 282, 297, 371, 437, 642],
  '2027-07-04': [23, 103, 146, 178, 179, 229],
  '2027-10-15': [29, 44, 58, 72, 136, 153, 174, 175, 248, 297, 371, 394, 437, 481, 507, 635, 642, 684, 698, 699]
};

// CPW's services with the fixture's records (cpw, a copy a check can change); down: the shape layers that don't answer
const xmlText = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function services(t, cpw, down = []) {
  const rest = make(t), json = body => ({status: 200, body});
  return (url, body) => {
    const u = new URL(url);
    if (/IdentifyFishingRegsDB/.test(u.pathname)) {
      const r = cpw.rules[u.searchParams.get('key')];
      if (cpw.lost && cpw.lost.includes(+u.searchParams.get('key'))) return {status: 500, body: {}};
      return {status: 200, bin: r ? `<NewDataSet>${r.rules.map((q, i) => `<LOCATION_NO_OVERLAP><Water>${xmlText(r.water)}</Water>${r.area ? `<Specific_Area>${xmlText(r.area)}</Specific_Area>` : ''}` +
        `<REG_ORDER>${String.fromCharCode(97 + i)}</REG_ORDER><REG_DESC>${xmlText(q)}</REG_DESC></LOCATION_NO_OVERLAP>`).join('')}</NewDataSet>` : '<NewDataSet />'};
    }
    const m = /(NonDisplay|FishingInfo)2025\/MapServer\/(\d+)\/query$/.exec(u.pathname), where = u.searchParams.get('where') || '';
    if (m && u.searchParams.get('returnDistinctValues') === 'true') return json({features: m[1] === 'NonDisplay' && m[2] === '5' ? Object.keys(cpw.rules).map(id => ({attributes: {LOC_ID: +id}})) : []});
    if (m && /^LOC_ID IN \(/.test(where)) {
      if (down.includes(+m[2])) return {status: 500, body: {}};
      const ids = where.slice(11, -1).split(',').map(Number);
      return json({type: 'FeatureCollection', features: (cpw.shapes[m[2]] || []).filter(f => ids.includes(f.properties.LOC_ID))});
    }
    const c = /Drought_Related_Fishing_Regulations\/FeatureServer\/(\d)\/query$/.exec(u.pathname);
    if (c) return json({type: 'FeatureCollection', features: cpw.closures[c[1]] || []});
    return rest(url, body);
  };
}
// a fetch that answers from those and from a folder standing in for the published site, and keeps the addresses asked for
const fakeFetch = (respond, pub, log) => async (url, init) => {
  log.push(url);
  let status = 404, buf = Buffer.from('{}');
  if (url.startsWith('https://site.test/')) {
    const f = pub && path.join(pub, url.slice('https://site.test/data/'.length));
    if (f && fs.existsSync(f)) { status = 200; buf = fs.readFileSync(f); }
  } else {
    const a = respond(url, init && init.body);
    if (a) { status = a.status; buf = Buffer.from(a.bin || JSON.stringify(a.body)); }
  }
  return {ok: status === 200, status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
};

// ---------- the shared data code and the build ----------
async function data(tmp) {
  const {run, loadReelData, WEEKLY} = await import(path.join(SITE, 'build', 'build.mjs'));
  const RD = loadReelData(HTML);
  const io = (cpw, down) => RD.io(fakeFetch(services(NOW, cpw, down), null, []));
  const regsOf = cpw => RD.regs(io(cpw), {retryMs: 0}), closOf = cpw => RD.closures(io(cpw));
  const get = (d, water) => RD.read.closures(d).find(r => r.water === water);

  await test('corrections: all of them apply to what CPW sends today, and none is reported', async () => {
    const r = await regsOf(CPW), c = await closOf(CPW);
    same(r.regs['cpw:188'], {st: 'co', water: 'Gunnison River', rules: ['Fishing is prohibited, as posted.'], area: AREA188});
    same(r.regs['cpw:282'].rules, ['Ice fishing is prohibited.', 'Fishing is prohibited from December 1 through May 31.', RULE282]);
    same([get(c, 'Daigre Reservoir'), get(c, 'Wahatoya Reservoir'), get(c, 'Smith Reservoir')].map(x => [x.dates, x.url]),
      [['8/24/2026 - current', SHEET], ['7/24/2026 - current', SHEET], ['10/30/26 - current', SMITH]]);
    same([r.report, c.report], [[], []]);
  });
  await test('corrections: the page applies them too, to a copy saved before they were made, and doing it twice changes nothing', async () => {
    const old = {regs: {'cpw:188': {st: 'co', ...clone(CPW.rules[188])}, 'cpw:282': {st: 'co', ...clone(CPW.rules[282])}}};
    for (let i = 0; i < 2; i++) { const r = RD.read.regs(old); ok(r['cpw:188'].area === AREA188 && r['cpw:282'].rules.length === 3 && r['cpw:282'].rules[2] === RULE282 && !('key' in r['cpw:188']), JSON.stringify(r)); }
    same(RD.read.regs(null), {});
    const recs = {k: ['c', 'water', 'dates', 'url'], r: [['m', 'Daigre Reservoir', '7/31/2026 - current', 'https://cpw.state.co.us/news/07312026/x'], ['s', 'Smith Reservoir', '10/30/26 - current', null]]};
    same(RD.read.closures({recs}).map(x => [x.dates, x.url]), [['8/24/2026 - current', SHEET], ['10/30/26 - current', SMITH]]);
  });
  await test('corrections: each stops when CPW changes what it corrects, and is reported; CPW\'s own fix stays', async () => {
    const regs = async change => { const x = clone(CPW); change(x.rules); const d = await regsOf(x); return [d.regs, d.report]; };
    const clos = async change => { const x = clone(CPW); change(Object.fromEntries(Object.values(x.closures).flat().map(f => [f.properties.Water.split(' ')[0], f.properties]))); const d = await closOf(x); return [d, d.report]; };
    const [a, ra] = await regs(r => { r[188].area = 'Below the dam'; });
    ok(a['cpw:188'].area === 'Below the dam' && a['cpw:282'].rules.length === 3, JSON.stringify(a['cpw:188']));
    same(ra, ['Correction no longer applies: cpw:188 Gunnison River, area (CPW changed it)']);
    const [b, rb] = await regs(r => { r[282].rules.push('Fishing is prohibited on the south side of the reservoir.'); });
    ok(b['cpw:282'].rules.length === 3 && !b['cpw:282'].rules.includes(RULE282), JSON.stringify(b['cpw:282']));
    same(rb, ['Correction no longer applies: cpw:282 Montgomery Reservoir, rules (CPW changed it)']);
    const [c, rc] = await clos(p => { p.Daigre.URL = 'https://cpw.state.co.us/news/08242026/daigre'; });
    same([get(c, 'Daigre Reservoir').url, rc], ['https://cpw.state.co.us/news/08242026/daigre', ['Correction no longer applies: Daigre Reservoir, url (CPW changed it)']]);
    const [d, rd] = await clos(p => { p.Daigre.Dates = '8/25/2026 - current'; });
    same([get(d, 'Daigre Reservoir').dates, get(d, 'Daigre Reservoir').url, rd], ['8/25/2026 - current', SHEET, ['Correction no longer applies: Daigre Reservoir, dates (CPW changed it)']]);
    const [e, re] = await clos(p => { p.Wahatoya.URL = 'https://cpw.state.co.us/news/w'; p.Smith.URL = 'https://cpw.state.co.us/news/s'; });
    same([get(e, 'Wahatoya Reservoir').url, get(e, 'Smith Reservoir').url, re.length], ['https://cpw.state.co.us/news/w', 'https://cpw.state.co.us/news/s', 2]);
    const [, rf] = await clos(p => { p.Smith.Water = 'Smith Lake'; });
    same(rf, ['Correction no longer applies: Smith Reservoir, url (CPW no longer lists it)']);
  });
  await test('corrections: a record that is only missing because it did not load is not reported', async () => {
    const d = await regsOf({...CPW, lost: [188]});
    ok(!d.regs['cpw:188'] && !d.report.length && d.missed.join() === 'cpw:188', JSON.stringify([d.report, d.missed]));
  });

  await test('dates: one season, two, over New Year, both ways to say the end of February, and every wording CPW may use', async () => {
    for (const [q, w] of [
      ['Fishing is prohibited from February 15 through July 15.', [[2, 15, 7, 15]]],
      ['Fishing is prohibited from March 15 through May 31 and from October 1 through November 30.', [[3, 15, 5, 31], [10, 1, 11, 30]]],
      ['Fishing is prohibited from November 1 through April 30.', [[11, 1, 4, 30]]],
      ['Fishing is prohibited from October 1 through the last day of February.', [[10, 1, 2, 29]]],
      ['Fishing is prohibited from October 1 through the end of February.', [[10, 1, 2, 29]]],
      ['Fishing and snagging are prohibited from September 15 through November 30.', [[9, 15, 11, 30]]],
      ['Fishing is prohibited from May 1 to June 30.', [[5, 1, 6, 30]]],
      ['Fishing is prohibited from May 1 - June 30.', [[5, 1, 6, 30]]],
      ['Fishing is prohibited from May 1-June 30.', [[5, 1, 6, 30]]],
      ['Fishing and snagging are prohibited from March 1 to March 31 and from October 1-the end of February.', [[3, 1, 3, 31], [10, 1, 2, 29]]]]) same(RD.seasonRule(q), w, q);
  });
  await test('dates: the part-water rules, the night-time ones and anything with more to say are left alone', async () => {
    const left = PART.flatMap(id => CPW.rules[id].rules);
    ok(/^Gross/.test(CPW.rules[176].water) && /^Cheesman/.test(CPW.rules[58].water) && /^Spinney/.test(CPW.rules[416].water), 'the fixture');
    left.push(...CPW.rules[176].rules, ...CPW.rules[416].rules, ...CPW.rules[58].rules.filter(q => !/October 1 through April 30/.test(q)),
      'Fishing is prohibited from March 1 through April 15 as posted.', 'Ice fishing is prohibited from December 1 through March 1.', 'Fishing is prohibited from March 1.', 'Fishing is prohibited from February 30 through March 5.',
      'Fishing is prohibited from March 1 through April 15. Fishing is prohibited from the dam.', 'Fishing is prohibited from March 1 through April 15, or until spawning is over.', 'Fishing is prohibited.', '');
    for (const q of left) ok(RD.seasonRule(q) === null, q);
    const n = Object.values(CPW.rules).filter(r => r.rules.some(q => RD.seasonRule(q))).length;
    ok(n === 31, `${n} entries match`);
  });
  await test('dates: first and last day are closed; over New Year; February 29 only when the rule reaches it', async () => {
    const on = (w, s) => { const [y, m, d] = s.split('-').map(Number); return RD.shutOn([w], {y, m, d}); };
    same(['2027-10-31', '2027-11-01', '2027-12-31', '2028-01-01', '2028-04-30', '2028-05-01'].map(d => on([11, 1, 4, 30], d)), [false, true, true, true, true, false]);
    same(['2027-02-28', '2027-03-01', '2028-02-29', '2028-03-01'].map(d => on([10, 1, 2, 29], d)), [true, false, true, false]);
    same(['2028-02-28', '2028-02-29'].map(d => on([12, 1, 2, 28], d)), [true, false]);
    // midnight in Colorado, whatever the clock of whoever asks
    same([RD.stateDay('co', Date.parse('2027-01-01T06:59:59Z')), RD.stateDay('co', Date.parse('2027-01-01T07:00:00Z'))], [{y: 2026, m: 12, d: 31}, {y: 2027, m: 1, d: 1}]);
  });

  const seasonalOf = async (cpw, down) => { const r = await regsOf(cpw); return RD.seasonal(io(cpw, down), {regs: r, retryMs: 0}); };
  const ids = o => Object.keys(o).map(k => +k.slice(4));
  await test('drawn: 29 entries with their shapes, and on each date the ones CPW closes', async () => {
    const d = await seasonalOf(CPW);
    ok(Object.keys(d.seasonal).length === 29 && d.states.join() === 'co' && !d.partial && !d.note, JSON.stringify([ids(d.seasonal), d.note]));
    ok(!ids(d.seasonal).some(id => [157, 177, ...PART].includes(id)), 'drawn: ' + ids(d.seasonal));
    for (const [day, want] of Object.entries(CLOSED)) {
      const [y, m, dd] = day.split('-').map(Number);
      same(ids(Object.fromEntries(Object.entries(d.seasonal).filter(([, x]) => RD.shutOn(x.when, {y, m, d: dd})))), want, day);
    }
    const leap = id => RD.shutOn(d.seasonal[`cpw:${id}`].when, {y: 2028, m: 2, d: 29});
    ok(leap(635) && !leap(636), 'February 29, 2028');
    same(d.seasonal['cpw:72'].shapes.map(g => g.type), ['LineString', 'LineString', 'LineString', 'LineString']);
    same(d.seasonal['cpw:481'].shapes.map(g => g.type), ['LineString', 'Polygon']);
    same([d.seasonal['cpw:43'].water, 'area' in d.seasonal['cpw:43'], d.seasonal['cpw:248'].area], ['Button Rock (Ralph Price) Reservoir', false, 'In Columbine Bay from the inlet of Twin Creek upstream']);
    same(d.report, ['29 of 31 entries with yearly dates drawn; left out, as only their inlets close: cpw:157 Freeman Reservoir, cpw:177 Groundhog Reservoir; 8 part-water rules left to the regulations card; nothing to check']);
  });
  await test('surprises: a new lake with an area, a rule with dates it can\'t read, a changed part-water rule and a water with no shape are reported and not drawn', async () => {
    const x = clone(CPW), box = CPW.shapes[12].find(f => f.properties.LOC_ID === 282).geometry;
    x.rules[901] = {water: 'New Lake', area: 'In the north inlet', rules: ['Fishing is prohibited from January 1 through March 31.']};
    x.shapes[12].push({type: 'Feature', geometry: box, properties: {LOC_ID: 901}});
    x.rules[902] = {water: 'New Ranch', area: 'East of the road', rules: ['Fishing is prohibited from January 1 through March 31.']};
    x.shapes[13].push({type: 'Feature', geometry: box, properties: {LOC_ID: 902}});
    x.rules[903] = {water: 'Odd Creek', rules: ['Fishing is prohibited from the bridge from April 1 through May 1.', 'The creek is closed to fishing Dec. 1 to Jan. 5.', 'Spearfishing may be used. Spearfishing is prohibited near fishing piers.']};
    x.rules[904] = {water: 'Lost Creek', rules: ['Fishing is prohibited from January 1 through March 31.']};
    x.rules[219].rules = ['Fishing is prohibited from March 15 through May 31.'];
    x.rules[500].rules = ['Fishing is prohibited in the inlet area as posted from January 1 through August 31.'];
    const d = await seasonalOf(x), rep = d.report.slice(1);
    ok(Object.keys(d.seasonal).length === 29 && [901, 902, 903, 904, 219, 500].every(id => !d.seasonal[`cpw:${id}`]), ids(d.seasonal).join());
    same(rep.length, 7, rep.join('\n'));
    for (const re of [/cpw:901 New Lake \(In the north inlet\): a lake or property with an area whose shape hasn't been checked; not drawn/, /cpw:902 New Ranch/, /cpw:903 Odd Creek: "Fishing is prohibited from the bridge/, /cpw:903 Odd Creek: "The creek is closed to fishing Dec\. 1/,
      /cpw:904 Lost Creek: no shape on the map/, /cpw:219 Horsetooth Reservoir: now has a closure of the whole water/, /cpw:500 Zimmerman Lake: "Fishing is prohibited in the inlet area/]) ok(rep.some(s => re.test(s)), `${re}\n${rep.join('\n')}`);
  });
  await test('shapes: lines that meet end to end are one piece, and each polygon of several is its own', async () => {
    const x = clone(CPW), line = (...c) => ({type: 'Feature', geometry: {type: 'LineString', coordinates: c}, properties: {LOC_ID: 44}}), sq = a => [[[a, 39], [a + 0.01, 39], [a + 0.01, 39.01], [a, 39]]];
    x.shapes[5] = x.shapes[5].filter(f => f.properties.LOC_ID !== 44).concat(line([-107, 39], [-107.1, 39]), line([-108, 39], [-108.1, 39]), line([-107.2, 39], [-107.1, 39]));
    x.shapes[12].find(f => f.properties.LOC_ID === 43).geometry = {type: 'MultiPolygon', coordinates: [sq(-105.4), sq(-105.2)]};
    const d = await seasonalOf(x);
    same(d.seasonal['cpw:44'].shapes, [{type: 'MultiLineString', coordinates: [[[-107, 39], [-107.1, 39]], [[-107.2, 39], [-107.1, 39]]]}, {type: 'LineString', coordinates: [[-108, 39], [-108.1, 39]]}]);
    same(d.seasonal['cpw:43'].shapes.map(g => g.type), ['Polygon', 'Polygon']);
  });

  // one build at time t into tmp/<dir>, with tmp/<pub> as the published site's data
  const go = async (dir, t, cpw, pub, down) => {
    const lines = [], log = [];
    const st = await run({out: path.join(tmp, dir), site: 'https://site.test/', now: t, html: HTML, env: {}, retryMs: 0, fetchFn: fakeFetch(services(t, cpw, down), pub && path.join(tmp, pub), log), log: s => lines.push(s)});
    return {st, lines, asked: log.filter(u => /LOC_ID%20IN|LOC_ID\+IN/.test(u))};
  };
  const read = (dir, n) => JSON.parse(fs.readFileSync(path.join(tmp, dir, `${n}.json`), 'utf8'));
  await test('build: seasonal.json is a weekly set, made from the run\'s regs.json; the summary has its count and what it found', async () => {
    ok(WEEKLY.includes('seasonal'), WEEKLY.join());
    const {st, lines, asked} = await go('a', NOW, CPW), d = read('a', 'seasonal');
    same(Object.keys(d), ['v', 'built', 'states', 'partial', 'seasonal']);
    same([st.seasonal.state, st.seasonal.n, d.built, d.states, d.partial], ['built', 29, new Date(NOW).toISOString(), ['co'], false]);
    ok(asked.length === 3 && asked.every(u => /maxAllowableOffset=0\.00005/.test(u) && /geometryPrecision=5/.test(u)), asked.join('\n'));
    ok(fs.statSync(path.join(tmp, 'a', 'seasonal.json')).size < 60000, 'size');
    ok(lines.some(s => /^seasonal: 29 of 31 entries with yearly dates drawn/.test(s)) && !lines.some(s => /no longer applies/.test(s)), lines.join('\n'));
    ok(!('report' in read('a', 'regs')) && !('report' in read('a', 'closures')) && !('missed' in read('a', 'regs')), 'the report is in a file');
    ok(read('a', 'regs').regs['cpw:188'].area === AREA188, 'regs.json is not corrected');
  });
  await test('build: a correction CPW has made unnecessary is in the summary', async () => {
    const x = clone(CPW); x.closures[0][0].properties.URL = 'https://cpw.state.co.us/news/smith';
    const {lines} = await go('b', NOW + H, x, 'a');
    ok(lines.includes('closures: Correction no longer applies: Smith Reservoir, url (CPW changed it)'), lines.join('\n'));
  });
  await test('build: copied for a week, then rebuilt; with the shapes or a water\'s rules missing the last complete copy is kept', async () => {
    const day = await go('c', NOW + DAY, CPW, 'a'), week = await go('d', NOW + 7 * DAY + H, CPW, 'a');
    ok(day.st.seasonal.state === 'current' && !day.asked.length && day.st.regs.state === 'built' && week.st.seasonal.state === 'built', JSON.stringify([day.st.seasonal, week.st.seasonal]));
    const t = NOW + 7 * DAY + H, one = await go('e', t, CPW, 'a', [12]), all = await go('f', t, CPW, 'a', [5, 12, 13]), lost = await go('g', t, {...CPW, lost: [58]}, 'a');
    same([one, all, lost].map(x => x.st.seasonal.state), ['kept', 'kept', 'kept']);
    ok(/1 of 3 lists of shapes did not load/.test(one.st.seasonal.note) && /the rules for cpw:58 did not load/.test(lost.st.seasonal.note) && read('e', 'seasonal').built === new Date(NOW).toISOString(), JSON.stringify([one.st.seasonal, lost.st.seasonal]));
    const none = await go('h', t, CPW, null, [5, 12, 13]);
    ok(none.st.seasonal.state === 'missing' && !fs.existsSync(path.join(tmp, 'h', 'seasonal.json')), JSON.stringify(none.st.seasonal));
  });
  return {seasonal: read('a', 'seasonal'), closures: read('a', 'closures')};
}

// ---------- the page ----------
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
    getBounds() { return {getWest: () => -105.4, getEast: () => -105.2, getNorth: () => 39.4, getSouth: () => 39.2}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {} jumpTo() {} project() { return {x: 600, y: 400}; }
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; } getBearing() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
const at = s => Date.parse(s);

// o: now (the browser's clock), tz, files ({seasonal, closures}; a missing one answers 404), ageH (hours since they were built)
async function open(browser, o) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, timezoneId: o.tz || 'America/Denver'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {fish: true}, view: {c: [-105.3, 39.3], z: 10}})));
  const page = await ctx.newPage(), reqs = [], errors = [];
  await page.clock.install({time: o.now});
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: HTML});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    reqs.push(u);
    const m = /reel\.test\/data\/(\w+)\.json/.exec(u), f = m && o.files[m[1]];
    if (f) return route.fulfill({contentType: 'application/json', body: JSON.stringify({...f, built: new Date(o.now - ((o.ageH || {})[m[1]] || 1) * H).toISOString()})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  const on = async () => { await page.click('[data-l="closures"]'); await page.waitForFunction(() => window.__map.src.closures.data && document.querySelector('[data-note="closures"]').textContent !== 'loading…'); };
  if (!o.off) await on();
  return {ctx, page, reqs, errors, on};
}
// what the source holds: the seasonal features (s) by water, with their kinds
const drawn = page => page.evaluate(() => { const out = {}; for (const f of window.__map.src.closures.data.features) if (f.properties.s != null) (out[f.properties.n] = out[f.properties.n] || []).push(f.properties.g); return out; });
const note = async page => { await page.evaluate(() => { const b = document.querySelector('[aria-controls="about-closures"]'); if (b.getAttribute('aria-expanded') !== 'true') b.click(); else { b.click(); b.click(); } }); return page.$eval('#about-closures', e => e.innerText.replace(/\s+/g, ' ')); };
// a click with these features under it, given as [layer, water, kind, temporary?]
async function click(page, list) {
  await page.evaluate(list => {
    const fs = window.__map.src.closures.data.features, L = {p: 'clos-pt', l: 'clos-line', a: 'clos-fill'};
    window.__map.qrf = list.map(([n, g, tmp]) => { const f = fs.find(x => x.properties.n === n && x.properties.g === g && (x.properties.s == null) === !!tmp); return {layer: {id: L[g]}, properties: f.properties, geometry: f.geometry}; });
    window.__map.fire('click', {point: {x: 0, y: 0}, lngLat: {lng: -105.3, lat: 39.3}});
    window.__map.qrf = [];
  }, list);
  return page.evaluate(() => { const b = document.querySelector('#i-feat'); return {text: b.innerText.replace(/\s*\n\s*/g, '\n').trim(), badges: [...b.querySelectorAll('.b')].map(x => x.textContent), heads: [...b.querySelectorAll('h2')].map(x => x.textContent), links: [...b.querySelectorAll('a')].map(x => [x.textContent, x.href])}; });
}
const GOVERN = "From CPW's Fishing Atlas. The official regulations govern.", REGS = ['CPW rules and regulations', 'https://cpw.state.co.us/rules-and-regulations'];

async function pages(files) {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const names = day => CLOSED[day].map(id => CPW.rules[id].water).sort();
  // several waters can share a name (Lake Granby's bay is one entry, the Yampa another), so entries are counted by their place in the list
  const entries = page => page.evaluate(() => new Set(window.__map.src.closures.data.features.map(f => f.properties.s).filter(s => s != null)).size);

  const A = await open(browser, {now: at('2026-12-23T12:00:00-07:00'), files, off: true}), a = A.page;
  await test('nothing is asked for until the layer is switched on; then just the two files, and nothing of CPW', async () => {
    const mine = () => A.reqs.filter(u => /seasonal|closures|regs\.json|LOC_ID|IdentifyFishingRegs|Drought/.test(u));
    await a.waitForTimeout(300);
    ok(!mine().length, mine().join('\n'));
    await A.on();
    same(mine().sort(), ['https://reel.test/data/closures.json', 'https://reel.test/data/seasonal.json']);
  });
  await test('December 23: the five waters closed that day, lakes as areas with a marker each and the creek as a line with a marker', async () => {
    same(await drawn(a), {'Button Rock (Ralph Price) Reservoir': ['a', 'p'], 'Cheesman Reservoir': ['a', 'p'], 'Montgomery Reservoir': ['a', 'p'], 'Tarryall Creek': ['l', 'p'], 'Cerro Summit (Montrose) Reservoir': ['a', 'p']});
    const v = await a.evaluate(() => ['clos-fill', 'clos-edge', 'clos-case', 'clos-line', 'clos-label', 'clos-pt'].map(id => window.__map.vis[id]));
    ok(v.every(x => x === 'visible'), v.join());
    const f = await a.evaluate(() => window.__map.src.closures.data.features.filter(x => x.properties.s != null).map(x => [x.properties.c, x.properties.lbl]));
    ok(f.every(x => x.join() === 'm,Closed to fishing'), JSON.stringify(f));
    // the marker is on the water: inside the lake, and on the creek's own line
    const on = await a.evaluate(() => window.__map.src.closures.data.features.filter(x => x.properties.s != null).map(x => [x.properties.g, x.geometry]));
    for (let i = 0; i < on.length; i += 2) {
      const [g, shape] = on[i], p = on[i + 1][1].coordinates, cs = g === 'a' ? shape.coordinates[0] : shape.coordinates;
      let inside = false, near = Infinity;
      for (let k = 1; k < cs.length; k++) {
        const [x1, y1] = cs[k - 1], [x2, y2] = cs[k], L = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = L ? Math.max(0, Math.min(1, ((p[0] - x1) * (x2 - x1) + (p[1] - y1) * (y2 - y1)) / L)) : 0;
        near = Math.min(near, Math.hypot(p[0] - x1 - t * (x2 - x1), p[1] - y1 - t * (y2 - y1)));
        if ((y1 > p[1]) !== (y2 > p[1]) && p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1) inside = !inside;
      }
      ok(g === 'a' ? inside : near < 1e-6, `marker ${i} at ${p}`);
    }
  });
  await test('the panel: "Closed for the season" in the legend, and the caption says what is where', async () => {
    same(await a.$$eval('#closkey .chip', c => c.map(x => x.textContent)), ['Closed stretch', 'Voluntary stretch', 'Closed', 'Voluntary', 'Salvage', 'Closed for the season']);
    const t = await a.$eval('[data-key="closures"] .cap', e => e.textContent);
    for (const re of [/^Temporary closures, and waters closed today for the season/, /Waters closed all year, and closures covering part of a water, are on the Special fishing regulations layer\./, /Posted signs apply/]) ok(re.test(t), t);
    ok(await a.$eval('[data-note="closures"]', e => e.textContent) === '', 'a problem shown beside the layer');
  });
  await test('the (i) note: the count line, where the rest is, and CPW\'s sheet', async () => {
    const t = await note(a);
    ok(/listed now\..* 5 waters closed for the season today\./.test(t), t);
    for (const re of [/Waters closed all year, and closures covering part of a water, are on the Special fishing regulations layer\. Posted signs apply\./, /waters its regulations close today for the season/]) ok(re.test(t), t);
    ok(await a.$$eval('#about-closures a', l => l.map(x => [x.textContent, x.href]).some(x => x[0] === "CPW's closures sheet" && /pubhtml$/.test(x[1]))), 'no link to the sheet');
    ok(!/\b(keep|keeping|harvest|bag limit|possession)\b/i.test(t.replace(/Keep in mind/, '')), 'mentions keeping fish: ' + t);
  });
  await test('cards: a creek with its area, a lake without one', async () => {
    const c = await click(a, [['Tarryall Creek', 'l']]), l = await click(a, [['Button Rock (Ralph Price) Reservoir', 'a']]);
    same(c.text, `Closed for the season\nTarryall Creek\n${CPW.rules[635].area}\nClosed October 1 to the last day of February, every year\n${GOVERN}\n${REGS[0]}`);
    same(l.text, `Closed for the season\nButton Rock (Ralph Price) Reservoir\nClosed November 1 to April 30, every year\n${GOVERN}\n${REGS[0]}`);
    same([c.links, l.links], [[REGS], [REGS]]);
  });
  await test('cards: the corrected closures', async () => {
    const card = async n => { const c = await click(a, [[n, 'p', true]]); return [c.text.split('\n').slice(0, 4), c.links]; };
    same(await card('Daigre Reservoir'), [['Mandatory fishing closure', 'Daigre Reservoir', 'Wahatoya SWA', 'Since Aug 24, 2026'], [["CPW's closures sheet", SHEET]]]);
    same(await card('Wahatoya Reservoir'), [['Mandatory fishing closure', 'Wahatoya Reservoir', 'Wahatoya SWA', 'Since Jul 24, 2026'], [["CPW's closures sheet", SHEET]]]);
    same(await card('Smith Reservoir'), [['Emergency fish salvage', 'Smith Reservoir', 'Lakewood', 'Since Oct 30, 2026'], [['CPW notice', SMITH]]]);
  });
  ok(!A.errors.length, A.errors.join()); await A.ctx.close();

  await test('April 1: 15 entries closed, one marker on every piece, and the cards of a property and of a water with two seasons', async () => {
    const P = await open(browser, {now: at('2027-04-01T09:00:00-06:00'), files}), p = P.page, d = await drawn(p);
    same(Object.keys(d).sort(), [...new Set(names('2027-04-01'))]);
    ok(await entries(p) === 15 && d['Colorado River'].join('') === 'lplplplp' && d['Roaring Fork River'].join('') === 'lplp', JSON.stringify(d));
    ok(/ 15 waters closed for the season today\./.test(await note(p)), await note(p));
    same((await click(p, [['Blanca Wildlife Habitat Area (BLM Ponds)', 'a']])).text, `Closed for the season\nBlanca Wildlife Habitat Area (BLM Ponds)\nClosed February 15 to July 15, every year\n${GOVERN}\n${REGS[0]}`);
    ok((await click(p, [['Canyon Creek', 'l']])).text.includes('\nClosed March 15 to May 31 and October 1 to November 30, every year\n'), 'two seasons');
    // where creeks meet a river: up to three, once each, and a line for the rest
    const many = await click(p, [['Colorado River', 'p'], ['Canyon Creek', 'p'], ['Colorado River', 'l'], ['Elk Creek', 'l'], ['Grizzly Creek', 'l']]);
    same([many.heads, many.links.length], [['Colorado River', 'Canyon Creek', 'Elk Creek'], 1]);
    ok(/More waters here are closed for the season\. Zoom in to see each one\./.test(many.text) && many.text.split(GOVERN).length === 2, many.text);
    ok(!P.errors.length, P.errors.join()); await P.ctx.close();
  });
  await test('a temporary and a seasonal closure at one spot: the temporary one first, whichever part was clicked', async () => {
    const lake = files.seasonal.seasonal['cpw:43'].shapes[0].coordinates[0], mid = [lake.reduce((s, c) => s + c[0], 0) / lake.length, lake.reduce((s, c) => s + c[1], 0) / lake.length];
    const f = clone(files), k = f.closures.recs.k, rec = {c: 'm', g: 'p', water: 'Ralph Price Reservoir', loc: '', dates: '12/1/2026 - current', reason: 'Dam work', url: 'https://cpw.state.co.us/news/x', end: false, geom: {type: 'Point', coordinates: mid}};
    f.closures.recs.r.push(k.map(x => rec[x]));
    const P = await open(browser, {now: at('2026-12-23T12:00:00-07:00'), files: f}), p = P.page, B = 'Button Rock (Ralph Price) Reservoir', want = [['Mandatory fishing closure', 'Closed for the season'], ['Ralph Price Reservoir', B]];
    for (const hits of [[['Ralph Price Reservoir', 'p', true], [B, 'a']], [[B, 'p'], ['Ralph Price Reservoir', 'p', true]], [[B, 'a']]]) { const c = await click(p, hits); same([c.badges, c.heads], want, JSON.stringify(hits)); }
    same((await click(p, [[B, 'a']])).text, `Mandatory fishing closure\nRalph Price Reservoir\nSince Dec 1, 2026\nDam work\nCPW notice\nClosed for the season\n${B}\nClosed November 1 to April 30, every year\n${GOVERN}\n${REGS[0]}`);
    same((await click(p, [['Cheesman Reservoir', 'a']])).heads, ['Cheesman Reservoir']);
    ok(!P.errors.length, P.errors.join()); await P.ctx.close();
  });
  await test('the day changes while the page is open: the new day\'s waters are drawn, and a temporary closure that ended goes', async () => {
    const f = clone(files), k = f.closures.recs.k, i = k.indexOf('dates'), w = k.indexOf('water');
    f.closures.recs.r.find(r => r[w] === 'Smith Reservoir')[i] = '10/30/26 - 12/31/26';
    const P = await open(browser, {now: at('2026-12-31T23:58:00-07:00'), files: f}), p = P.page, temp = () => p.evaluate(() => window.__map.src.closures.data.features.filter(x => x.properties.s == null).map(x => x.properties.n).sort());
    ok(await entries(p) === 5 && (await temp()).includes('Smith Reservoir'), 'before midnight');
    await p.clock.fastForward(60000);
    ok(await entries(p) === 5, 'before midnight, a minute on');
    await p.clock.fastForward(120000);
    await p.waitForFunction(() => new Set(window.__map.src.closures.data.features.map(x => x.properties.s).filter(s => s != null)).size === 8);
    same(Object.keys(await drawn(p)).sort(), names('2027-01-01'));
    same(await temp(), ['Daigre Reservoir', 'Wahatoya Reservoir']);
    ok(/ 8 waters closed for the season today\./.test(await note(p)), await note(p));
    ok(P.reqs.filter(u => /data\/seasonal/.test(u)).length === 1, 'asked for the file again');
    ok(!P.errors.length, P.errors.join()); await P.ctx.close();
  });
  await test('a visitor in another time zone sees what is closed by Colorado\'s date', async () => {
    for (const [tz, now, n] of [['Asia/Tokyo', '2026-12-31T20:00:00-07:00', 5], ['Asia/Tokyo', '2027-01-01T00:30:00-07:00', 8], ['Pacific/Honolulu', '2027-01-01T00:30:00-07:00', 8]]) {
      const P = await open(browser, {now: at(now), tz, files});
      ok(await entries(P.page) === n, `${tz} at ${now}: ${await entries(P.page)}`);
      await P.ctx.close();
    }
  });
  await test('seasonal.json missing, or more than 15 days old: the temporary closures still work, and the (i) note says so; at 14 days it is used', async () => {
    for (const [what, o, good] of [['missing', {files: {closures: files.closures}}, false], ['16 days', {files, ageH: {seasonal: 16 * 24}}, false], ['14 days', {files, ageH: {seasonal: 14 * 24}}, true]]) {
      const P = await open(browser, {now: NOW, ...o}), t = await note(P.page), temp = await P.page.evaluate(() => window.__map.src.closures.data.features.filter(x => x.properties.s == null).length);
      ok(await entries(P.page) === (good ? 5 : 0) && temp === 3 && /2 mandatory closures, 0 voluntary closures and 1 fish salvage listed now\./.test(t), `${what}: ${t}`);
      ok(/Seasonal closures couldn't be loaded\./.test(t) === !good && /closed for the season today/.test(t) === good, `${what}: ${t}`);
      same(await P.page.$eval('[data-note="closures"]', e => e.textContent), good ? '' : 'partly loaded', what);
      same((await click(P.page, [['Daigre Reservoir', 'p', true]])).heads, ['Daigre Reservoir'], what);
      ok(!P.reqs.some(u => /IdentifyFishingRegs|LOC_ID/.test(u)) && !P.errors.length, 'asked CPW for the rules, or errors');
      await P.ctx.close();
    }
  });
  await test('CPW\'s closures service down: the seasonal closures are drawn all the same', async () => {
    const P = await open(browser, {now: NOW, files: {seasonal: files.seasonal}}), t = await note(P.page);
    ok(await entries(P.page) === 5 && /The closures service did not answer\. 5 waters closed for the season today\./.test(t), t);
    same(await P.page.$eval('[data-note="closures"]', e => e.textContent), 'trouble loading');
    await P.ctx.close();
  });
  await browser.close();
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-seasonal-'));
  try { await pages(await data(tmp)); } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  process.exitCode = failures ? 1 : 0;
})().catch(e => { console.log('FAIL', e.stack); process.exitCode = 1; });
