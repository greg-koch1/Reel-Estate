// Offline test of the shared data code (the page's <script id="reel-data"> block) and the data build (build/build.mjs), with stand-in
// answers from every service, plus a check of the GitHub workflow that runs the build. SITE defaults to the repository root (this folder's parent).
const fs = require('fs'), path = require('path'), os = require('os');
const {execFileSync} = require('child_process');
const {make, service} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.stack || e.message); } }
const H = 36e5, DAY = 864e5;

// a fetch that answers from the fixtures and from a folder standing in for the published site, and logs every request
function fakeFetch(respond, published, log) {
  return async (url, init) => {
    log.push({url, ua: init && init.headers && init.headers['User-Agent'], body: init && init.body});
    let status = 404, buf = Buffer.from('{}');
    if (url.startsWith('https://site.test/')) {
      const f = published && path.join(published, url.slice('https://site.test/'.length));
      if (f && fs.existsSync(f)) { status = 200; buf = fs.readFileSync(f); } else buf = Buffer.from('not found');
    } else {
      const a = respond(url, init && init.body);
      if (a) { status = a.status; buf = a.bin ? Buffer.from(a.bin) : Buffer.from(JSON.stringify(a.body)); }
    }
    return {ok: status >= 200 && status < 300, status, json: async () => JSON.parse(buf.toString('utf8')),
      arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
}
const count = (log, name) => log.filter(x => service(x.url) === name).length;
const read = (dir, name) => JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));

(async () => {
  const {run, loadReelData, landCounts, dataDay, HOURLY, DAILY, WEEKLY} = await import(path.join(SITE, 'build', 'build.mjs'));
  const RD = loadReelData(HTML);
  // noon in Fort Collins, December 4
  const NOW = Date.parse('2026-12-04T12:00:00-07:00');

  await test('API keys: each goes only to its own agency over https, a refused one is dropped, and none is logged', async () => {
    const {keyedFetch} = await import(path.join(SITE, 'build', 'build.mjs'));
    const env = {USGS_API_KEY: ' usgs-secret\n', DWR_API_KEY: 'dwr-secret'}, seen = [], use = {};
    const f = keyedFetch(async (url, init) => { seen.push({url, h: (init && init.headers) || {}}); return {status: 200, ok: true}; }, env, use);
    const ask = async url => { seen.length = 0; await f(url, {headers: {'User-Agent': 'x'}}); return seen[0].h; };
    const u = await ask(`${RD.url.USGS}/continuous/items`), d = await ask(RD.url.DWR);
    ok(u['X-Api-Key'] === 'usgs-secret' && !u.ApiKey && u['User-Agent'] === 'x', JSON.stringify(u));
    ok(d.ApiKey === 'dwr-secret' && !d['X-Api-Key'] && d['User-Agent'] === 'x', JSON.stringify(d));
    for (const url of ['https://topotrout.com/data/gauges.json', RD.url.NWPS, RD.url.AWDB, 'http://dwr.state.co.us/Rest/', 'https://dwr.state.co.us.evil.test/', 'https://evil.test/?u=api.waterdata.usgs.gov']) {
      ok(!/secret/.test(JSON.stringify(await ask(url))), 'key sent to ' + url);
    }
    for (const status of [400, 401, 403]) {
      const tries = [], n = {};
      const r = await keyedFetch(async (url, init) => { const k = !!((init && init.headers) || {}).ApiKey; tries.push(k); return {status: k ? status : 200}; }, env, n)(RD.url.DWR, {});
      ok(r.status === 200 && tries.join() === 'true,false' && n.DWR.sent === 1 && n.DWR.refused === 1, JSON.stringify({tries, n}));
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-')), lines = [];
    const st = await run({out: tmp, site: 'https://site.test/', now: NOW, html: HTML, env, fetchFn: fakeFetch(make(NOW), null, []), log: s => lines.push(s)});
    ok(st.gauges.state === 'built' && lines.some(s => /API keys: USGS sent [1-9]\d* times, refused 0; DWR sent [1-9]\d* times, refused 0/.test(s)), lines.join('\n'));
    ok(!/secret/.test(lines.join('\n')) && fs.readdirSync(tmp).filter(x => x.endsWith('.json')).every(x => !/(usgs|dwr)-secret/.test(fs.readFileSync(path.join(tmp, x), 'utf8'))), 'a key in the log or the files');
    ok(!/usgs_api_key|dwr_api_key/i.test(HTML), 'the page names a key');
  });

  await test('library: the page carries one ReelData block, and the build loads the same code', async () => {
    ok((HTML.match(/<script id="reel-data">/g) || []).length === 1, 'reel-data blocks');
    ok(RD.V === 1 && typeof RD.gauges === 'function' && typeof RD.read.gauges === 'function', 'API');
    ok(/stationType=Stream%20Gage/.test(RD.url.DWR) && /fields=abbrev,/.test(RD.url.DWR) && !/moreInformation/.test(RD.url.DWR), RD.url.DWR);
  });

  await test('map tiles: tile ids, and vector tiles written, read back and picked with added properties', async () => {
    ok([[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0], [2, 0, 0]].map(a => RD.pm.tileId(...a)).join() === '0,1,2,3,4,5', 'tile ids');
    const L = {name: 'usfs', extent: 4096, version: 2, features: [
      {type: 2, props: {trail_name: 'BIG SOUTH', trail_no: '944', gis_miles: 6.8, n: -9998, big: 2 ** 40, ok: true}, geom: [9, 50, 34, 10, 20, 0]},
      {type: 2, props: {trail_name: 'GONE'}, geom: [9, 2, 2, 10, 4, 4]}]};
    const buf = RD.pm.encode([L, {...L, name: 'other'}]), back = RD.pm.decode(buf);
    ok(JSON.stringify(back) === JSON.stringify([L, {...L, name: 'other'}]), JSON.stringify(back));
    const p = RD.pm.decode(RD.pm.pick(buf, 'usfs', q => (q.trail_name === 'GONE' ? null : {label: 'Big South #944'})));
    const f = p[0].features;
    ok(p.length === 1 && f.length === 1 && f[0].props.label === 'Big South #944' && f[0].props.n === -9998 && f[0].props.big === 2 ** 40 && JSON.stringify(f[0].geom) === JSON.stringify(L.features[0].geom), JSON.stringify(p));
    ok(RD.pm.pick(buf, 'nothing').length === 0 && RD.url.TILES === 'https://greg-koch1.github.io/reel-estate-tiles/', 'a missing layer, the tiles site');
  });

  await test('gauges: USGS and DWR merged, names, water temperature, normal flows, trends and NOAA points', async () => {
    const log = [], io = RD.io(fakeFetch(make(NOW), null, log));
    const stats = {};
    const d = await RD.gauges(io, {now: NOW, stats});
    const g = Object.fromEntries(RD.read.gauges(JSON.parse(JSON.stringify(d))).map(x => [x.id, x]));
    ok(JSON.stringify(Object.keys(g).sort()) === JSON.stringify(['JWCCHACO', 'NULGAGCO', 'OLDGAGCO', 'PLAKERCO', 'USGS-06741510', 'USGS-06746095', 'USGS-06751490', 'USGS-06752000', 'USGS-09010500']), Object.keys(g).join());
    ok(!g.CLAFTCCO && !g.DIVERT01, 'DWR copy of a reporting USGS gauge, and a diversion, left out');
    const p = g['USGS-06752000'];
    ok(p.ok && p.v === 55 && p.name === 'Cache la Poudre Riv at Mo of Cn, nr Ft Collins, CO' && p.ll[0] === -105.2242, JSON.stringify(p));
    ok(p.tf === 40 && p.pc === 'norm' && Math.abs(p.pct - 66.67) < 0.01 && p.med === 45 && p.nyr === 140 && p.tr === 'up' && p.v24 === 45, JSON.stringify(p));
    ok(p.link === 'https://waterdata.usgs.gov/monitoring-location/USGS-06752000/', p.link);
    const nf = g['USGS-06751490'];
    ok(nf.pc === 'mlow' && nf.pext === 'lo' && nf.plo === 5 && nf.tf == null && nf.tr === 'flat', JSON.stringify(nf));
    ok(g['USGS-06741510'].nost === true && !g['USGS-06741510'].pc, 'no long-term record');
    ok(!g['USGS-09010500'].ok && !g['USGS-06746095'].ok && !g.OLDGAGCO.ok && !g.NULGAGCO.ok, 'stale and empty gauges not ok');
    const jw = g.JWCCHACO;
    ok(jw.name === 'Joe Wright Creek below Chambers Lake ' && jw.stream === 'JOE WRIGHT CREEK' && jw.stage === 1.5 && jw.tf === 37 && jw.tr === 'down' && jw.v24 === 20, JSON.stringify(jw));
    ok(jw.link === 'https://dwr.state.co.us/Tools/Stations/JWCCHACO' && jw.sid === '' && !jw.nost, JSON.stringify(jw));
    const pk = g.PLAKERCO;
    ok(pk.sid === 'USGS-06754000' && pk.pc === 'mhigh' && pk.tr === 'flat', JSON.stringify(pk));
    ok(Math.abs(jw.tt0 - (Math.floor((NOW - 40 * 6e4) / 6e4) * 6e4)) < 1, 'DWR clock time read as Colorado time: ' + new Date(jw.tt0).toISOString());
    ok(JSON.stringify(d.status) === '{"names":true,"temps":true,"stats":true,"trends":true}' && d.partial === false && d.mmdd === '12-04', JSON.stringify(d.status));
    const nw = RD.read.nwps(d);
    ok(nw.length === 2 && nw[0].lid === 'FTDC2' && nw[0].pedts.forecast === 'QRIFF' && nw[1].pedts.forecast === '', JSON.stringify(nw));
    ok(count(log, 'usgs') === 1 + 1 + 1 + 2 + 1 && count(log, 'dwr') === 1 + 1 + 1, `requests: ${log.map(x => x.url.slice(0, 90)).join('\n')}`);
    ok(stats.d === '12-04' && stats.s['USGS-06741510'] === null && stats.s['USGS-06754000'].p.length === 7, JSON.stringify(stats).slice(0, 200));
    // a second run the same day asks for neither names nor percentiles again
    const names = Object.fromEntries(Object.values(g).filter(x => x.src === 'USGS').map(x => [x.id, x.name]));
    const log2 = [];
    await RD.gauges(RD.io(fakeFetch(make(NOW), null, log2)), {now: NOW + H, stats, names});
    ok(!log2.some(x => /monitoring-locations|observationNormals/.test(x.url)), log2.map(x => x.url.slice(0, 80)).join('\n'));
  });

  await test('gauges: a service that is down is noted, and the rest still builds', async () => {
    const d = await RD.gauges(RD.io(fakeFetch(make(NOW, {down: {stats: true, dwr: true}}), null, [])), {now: NOW});
    const g = RD.read.gauges(d);
    ok(d.partial && g.length === 5 && g.every(x => x.src === 'USGS'), 'USGS only');
    ok(d.status.stats === false && d.status.temps === true && d.status.trends === true, JSON.stringify(d.status));
    let threw = false;
    try { await RD.gauges(RD.io(fakeFetch(make(NOW, {down: {usgs: true, dwr: true}}), null, [])), {now: NOW}); } catch (e) { threw = /No gauges/.test(e.message); }
    ok(threw, 'no gauges at all throws');
  });

  await test('statewide sets: closures, rec sites, burns, SNOTEL, spots, Gold Medal, cutthroat dots and invasive species', async () => {
    const io = RD.io(fakeFetch(make(NOW), null, []));
    const c = await RD.closures(io), recs = RD.read.closures(c);
    ok(recs.length === 9 && c.edit === Date.UTC(2026, 9, 30, 22, 38) + 2 && !c.partial, `${recs.length} ${c.edit}`);
    ok(recs.find(r => r.water === 'Blue River' && r.c === 'v') && recs.find(r => r.water === 'Eagle River').end === true && recs.filter(r => r.c === 's').length === 1, JSON.stringify(recs.map(r => r.water)));
    ok(recs.find(r => r.water === 'Sands Lake').reason === 'Size, bag, and possession limits are suspended until this emergency public salvage is lifted.', 'reason cleaned');
    const r = RD.read.rec(await RD.rec(io));
    ok(JSON.stringify(r.map(x => `${x.k}:${x.name}`)) === JSON.stringify(['th:Big South Trailhead', 'camp:Big South Campground', 'fish:Poudre Park Picnic Area', 'camp:Timber Campground']), JSON.stringify(r.map(x => `${x.k}:${x.name}`)));
    ok(r[1].season === 'May 15–Oct 1' && r[1].status === 'closed' && r[0].forest === 'Arapaho and Roosevelt National Forests' && r[3].sites === 6 && r[3].reserve === 'Yes', JSON.stringify(r));
    const b = RD.read.fires(await RD.burns(io, {now: NOW}));
    ok(JSON.stringify(b.map(x => `${x.year} ${x.name} ${x.acres}`)) === JSON.stringify(['2012 High Park Fire 87415', '2020 Cameron Peak Fire 208913', '2024 Alexander Mountain Fire 9668']), JSON.stringify(b.map(x => x.name)));
    const s = RD.read.snotel(await RD.snotel(io, {now: NOW}));
    ok(s.length === 3 && Math.abs(s[0].pct - 3.5 / 5.8 * 100) < 1e-9 && s[0].wk === 0.5 && s[0].depth === 14 && s[0].date === '2026-12-03' && s[2].zero === true && s[0].ll[1] === 40.53, JSON.stringify(s));
    const sp = RD.read.spots(await RD.spots(io));
    ok(sp.length === 2 && sp[0].geometry.coordinates[0] === -105.804123 && sp[0].properties.UNI_ID === 4321 && !('LOC_TYPE' in sp[0].properties), JSON.stringify(sp[0]));
    const gd = await RD.gold(io);
    ok(gd.streams.features.length === 1 && gd.lakes.features[0].properties.NAME === 'Joe Wright Reservoir', 'gold');
    const ct = await RD.cutt(io);
    ok(JSON.stringify(ct.pts) === '[[-105.851235,40.601235],[-105.9,40.7]]', JSON.stringify(ct.pts));
    const a = await RD.ans(io);
    ok(a.places.length === 3 && a.places[0].list.map(x => `${x.c}${x.y}`).join() === 'nzms2018,ewm2021' && RD.read.washes(a)[0].name === 'Deckers Fly Shop' && a.edit === Date.UTC(2026, 10, 12, 21, 29), JSON.stringify(a.places[0]));
    const part = await RD.rec(RD.io(fakeFetch(make(NOW, {down: {camp: true}}), null, [])));
    ok(part.partial && RD.read.rec(part).length === 3, 'campgrounds down: partial');
  });

  await test('data day: the daily sets roll over at 5 am Colorado time, winter and summer', async () => {
    ok(dataDay(Date.parse('2026-12-05T04:59:00-07:00')) === '2026-12-04' && dataDay(Date.parse('2026-12-05T05:00:00-07:00')) === '2026-12-05', 'December');
    ok(dataDay(Date.parse('2026-07-05T04:59:00-06:00')) === '2026-07-04' && dataDay(Date.parse('2026-07-05T05:00:00-06:00')) === '2026-07-05', 'July');
    ok(dataDay(Date.parse('2026-12-05T23:30:00-07:00')) === '2026-12-05', 'late evening');
  });

  await test('place names: one label per place on its middle stored point, towns cleaned up, repeats close by dropped', async () => {
    const log = [], io = RD.io(fakeFetch(make(NOW), null, log));
    const d = await RD.names(io);
    const got = RD.rows(d.places).map(o => [o.n, o.r, o.x, o.y]);
    ok(JSON.stringify(got) === JSON.stringify([['Vail', 1, -106.4, 39.64], ['Denver', 1, -104.99, 39.74], ['Edwards', 2, -106.59, 39.64], ['Minturn', 3, -106.43, 39.59],
      ['Tabeguache Peak', 4, -106.2509, 38.6255], ['Dry Gulch', 6, -105.48, 40.02], ['Dry Gulch', 6, -107, 38], ['Gore Range', 5, -106.3, 39.8]]), JSON.stringify(got));
    ok(count(log, 'gnis') === 5 && log.some(x => /geonames\/MapServer\/5\/query.*resultOffset=2/.test(x.url)), 'landforms not paged');
    const f = RD.read.names(d);
    ok(f.length === 8 && f[0].geometry.coordinates.join() === '-106.4,39.64' && f[0].properties.n === 'Vail' && f[0].properties.r === 1, JSON.stringify(f[0]));
    let err = '';
    try { await RD.names(RD.io(fakeFetch(make(NOW, {down: {gnis: true}}), null, []))); } catch (e) { err = String(e.message || e); }
    ok(err, 'a USGS outage should fail the set so the published copy is kept');
  });

  // ---------- the public lands search finds (RD.lands): records in fixtures/lands.js, which runs the page's own where clause over them ----------
  const landsOf = async opts => RD.lands(RD.io(fakeFetch(make(NOW, opts), null, [])), {waits: [0, 0]});
  await test('public lands: the filter keeps the listed kinds and leaves out easements, field offices, undesignated rivers, ACECs, roadless areas and CPW\'s other types', async () => {
    const R = RD.read.lands(await landsOf()), fed = R.filter(r => r.f).map(r => r.n), cpw = R.filter(r => !r.f).map(r => r.n);
    ok(JSON.stringify(fed) === JSON.stringify(['Alamosa National Wildlife Refuge', 'Arapaho National Forest', 'Arapaho National Recreation Area', "Bent's Old Fort National Historic Site", 'Browns Canyon National Monument',
      'Cache La Poudre Wild and Scenic River', 'Canyons of the Ancients National Monument', 'Comanche National Grassland', 'Comanche Peak Wilderness', 'Curecanti National Recreation Area', 'Dominguez-Escalante National Conservation Area',
      'Great Sand Dunes National Preserve', 'Hack Lake Wilderness Study Area', 'Indian Peaks Wilderness', 'McInnis Canyons National Conservation Area', 'Mount Evans Wilderness', 'Mount Massive Wilderness', 'Mount Zirkel Wilderness',
      'Powderhorn Wilderness', 'Rawah Wilderness', 'Rio Grande National Forest', 'Rocky Mountain National Park', 'Rocky Mountain National Park Wilderness', 'Roosevelt National Forest', 'San Luis Valley Conservation Area',
      'Sangre de Cristo Wilderness', 'Squaw Papoose Canyon Wilderness Study Area', 'The Palisade Wilderness Study Area', 'Two Ponds National Wildlife Refuge', 'Uncompahgre Wilderness', 'Yucca House National Monument']), JSON.stringify(fed));
    ok(JSON.stringify(cpw) === JSON.stringify(['Arkansas Headwaters RA - Big Bend', 'Barr Lake State Park', 'Cline Ranch SWA', "Dick's Peak STL", 'Forest Lakes SWA', 'Lone Dome SWA', 'Lone Dome SWA', 'North Sterling State Park', 'Rio Grande SWA']), JSON.stringify(cpw));
    ok(!/easement|field office|proposed|deep creek|blue river|critical|roadless|parcel|santa fe|SFU|SAA|WWA|walk-in/i.test([...fed, ...cpw].join('|')), 'something that should stay out');
  });
  await test('public lands: names are tidied, and a kind is the designation at the end of the name', async () => {
    for (const [raw, want, kind] of [['Powderhorn  Wilderness Area', 'Powderhorn Wilderness', 'Wilderness'], ['Black Ridge Canyons  Wilderness Study Area', 'Black Ridge Canyons Wilderness Study Area', 'Wilderness study area'],
      ['Leadville National Fish Hatchery_Wilderness Area', 'Mount Massive Wilderness', 'Wilderness'], ['Cache La Poudre, Colorado Wild and Scenic River', 'Cache La Poudre Wild and Scenic River', 'Wild and scenic river'],
      ['Mcinnis Canyons National Conservation Area', 'McInnis Canyons National Conservation Area', 'National conservation area'], ['McKenna Peak Wilderness Study Area', 'McKenna Peak Wilderness Study Area', 'Wilderness study area'],
      ['Canyons Of The Ancients National Monument', 'Canyons of the Ancients National Monument', 'National monument'], ['Sangre De Cristo Wilderness', 'Sangre de Cristo Wilderness', 'Wilderness'], ['The Palisade Wilderness Study Area', 'The Palisade Wilderness Study Area', 'Wilderness study area'],
      ['Black Canyon Of The Gunnison National Park', 'Black Canyon of the Gunnison National Park', 'National park'], ['Dominguez/Escalante National Conservation Area', 'Dominguez-Escalante National Conservation Area', 'National conservation area'],
      ['Great Sand Dunes National Preserve', 'Great Sand Dunes National Preserve', 'National preserve'], ['San Luis Valley Conservation Area', 'San Luis Valley Conservation Area', 'Conservation area'], ["Bent's Old Fort National Historic Site", "Bent's Old Fort National Historic Site", 'National historic site'],
      ['Comanche National Grassland', 'Comanche National Grassland', 'National grassland'], ['Two Ponds National Wildlife Refuge', 'Two Ponds National Wildlife Refuge', 'National wildlife refuge']])
      ok(RD.landName(raw) === want && RD.landKind(RD.landName(raw)) === kind, `${raw} -> ${RD.landName(raw)}, ${RD.landKind(RD.landName(raw))}`);
    ok(RD.landNorm('Río Grande Del Norte') === 'rio grande del norte' && RD.landNorm("Bent’s Old-Fort") === 'bents old fort', 'accents, apostrophes and punctuation');
  });
  await test('public lands: one row per unit, with the managers by acreage, the box around all its records and the names that find them again', async () => {
    const R = RD.read.lands(await landsOf()), get = (n, k) => R.filter(r => r.n === n && (!k || r.k === k));
    const is = (n, m, b, u) => { const r = get(n); ok(r.length === 1 && r[0].m === m && r[0].b.join() === b.join() && JSON.stringify(r[0].u.slice().sort()) === JSON.stringify(u.slice().sort()), JSON.stringify(r)); };
    is('Indian Peaks Wilderness', 'Forest Service, Park Service', [-105.8371, 39.9284, -105.5423, 40.1908], ['Indian Peaks Wilderness', 'Indian Peaks Wilderness Area']);
    is('Uncompahgre Wilderness', 'Forest Service, BLM', [-107.6817, 37.9772, -107.2906, 38.202], ['Uncompahgre Wilderness', 'Uncompahgre Wilderness Area']);
    is('Powderhorn Wilderness', 'BLM, Forest Service', [-107.2665, 38.0282, -107.0342, 38.2404], ['Powderhorn  Wilderness Area', 'Powderhorn Wilderness']);
    is('Sangre de Cristo Wilderness', 'Forest Service, Park Service', [-106.0353, 37.5568, -105.37, 38.4558], ['Sangre De Cristo Wilderness', 'Sangre de Cristo Wilderness Area']);
    is('Mount Massive Wilderness', 'Forest Service, Fish and Wildlife Service', [-106.5649, 39.1099, -106.3971, 39.2569], ['Leadville National Fish Hatchery_Wilderness Area', 'Mount Massive Wilderness']);
    is('Browns Canyon National Monument', 'BLM, Forest Service', [-106.0717, 38.6359, -105.9635, 38.7657], ['Browns Canyon National Monument']);
    is('Arapaho National Forest', 'Forest Service', [-106.69, 39.53, -105.35, 40.4], ['Arapaho National Forest']);
    // the spelling of the record with the most acres
    is('Squaw Papoose Canyon Wilderness Study Area', 'BLM', [-109.0421, 37.5335, -108.9961, 37.6401], ['Squaw/Papoose Canyon Wilderness Study Area', 'Squaw Papoose Canyon Wilderness Study Area']);
    is('North Sterling State Park', 'CPW', [-103.3102, 40.7528, -103.2647, 40.7964], ['North Sterling State Park']);
    // the same name with two kinds stays two, and the park isn't merged into its wilderness
    ok(get('Lone Dome SWA').map(r => r.k).join() === 'Fishing access,State wildlife area' && get('Rocky Mountain National Park')[0].k === 'National park', JSON.stringify(get('Lone Dome SWA')));
  });
  await test('public lands: slivers along the state line are dropped, and small units that are really in Colorado are kept', async () => {
    const n = new Set(RD.read.lands(await landsOf()).map(r => r.n));
    for (const x of ['Carson National Forest', 'Medicine Bow National Forest', 'Cimarron National Grassland', 'John Wesley Powell National Conservation Area', 'Río Grande del Norte National Monument', 'Rio Grande National Wild and Scenic River', 'Molas Pass Recreation Area National Recreation Area']) ok(!n.has(x), x + ' kept');
    for (const x of ['Hack Lake Wilderness Study Area', 'Yucca House National Monument', 'Two Ponds National Wildlife Refuge', 'San Luis Valley Conservation Area']) ok(n.has(x), x + ' dropped');
  });
  await test('public lands: the file layout, the requests, and what finds an outline again', async () => {
    const log = [], d = await RD.lands(RD.io(fakeFetch(make(NOW), null, log)));
    ok(d.padus === 'PADUS4_1ManagerName' && d.year === 2025 && RD.padusVersion(d.padus) === '4.1' && RD.padusVersion('PADUS5_0ManagerName') === '5.0', JSON.stringify([d.padus, d.year]));
    ok(JSON.stringify(d.lands.k) === '["n","k","m","b","f","d","u"]' && d.lands.r.length === 40, `${d.lands.k} ${d.lands.r.length}`);
    const R = RD.read.lands(JSON.parse(JSON.stringify(d))), cl = R.find(r => r.n === 'Cline Ranch SWA'), be = R.find(r => /^Bent/.test(r.n)), hb = R.find(r => /^Hack/.test(r.n));
    ok(cl.f === null && cl.d === null && cl.k === 'State wildlife area' && cl.m === 'CPW' && cl.u[0] === 'Cline Ranch SWA ', JSON.stringify(cl));
    ok(hb.f === 'Designation' && hb.d === 'WSA' && hb.b.join() === '-107.1526,39.8306,-107.1339,39.8313', JSON.stringify(hb));
    ok(RD.landOutline(be).where === "State_Nm='CO' AND FeatClass='Fee' AND Des_Tp='HCA' AND Unit_Nm IN ('Bent''s Old Fort National Historic Site')", RD.landOutline(be).where);
    ok(RD.landOutline(R.find(r => r.n === 'North Sterling State Park')).where === "PropName IN ('North Sterling State Park') AND PropType IN ('SP','State Park')", 'CPW outline');
    const q = log.filter(x => /\/query$/.test(x.url)).map(x => new URLSearchParams(x.body));
    ok(q.length === 2 && q.every(p => p.get('maxAllowableOffset') === '0.005' && p.get('geometryPrecision') === '4' && p.get('f') === 'geojson'), log.map(x => x.url).join('\n'));
    ok(landCounts(d).startsWith('Wilderness 10, ') && /National forest 3/.test(landCounts(d)) && /State park 2/.test(landCounts(d)), landCounts(d));
  });
  await test('public lands: a busy PAD-US (429) is asked again, and any other failure is not', async () => {
    const tries = async opts => { const log = []; let err = ''; try { await RD.lands(RD.io(fakeFetch(make(NOW, opts), null, log)), {waits: [0, 0]}); } catch (e) { err = String(e.message || e); } return [log.filter(x => /PADUS.*query$/.test(x.url)).length, err]; };
    ok((await tries({busy: {left: 2}})).join() === '3,', 'busy twice, then an answer');
    const [n, err] = await tries({busy: {left: 9}});
    ok(n === 3 && /Too many/.test(err), `${n} ${err}`);
    const [m, err2] = await tries({down: {padus: true}});
    ok(m === 1 && err2, `${m} ${err2}`);
  });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-build-'));
  const out1 = path.join(tmp, '1'), out2 = path.join(tmp, '2'), out3 = path.join(tmp, '3'), out4 = path.join(tmp, '4'), out5 = path.join(tmp, '5');
  const quiet = () => {};
  // a folder standing in for the published site: the data files of a run under data/, served at https://site.test/
  let sites = 0;
  const siteOf = dir => { const s = path.join(tmp, `site-${++sites}`); fs.mkdirSync(s, {recursive: true}); fs.cpSync(dir, path.join(s, 'data'), {recursive: true}); return s; };
  let pub1;
  await test('build, first run: every set built, with status and the percentile cache', async () => {
    const log = [], lines = [];
    const st = await run({out: out1, site: 'https://site.test/', now: NOW, html: HTML, fetchFn: fakeFetch(make(NOW), null, log), log: s => lines.push(s)});
    ok([...HOURLY, ...DAILY].every(n => st[n].state === 'built'), JSON.stringify(st));
    for (const n of [...HOURLY, ...DAILY, 'status', 'flowstats']) ok(fs.existsSync(path.join(out1, `${n}.json`)), n + ' missing');
    const g = read(out1, 'gauges');
    ok(g.v === 1 && g.built === new Date(NOW).toISOString() && g.gauges.r.length === 9, g.built);
    ok(read(out1, 'status').sets.gauges.n === 9 && read(out1, 'flowstats').d === '12-04', 'status, flowstats');
    ok(log.filter(x => !x.url.startsWith('https://site.test/')).every(x => /^ReelEstate-data-build/.test(x.ua)), 'User-Agent on agency requests');
    ok(count(log, 'snotel') === 2 && count(log, 'spots') === 1, 'daily sets fetched');
    ok(JSON.stringify(WEEKLY) === '["names","lands"]' && st.names.state === 'built' && st.names.n === 8 && read(out1, 'names').places.r.length === 8, JSON.stringify(st.names));
    ok(st.lands.state === 'built' && st.lands.n === 40 && JSON.stringify(read(out1, 'status').sets.lands) === JSON.stringify(st.lands) && read(out1, 'lands').lands.r.length === 40, JSON.stringify(st.lands));
    ok(lines.some(s => /^lands +built +40 items/.test(s)) && lines.some(s => /^Public lands by kind: Wilderness 10, /.test(s)), lines.join('\n'));
    pub1 = siteOf(out1);
  });
  await test('build, an hour later: gauges and closures rebuilt, daily sets copied, no names or percentiles asked for', async () => {
    const log = [];
    const st = await run({out: out2, site: 'https://site.test/', now: NOW + H, html: HTML, fetchFn: fakeFetch(make(NOW + H), pub1, log), log: quiet});
    ok(st.gauges.state === 'built' && st.closures.state === 'built' && DAILY.every(n => st[n].state === 'current'), JSON.stringify(st));
    for (const n of DAILY) ok(fs.readFileSync(path.join(out2, `${n}.json`), 'utf8') === fs.readFileSync(path.join(out1, `${n}.json`), 'utf8'), n + ' changed');
    ok(['snotel', 'spots', 'rec', 'fire', 'cutt', 'gold', 'ans', 'gnis', 'padus', 'cpwland'].every(s => !count(log, s)), 'daily or weekly services asked');
    for (const n of WEEKLY) ok(st[n].state === 'current' && fs.readFileSync(path.join(out2, `${n}.json`), 'utf8') === fs.readFileSync(path.join(out1, `${n}.json`), 'utf8'), n + JSON.stringify(st[n]));
    ok(!log.some(x => /monitoring-locations|observationNormals/.test(x.url)), 'names or percentiles asked for again');
    ok(read(out2, 'gauges').built === new Date(NOW + H).toISOString(), 'gauges time');
  });
  await test('build, next morning after 5 am: the daily sets are rebuilt', async () => {
    const t = Date.parse('2026-12-05T05:17:00-07:00'), log = [];
    const st = await run({out: out3, site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t), pub1, log), log: quiet});
    ok(DAILY.every(n => st[n].state === 'built') && count(log, 'snotel') === 2, JSON.stringify(st));
    ok(log.some(x => /observationNormals/.test(x.url)), 'a new date asks for new percentiles');
    ok(st.names.state === 'current' && !count(log, 'gnis'), 'place names rebuilt after a day');
    ok(st.lands.state === 'current' && !count(log, 'padus') && !count(log, 'cpwland'), 'public lands rebuilt after a day');
  });
  await test('build, a week later: the place names are rebuilt; with USGS down the published copy is kept', async () => {
    const t = NOW + 7 * DAY + H, log = [];
    const st = await run({out: path.join(tmp, 'w1'), site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t), pub1, log), log: quiet});
    ok(st.names.state === 'built' && count(log, 'gnis') === 5 && read(path.join(tmp, 'w1'), 'names').built === new Date(t).toISOString(), JSON.stringify(st.names));
    const st2 = await run({out: path.join(tmp, 'w2'), site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t, {down: {gnis: true}}), pub1, []), log: quiet});
    ok(st2.names.state === 'kept' && read(path.join(tmp, 'w2'), 'names').built === new Date(NOW).toISOString(), JSON.stringify(st2.names));
  });
  await test('build, a week later: the public lands are rebuilt; with either source down, or PAD-US still busy, the published copy is kept', async () => {
    const t = NOW + 7 * DAY + H, go = (o, opts, site = pub1) => run({out: path.join(tmp, o), site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t, opts), site, []), log: quiet, retryMs: 0});
    const st = await go('l1', {});
    ok(st.lands.state === 'built' && read(path.join(tmp, 'l1'), 'lands').built === new Date(t).toISOString(), JSON.stringify(st.lands));
    for (const [o, opts] of [['l2', {down: {padus: true}}], ['l3', {down: {cpwland: true}}], ['l4', {busy: {left: 99}}]]) {
      const s = await go(o, opts), f = read(path.join(tmp, o), 'lands');
      ok(s.lands.state === 'kept' && s.lands.note && f.built === new Date(NOW).toISOString() && f.lands.r.length === 40 && s.names.state === 'built', o + JSON.stringify(s.lands));
    }
  });
  await test('build for dev while topotrout.com has no public lands file: it builds the set itself, and copies the rest', async () => {
    const s = siteOf(out1); fs.rmSync(path.join(s, 'data', 'lands.json'));
    const st = await run({out: path.join(tmp, 'd1'), site: 'https://site.test/', now: NOW + H, html: HTML, fetchFn: fakeFetch(make(NOW + H), s, []), log: quiet});
    ok(st.lands.state === 'built' && st.lands.n === 40 && st.names.state === 'current' && DAILY.every(n => st[n].state === 'current'), JSON.stringify(st));
  });
  await test('build, services down: published copies kept with their own time, a set never built is left out', async () => {
    const t = NOW + 2 * H, log = [];
    const st = await run({out: out4, site: 'https://site.test/', now: t, daily: true, html: HTML, fetchFn: fakeFetch(make(t, {down: {closures: true, snotel: true}}), pub1, log), log: quiet});
    ok(st.closures.state === 'kept' && read(out4, 'closures').built === new Date(NOW).toISOString() && /did not load/.test(st.closures.note), JSON.stringify(st.closures));
    ok(st.snotel.state === 'kept' && st.gauges.state === 'built' && st.spots.state === 'built', JSON.stringify(st));
    const empty = path.join(tmp, 'empty'); fs.mkdirSync(empty);
    const st2 = await run({out: out5, site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t, {down: {closures: true}}), empty, []), log: quiet});
    ok(st2.closures.state === 'missing' && !fs.existsSync(path.join(out5, 'closures.json')), JSON.stringify(st2.closures));
  });
  await test('build, one source of a set down: a recent complete copy is kept, otherwise the partial set is published', async () => {
    const t = NOW + 3 * H, o6 = path.join(tmp, '6'), o7 = path.join(tmp, '7');
    const st = await run({out: o6, site: 'https://site.test/', now: t, daily: true, html: HTML, fetchFn: fakeFetch(make(t, {down: {camp: true}}), pub1, []), log: quiet});
    ok(st.rec.state === 'kept' && read(o6, 'rec').built === new Date(NOW).toISOString(), JSON.stringify(st.rec));
    const st2 = await run({out: o7, site: 'https://site.test/', now: t, html: HTML, fetchFn: fakeFetch(make(t, {down: {camp: true}}), path.join(tmp, 'empty'), []), log: quiet});
    ok(st2.rec.state === 'partial' && read(o7, 'rec').partial === true && read(o7, 'rec').sites.r.length === 3, JSON.stringify(st2.rec));
  });
  await test('build: files from another format version on the site are ignored', async () => {
    const s = siteOf(out1), f = path.join(s, 'data', 'spots.json'), j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.v = 99; fs.writeFileSync(f, JSON.stringify(j));
    const log = [];
    const st = await run({out: path.join(tmp, '8'), site: 'https://site.test/', now: NOW + H, html: HTML, fetchFn: fakeFetch(make(NOW + H), s, log), log: quiet});
    ok(st.spots.state === 'built' && count(log, 'spots') === 1 && st.gold.state === 'current', JSON.stringify(st.spots));
  });
  await test('build from the command line: with every service out of reach it still finishes and says what is missing', async () => {
    const o = path.join(tmp, 'cli');
    const txt = execFileSync('node', [path.join(SITE, 'build', 'build.mjs'), '--out', o, '--site', 'https://unreachable.invalid/'], {encoding: 'utf8', timeout: 120000});
    const st = read(o, 'status');
    ok([...HOURLY, ...DAILY].every(n => st.sets[n].state === 'missing') && /gauges +missing/.test(txt), txt);
  });

  await test('workflow: hourly schedule, Colorado time zone, Node 24, builds on every push, deploys only from main, keeps the schedule alive', async () => {
    const wf = JSON.parse(execFileSync('python3', ['-c', 'import json,sys,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1]))))', path.join(SITE, '.github', 'workflows', 'pages.yml')], {encoding: 'utf8'}));
    const on = wf.on || wf[true];
    ok(on.schedule.length === 1 && /^\d{1,2} \* \* \* \*$/.test(on.schedule[0].cron) && !/^0 /.test(on.schedule[0].cron), JSON.stringify(on.schedule));
    ok('push' in on && !on.push && on.workflow_dispatch.inputs.daily.type === 'boolean', JSON.stringify(on));
    const b = wf.jobs.build, d = wf.jobs.deploy;
    ok(b.env.TZ === 'America/Denver' && b['timeout-minutes'] <= 30, JSON.stringify(b.env));
    const uses = b.steps.map(s => s.uses).filter(Boolean);
    ok(uses.includes('actions/checkout@v6') && uses.includes('actions/setup-node@v6') && uses.includes('actions/upload-pages-artifact@v5'), uses.join());
    ok(b.steps.find(s => s.with && s.with['node-version']).with['node-version'] === 24, 'node 24');
    const runs = b.steps.map(s => s.run || '').join('\n');
    ok(/node build\/build\.mjs --out _site\/data/.test(runs) && /cp index\.html _site\//.test(runs) && /cp -r vendor _site\//.test(runs), runs);
    // the same page again as hunt.html, which Cloudflare serves at /hunt, where it shows the Wildlife section
    ok(/^cp index\.html _site\/hunt\.html$/m.test(runs), 'no hunt.html: ' + runs);
    ok(d.needs === 'build' && /refs\/heads\/main/.test(d.if) && d.environment.name === 'github-pages' && d.steps[0].uses === 'actions/deploy-pages@v5', JSON.stringify(d));
    ok(d.permissions.pages === 'write' && d.permissions['id-token'] === 'write' && wf.permissions.contents === 'read', JSON.stringify([wf.permissions, d.permissions]));
    // the keepalive: scheduled runs on main only, its own write permission, an empty commit after 45 quiet days
    const k = wf.jobs.keepalive, kr = k.steps.map(s => s.run || '').join('\n');
    ok(/refs\/heads\/main/.test(k.if) && /github\.event_name == 'schedule'/.test(k.if) && k.permissions.contents === 'write' && !k.needs, JSON.stringify(k));
    ok(k.steps[0].uses === 'actions/checkout@v6' && k.steps[0].with['sparse-checkout'] === '.github', JSON.stringify(k.steps[0]));
    ok(/45 \* 86400/.test(kr) && /git commit --allow-empty/.test(kr) && /git push -q origin HEAD:main/.test(kr) && !/build\.mjs/.test(kr), kr);
    ok(!b.permissions && !wf.permissions['contents:write'], 'only the keepalive job can write');
  });

  await test('workflow: main deploys topotrout.com, dev deploys dev.topotrout.com and checks it stays out of search, and main starts dev once a day', async () => {
    const wf = JSON.parse(execFileSync('python3', ['-c', 'import json,sys,yaml; print(json.dumps(yaml.safe_load(open(sys.argv[1]))))', path.join(SITE, '.github', 'workflows', 'pages.yml')], {encoding: 'utf8'}));
    const b = wf.jobs.build, c = wf.jobs.cloudflare, d = wf.jobs['dev-daily'], pg = wf.jobs.deploy;
    // every branch carries the daily sets and the snow map forward from topotrout.com, so a run on dev rebuilds only the gauges and closures
    const runs = b.steps.map(s => s.run || '').join('\n');
    ok(/build\.mjs --out _site\/data --site https:\/\/topotrout\.com\/ /.test(runs) && !/dev\.topotrout/.test(runs), runs);
    ok(c.needs === 'build' && c.if === "github.ref == 'refs/heads/main' || github.ref == 'refs/heads/dev'", c.if);
    ok(c.environment.name === "${{ github.ref == 'refs/heads/dev' && 'cloudflare-dev' || 'cloudflare' }}" &&
      c.environment.url === "${{ github.ref == 'refs/heads/dev' && 'https://dev.topotrout.com/' || 'https://topotrout.com/' }}", JSON.stringify(c.environment));
    const dep = c.steps.find(s => s.name === 'Deploy to Cloudflare');
    ok(dep.run.startsWith("npx --yes wrangler@4 deploy ${{ github.ref == 'refs/heads/dev' && '--env dev' || '' }} --message") &&
      dep.env.CLOUDFLARE_API_TOKEN === '${{ secrets.CLOUDFLARE_API_TOKEN }}' && dep.env.CLOUDFLARE_ACCOUNT_ID === '${{ secrets.CLOUDFLARE_ACCOUNT_ID }}', dep.run);
    const chk = c.steps.find(s => s.name === 'Check dev.topotrout.com');
    ok(chk && chk.if === "github.ref == 'refs/heads/dev'" && /curl -sfI -m 15 -o head\.txt https:\/\/dev\.topotrout\.com\//.test(chk.run) &&
      /grep -qi '\^x-robots-tag: \*noindex' head\.txt/.test(chk.run) && /-w '%\{http_code\}' https:\/\/dev\.topotrout\.com\/hunt\)/.test(chk.run), JSON.stringify(chk));
    // the moved page on github.io and the keepalive stay with main
    ok(pg.if === "github.ref == 'refs/heads/main' && github.event_name == 'push'" && /refs\/heads\/main/.test(wf.jobs.keepalive.if), pg.if);
    // after topotrout.com is deployed, main's runs start dev's daily run, with the workflow's own token and only the rights it needs
    ok(d.if === "github.ref == 'refs/heads/main'" && d.needs === 'cloudflare' && JSON.stringify(d.permissions) === '{"actions":"write","contents":"read"}', JSON.stringify(d));
    const st = d.steps.find(s => s.run);
    ok(d.steps[0].uses === 'actions/checkout@v6' && d.steps[0].with['sparse-checkout'] === 'build' && st.run.trim() === 'node build/dev-daily.mjs' &&
      st.env.GITHUB_TOKEN === '${{ github.token }}' && Object.keys(st.env).length === 1, JSON.stringify(d.steps));
    ok(!JSON.stringify(d).includes('secrets.'), 'the dev-daily job needs no secret');
  });

  fs.rmSync(tmp, {recursive: true, force: true});
  process.exitCode = failures ? 1 : 0;
})();
