#!/usr/bin/env node
// Gauge audit: checks Reel Estate's published gauge file (data/gauges.json) against the agencies' own data, fetched at the
// same moment, gauge by gauge and at the same timestamps. Written separately from the page's ReelData code so it doesn't
// grade the build against itself. Sources:
//   - USGS Water Data API (the source the build uses): latest-continuous, continuous, monitoring-locations, observationNormals
//   - USGS NWIS web services (an older, separate USGS service): instantaneous values with qualifiers (ice, equipment...),
//     and daily flow statistics
//   - Colorado DWR telemetry API: the station list (every field) and raw readings
// It also saves, for a few gauges, exactly what their gauge cards ask for, so the cards can be replayed offline in the page.
// Usage: node audit/gauges.mjs [--out audit/results] [--site https://greg-koch1.github.io/Reel-Estate/]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = arg('--out', 'audit/results');
const SITE = arg('--site', 'https://greg-koch1.github.io/Reel-Estate/');
const FILE = arg('--file', '');
const NOW = Date.now();
const UA = 'ReelEstate-gauge-audit (+https://github.com/greg-koch1/Reel-Estate)';
const BBOX = [-109.1, 36.95, -102.0, 41.05];
const M = 6e4, H = 36e5, DAY = 864e5;
fs.rmSync(OUT, {recursive: true, force: true});
fs.mkdirSync(OUT, {recursive: true});
const save = (name, data) => { const f = path.join(OUT, name); fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const iso = ms => new Date(ms).toISOString().slice(0, 19) + 'Z';
const r2 = n => Math.round(n * 100) / 100;
const same = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const chunks = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const tableRows = t => (t && t.k && t.r) ? t.r.map(r => Object.fromEntries(t.k.map((k, i) => [k, r[i]]))) : [];

// ---------- fetching, with every request logged (status, time, rate-limit headers) ----------
const reqs = [];
let usgsApiBlocked = false;
async function get(url, {kind = 'json', ms = 120000, tries = 3} = {}) {
  const isApi = /api\.waterdata\.usgs\.gov/.test(url);
  if (isApi && usgsApiBlocked) { reqs.push({url: url.slice(0, 240), status: 'skipped', note: 'USGS API rate limit reached earlier'}); return null; }
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now(), c = new AbortController(), timer = setTimeout(() => c.abort(), ms);
    let status = 0, err = '', body = null;
    const rate = {};
    try {
      const r = await fetch(url, {headers: {'User-Agent': UA, Accept: kind === 'json' ? 'application/json' : '*/*'}, signal: c.signal});
      status = r.status;
      for (const [k, v] of r.headers) if (/ratelimit|retry-after/i.test(k)) rate[k] = v;
      const text = await r.text();
      if (r.ok) { try { body = kind === 'json' ? JSON.parse(text) : text; } catch (e) { err = 'unparseable: ' + text.slice(0, 120); } }
      else err = text.slice(0, 200);
    } catch (e) { err = String((e && e.message) || e); }
    finally { clearTimeout(timer); }
    reqs.push({url: url.length > 240 ? url.slice(0, 240) + '…' : url, status, ms: Date.now() - t0, try: i + 1, ...(err ? {err: err.slice(0, 200)} : {}), ...(Object.keys(rate).length ? {rate} : {})});
    if (body != null) return body;
    if (status === 404 || status === 400) break;
    if (status === 429) {
      if (isApi && i === tries - 1) usgsApiBlocked = true;
      await sleep(Math.min(90, Number(rate['retry-after']) || 30) * 1000);
    } else await sleep(4000 * (i + 1));
  }
  return null;
}
// an OGC API collection query, following its "next" links
async function ogc(url, maxPages = 10) {
  const feats = [];
  let next = url, pages = 0, matched = null, ok = true;
  while (next && pages < maxPages) {
    const j = await get(next);
    if (!j) { ok = false; break; }
    pages++;
    if (matched == null && j.numberMatched != null) matched = j.numberMatched;
    feats.push(...(j.features || []));
    const n = (j.links || []).find(l => l.rel === 'next');
    next = n && n.href ? n.href : null;
  }
  return {feats, ok, pages, matched, truncated: ok && !!next};
}

// ---------- Colorado clock time, worked out here rather than from the machine's time zone ----------
function denverParts(ms) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'})
    .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
}
function denverOffsetMin(ms) {
  const p = denverParts(ms);
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / M);
}
function denverLocalToMs(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?/.exec(String(s || ''));
  if (!m) return NaN;
  const base = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  let ms = base - denverOffsetMin(base + 7 * H) * M;
  ms = base - denverOffsetMin(ms) * M;
  return ms;
}
const hasOffset = s => /(?:[zZ]|[+-]\d\d:?\d\d)$/.test(String(s || '').trim());
const parseDwrTime = s => hasOffset(s) ? Date.parse(s) : denverLocalToMs(s);
const dwrStamp = ms => { const p = denverParts(ms); return `${p.month}/${p.day}/${p.year}%20${p.hour}:${p.minute}`; };

const notes = [];
const log = (...a) => console.log(...a);

// ---------- 1. what Reel Estate published ----------
const live = {};
if (FILE) live.gauges = JSON.parse(fs.readFileSync(FILE, 'utf8'));
else for (const n of ['gauges', 'status', 'flowstats']) live[n] = await get(`${SITE}data/${n}.json?audit=${NOW}`);
if (!live.gauges) { save('report.md', '# Gauge audit\n\nThe published gauges file could not be read.\n'); save('requests.json', reqs); process.exit(0); }
for (const n of ['gauges', 'status', 'flowstats']) if (live[n]) save(`live/${n}.json`, live[n]);
const built = Date.parse(live.gauges.built), mmdd = live.gauges.mmdd;
const G = tableRows(live.gauges.gauges);
const USG = G.filter(g => g.src === 'USGS'), DWG = G.filter(g => g.src === 'DWR');
log(`published file: built ${live.gauges.built} (${Math.round((NOW - built) / M)} min ago), ${G.length} gauges (${USG.length} USGS, ${DWG.length} DWR), date ${mmdd}`);

// ---------- 2. USGS Water Data API ----------
let API = 'https://api.waterdata.usgs.gov/ogcapi/v0/collections';
const bb = BBOX.join(',');
let latest = await ogc(`${API}/latest-continuous/items?f=json&bbox=${bb}&parameter_code=00060&limit=2000`, 3);
if (!latest.ok) {
  API = API.replace('/v0/', '/v1/');
  latest = await ogc(`${API}/latest-continuous/items?f=json&bbox=${bb}&parameter_code=00060&limit=2000`, 3);
}
const latestBySite = new Map();
for (const f of latest.feats) { const p = f.properties || {}; if (!latestBySite.has(p.monitoring_location_id)) latestBySite.set(p.monitoring_location_id, []); latestBySite.get(p.monitoring_location_id).push(p); }
const latestSample = latest.feats.slice(0, 2).map(f => f.properties);
log(`USGS latest-continuous: ${latest.feats.length} series at ${latestBySite.size} sites (numberMatched ${latest.matched}, pages ${latest.pages}, truncated ${latest.truncated})`);

// continuous readings: around each gauge's published time, and around the same time a day earlier
const cont = new Map();   // site -> [{t, v, raw, q, a, ts, st}]
function addCont(feats) {
  for (const f of feats) {
    const p = f.properties || {}, id = p.monitoring_location_id;
    if (!id) continue;
    const rec = {t: Date.parse(p.time), raw: p.value, v: p.value == null ? NaN : parseFloat(p.value), q: p.qualifier == null ? null : p.qualifier, a: p.approval_status || null, ts: p.time_series_id || null, st: p.statistic_id || null};
    if (!cont.has(id)) cont.set(id, []);
    const arr = cont.get(id);
    if (!arr.some(x => x.t === rec.t && x.ts === rec.ts)) arr.push(rec);
  }
}
let contSample = null;
async function contWindow(t0, t1, label) {
  let r = await ogc(`${API}/continuous/items?f=json&bbox=${bb}&parameter_code=00060&skipGeometry=true&limit=10000&time=${iso(t0)}/${iso(t1)}`, 10);
  if (!r.ok && !r.feats.length) {
    notes.push(`continuous by bbox failed for ${label}; tried state_code=08 instead (Colorado only)`);
    r = await ogc(`${API}/continuous/items?f=json&state_code=08&parameter_code=00060&skipGeometry=true&limit=10000&time=${iso(t0)}/${iso(t1)}`, 10);
  }
  if (!contSample && r.feats[0]) contSample = r.feats[0].properties;
  addCont(r.feats);
  log(`USGS continuous ${label}: ${r.feats.length} readings, ${r.pages} pages, ok ${r.ok}, truncated ${r.truncated}`);
  return r;
}
const curWin = [built - 3 * H, NOW + 5 * M];
const contCur = await contWindow(curWin[0], curWin[1], 'around the published times');
const usgsOk = USG.filter(g => g.ok && Number.isFinite(g.t));
const recent = usgsOk.filter(g => g.t >= curWin[0]);
const tmin = Math.min(...recent.map(g => g.t)), tmax = Math.max(...recent.map(g => g.t));
const contDay = await contWindow(tmin - DAY - 50 * M, tmax - DAY + 50 * M, 'a day earlier');
// gauges whose published reading is older than the window: one query each
const older = usgsOk.filter(g => g.t < curWin[0]);
for (const g of older) {
  const r = await ogc(`${API}/continuous/items?f=json&monitoring_location_id=${encodeURIComponent(g.id)}&parameter_code=00060&skipGeometry=true&limit=1000&time=${iso(g.t - DAY - 50 * M)}/${iso(g.t + 5 * M)}`, 2);
  addCont(r.feats);
}
log(`USGS gauges with a published reading older than 3 h before the build: ${older.length}`);

// station names and places
const locs = new Map();
let locSample = null;
for (const ids of chunks(USG.map(g => g.id), 150)) {
  const j = await get(`${API}/monitoring-locations/items?f=json&id=${encodeURIComponent(ids.join(','))}&limit=500`);
  for (const f of (j && j.features) || []) {
    const p = f.properties || {};
    if (!locSample) locSample = p;
    locs.set(f.id, {name: p.monitoring_location_name || '', ll: f.geometry && f.geometry.coordinates, state: p.state_name || p.state_code || '', type: p.site_type || p.site_type_code || '', da: p.drainage_area ?? null});
  }
}
log(`USGS monitoring locations: ${locs.size} of ${USG.length}`);

// normal flows for the date (the same statistics API the build uses)
const STATS = 'https://api.waterdata.usgs.gov/statistics/v0/observationNormals';
const sids = [...new Set(G.filter(g => g.ok && g.sid).map(g => g.sid))];
const normals = new Map();   // sid -> [entries]
let normalsSample = null, normalsFailed = 0;
for (const ids of chunks(sids, 40)) {
  const qs = ids.map(id => `monitoring_location_id=${encodeURIComponent(id)}`).join('&');
  let next = '', pages = 0, okAll = true;
  do {
    const j = await get(`${STATS}?parameter_code=00060&computation_type=percentile&start_date=${mmdd}&end_date=${mmdd}&${qs}${next ? `&next_token=${encodeURIComponent(next)}` : ''}`);
    if (!j) { okAll = false; break; }
    for (const f of j.features || []) {
      const p = f.properties || {}, id = p.monitoring_location_id || f.id;
      if (!normalsSample) normalsSample = p;
      for (const d of p.data || []) for (const v of d.values || []) {
        if (!normals.has(id)) normals.set(id, []);
        normals.get(id).push({pc: d.parameter_code, comp: v.computation, type: v.time_of_year_type, toy: v.time_of_year, ps: v.percentiles, vs: v.values, n: v.sample_count, extra: Object.keys(v).filter(k => !['computation', 'time_of_year_type', 'time_of_year', 'percentiles', 'values', 'sample_count'].includes(k))});
      }
    }
    next = (j && typeof j.next === 'string' && j.next) || '';
  } while (next && ++pages < 4);
  if (!okAll) normalsFailed++;
}
log(`USGS observation normals: ${normals.size} of ${sids.length} sites (${normalsFailed} failed requests)`);

// ---------- 3. USGS NWIS: the older instantaneous-values service, with qualifiers ----------
const NWIS = 'https://waterservices.usgs.gov/nwis';
const nwis = new Map();   // site -> {'00060': [...], '00010': [...]}
let nwisOk = 0, nwisSample = null;
for (const box of [[-109.1, 36.95, -105.55, 41.05], [-105.55, 36.95, -102.0, 41.05]]) {
  const j = await get(`${NWIS}/iv/?format=json&bBox=${box.map(x => x.toFixed(6)).join(',')}&parameterCd=00060,00010&siteStatus=all&period=PT30H`, {ms: 240000});
  if (!j) continue;
  nwisOk++;
  for (const ts of (j.value && j.value.timeSeries) || []) {
    const site = 'USGS-' + ts.sourceInfo.siteCode[0].value, pc = ts.variable.variableCode[0].value, nd = Number(ts.variable.noDataValue);
    if (!nwis.has(site)) nwis.set(site, {});
    const o = nwis.get(site);
    if (!o[pc]) o[pc] = [];
    for (const blk of ts.values || []) {
      const meth = (blk.method && blk.method[0] && (blk.method[0].methodDescription || blk.method[0].methodID)) || '';
      for (const x of blk.value || []) {
        const rec = {t: Date.parse(x.dateTime), raw: x.value, v: Number(x.value), q: x.qualifiers || [], m: String(meth), nd: Number(x.value) === nd};
        if (!o[pc].some(y => y.t === rec.t && y.m === rec.m)) o[pc].push(rec);
      }
      if (!nwisSample && (blk.value || []).length) nwisSample = {site, pc, method: blk.method, qualifier: blk.qualifier, last: blk.value[blk.value.length - 1]};
    }
  }
}
log(`USGS NWIS instantaneous values: ${nwisOk} of 2 requests, ${nwis.size} sites`);

// NWIS daily statistics for the date (an independent check on the percentiles)
const nwisStat = new Map();   // site -> [{p05..p95, count, begin, end, ts, loc}]
let nwisStatOk = 0, nwisStatFail = 0;
const [MM, DD] = mmdd.split('-').map(Number);
for (const nums of chunks(sids.map(s => s.replace(/^USGS-/, '')).filter(n => /^\d{8,15}$/.test(n)), 10)) {
  let t = await get(`${NWIS}/stat/?format=rdb&sites=${nums.join(',')}&statReportType=daily&statTypeCd=all&parameterCd=00060`, {kind: 'text'});
  if (t == null) { nwisStatFail++; continue; }
  nwisStatOk++;
  const lines = t.split('\n').filter(l => l && !l.startsWith('#'));
  const head = (lines[0] || '').split('\t');
  for (const l of lines.slice(2)) {
    const c = l.split('\t'), o = Object.fromEntries(head.map((h, i) => [h, c[i]]));
    if (+o.month_nu !== MM || +o.day_nu !== DD) continue;
    const id = 'USGS-' + o.site_no;
    if (!nwisStat.has(id)) nwisStat.set(id, []);
    nwisStat.get(id).push(o);
  }
}
log(`USGS NWIS daily statistics: ${nwisStat.size} sites (${nwisStatOk} requests ok, ${nwisStatFail} failed)`);

// ---------- 4. Colorado DWR ----------
const DWRB = 'https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations';
const dwrFull = await get(`${DWRB}/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&pageSize=5000`);
const dwrBuildUrl = `${DWRB}/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&fields=abbrev,stationName,stationType,waterSource,usgsStationId,latitude,longitude,measValue,measDateTime,stage&pageSize=5000`;
const dwrAsBuilt = await get(dwrBuildUrl);
const dwrRows = (dwrFull && dwrFull.ResultList) || [];
const dwrByAb = new Map();
for (const r of dwrRows) { if (!dwrByAb.has(r.abbrev)) dwrByAb.set(r.abbrev, []); dwrByAb.get(r.abbrev).push(r); }
const dwrKeys = dwrRows[0] ? Object.keys(dwrRows[0]) : [];
const tally = (rows, k) => { const o = {}; for (const r of rows) { const v = String(r[k]); o[v] = (o[v] || 0) + 1; } return o; };
log(`DWR station list: ${dwrRows.length} rows, ${dwrByAb.size} stations; as the build asks: ${((dwrAsBuilt && dwrAsBuilt.ResultList) || []).length} rows`);

// raw readings for every DWR gauge in the file: around its published time, a day earlier, and water temperature
const dwrRaw = new Map();   // abbrev -> {DISCHRG: [...every flow parameter, p says which], temp: [...]}
const FLOWPARS = 'DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG';
const isFlow = p => /^DISCH(RG\d?|G)$/i.test(String(p || '').trim());
const BADF = /^(ice|eqp|bkw|dis|mnt|ssn|rat|fld)/i;
let dwrRawSample = null;
const addRaw = (j, kind) => {
  for (const r of (j && j.ResultList) || []) {
    if (!dwrRawSample) dwrRawSample = r;
    if (!dwrRaw.has(r.abbrev)) dwrRaw.set(r.abbrev, {DISCHRG: [], temp: []});
    const rec = {t: parseDwrTime(r.measDateTime), s: r.measDateTime, v: r.measValue == null ? NaN : Number(r.measValue), u: r.measUnit || '', p: r.parameter || '', fa: r.flagA ?? null, fb: r.flagB ?? null, mod: r.modified || null};
    const arr = dwrRaw.get(r.abbrev)[kind];
    if (!arr.some(x => x.t === rec.t && x.p === rec.p)) arr.push(rec);
  }
};
const dwrIds = DWG.map(g => g.id).filter(Boolean);
const dwrOkT = DWG.filter(g => g.ok && Number.isFinite(g.t)).map(g => g.t);
const dMin = dwrOkT.length ? Math.min(...dwrOkT) : built, dMax = dwrOkT.length ? Math.max(...dwrOkT) : built;
for (const ab of chunks(dwrIds, 40)) {
  const a = ab.map(encodeURIComponent).join(',');
  addRaw(await get(`${DWRB}/telemetrytimeseriesraw/?format=json&abbrev=${a}&parameter=${FLOWPARS}&startDate=${dwrStamp(Math.max(dMin, NOW - 2 * DAY) - 10 * M)}&endDate=${dwrStamp(NOW + H)}&pageSize=50000`), 'DISCHRG');
  addRaw(await get(`${DWRB}/telemetrytimeseriesraw/?format=json&abbrev=${a}&parameter=${FLOWPARS}&startDate=${dwrStamp(Math.max(dMin, NOW - 2 * DAY) - DAY - 60 * M)}&endDate=${dwrStamp(dMax - DAY + 60 * M)}&pageSize=50000`), 'DISCHRG');
  addRaw(await get(`${DWRB}/telemetrytimeseriesraw/?format=json&abbrev=${a}&parameter=WATTEMP,WATTEMPF,WTTEMP&startDate=${dwrStamp(built - 5 * H)}&endDate=${dwrStamp(NOW + H)}&pageSize=50000`), 'temp');
}
log(`DWR raw readings for ${dwrRaw.size} of ${dwrIds.length} stations`);

// ---------- 5. checks, gauge by gauge ----------
const at = (arr, t) => (arr || []).filter(x => Math.abs(x.t - t) < 1000);
const nearest = (arr, t, tol) => { let b = null; for (const x of arr || []) { const d = Math.abs(x.t - t); if (Number.isFinite(x.v) && x.v >= 0 && d <= tol && (!b || d < Math.abs(b.t - t))) b = x; } return b; };
const newest = arr => { let b = null; for (const x of arr || []) if (Number.isFinite(x.v) && x.v >= 0 && (!b || x.t > b.t)) b = x; return b; };
const hav = (a, b) => { const R = 6371008.8, k = Math.PI / 180, dLa = (b[1] - a[1]) * k, dLo = (b[0] - a[0]) * k; const s = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * k) * Math.cos(b[1] * k) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(s))); };
const squash = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
// percentile of a flow from (percentile, flow) points, by straight lines between them; past the ends, half way to 0 or 100.
// A flow equal to two or more of the points (a dry channel that is dry most years) sits in the middle of them
function pctFrom(v, pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0]);
  if (v < P[0][1]) return P[0][0] / 2;
  if (v > P[P.length - 1][1]) return (P[P.length - 1][0] + 100) / 2;
  const eq = P.filter(x => x[1] === v);
  if (eq.length > 1) return (eq[0][0] + eq[eq.length - 1][0]) / 2;
  for (let i = 1; i < P.length; i++) if (v <= P[i][1]) return P[i][1] > P[i - 1][1] ? P[i - 1][0] + (P[i][0] - P[i - 1][0]) * (v - P[i - 1][1]) / (P[i][1] - P[i - 1][1]) : (P[i - 1][0] + P[i][0]) / 2;
  return P[P.length - 1][0];
}
// the WaterWatch class straight from the percentiles USGS gives (no interpolation): a split USGS gives no percentile for can't be
// made, so a short record with only the quartiles has no much-below or much-above
function clsFrom(v, pts) {
  const at = q => { const e = pts.find(x => x[0] === q); return e ? e[1] : null; };
  const p10 = at(10), p25 = at(25), p75 = at(75), p90 = at(90);
  if (p25 == null || p75 == null) return '';
  return p10 != null && v < p10 ? 'mlow' : v < p25 ? 'low' : v <= p75 ? 'norm' : p90 != null && v > p90 ? 'mhigh' : 'high';
}
// the WaterWatch-style class from the NWIS 10th, 25th, 75th and 90th percentiles, with no interpolation
const wwClass = (v, s) => v < s.p10 ? 'mlow' : v < s.p25 ? 'low' : v <= s.p75 ? 'norm' : v <= s.p90 ? 'high' : 'mhigh';
// NWIS codes that hold a flow back; e (estimated) is shown with a note, and Zfl and Dry are real zero flows
const BAD_Q = /^(ice|eqp|bkw|ssn|dis|mnt|fld|rat|pmp|tst|\*\*\*)/i;
// the words USGS's API uses for the same, and the codes
const BAD_API = /^(ice|eqp|equip|bkw|backwater|dis|mnt|maint|ssn|seasonal|rat|fld|flood|pmp|pump|tst|\*\*\*)/i;
const saysEst = g => String(g.q || '').split(',').some(x => /^(estimated|e)$/i.test(x.trim()));

const out = [];
const idCount = new Map();
for (const g of G) idCount.set(g.id, (idCount.get(g.id) || 0) + 1);
for (const g of G) {
  const r = {src: g.src, id: g.id, name: g.name, ok: g.ok, v: g.v, t: g.t, tIso: Number.isFinite(g.t) ? new Date(g.t).toISOString() : null, ageAtBuildMin: Number.isFinite(g.t) ? Math.round((built - g.t) / M) : null,
    tf: g.tf, tt0: g.tt0, sid: g.sid, pct: g.pct, pc: g.pc, med: g.med, nyr: g.nyr, pext: g.pext, v24: g.v24, tr: g.tr, rel: g.rel, nost: g.nost, issues: [], info: []};
  if (g.src === 'USGS') {
    const series = cont.get(g.id) || [], here = at(series, g.t), nw = (nwis.get(g.id) || {})['00060'] || [], nwHere = at(nw, g.t);
    const ln = latestBySite.get(g.id) || [];
    r.latestSeries = ln.length;
    if (ln.length > 1) r.info.push(`USGS lists ${ln.length} discharge series here`);
    if (g.ok) {
      if (!here.length) r.issues.push('api-no-reading-at-time');
      else if (!here.some(x => same(x.v, g.v))) { r.issues.push('api-value-differs'); r.apiAtT = here.map(x => x.raw); }
      else r.apiAtT = here[0].raw;
      if (here.length && here.some(x => x.q != null && String(x.q) !== '' && String(x.q) !== '[]')) r.apiQual = here.map(x => x.q);
      if (here.some(x => [].concat(x.q || []).flat().some(q => BAD_API.test(String(q))))) r.issues.push('usgs-flagged-shown');
      if (here.some(x => [].concat(x.q || []).flat().some(q => /^estimated$/i.test(String(q)))) && !saysEst(g)) r.issues.push('estimated-not-said');
      if (nwHere.length) {
        r.nwisAtT = nwHere.map(x => ({v: x.raw, q: x.q, m: x.m}));
        if (!nwHere.some(x => same(x.v, g.v))) r.issues.push('nwis-value-differs');
        const flagged = nwHere.filter(x => x.q.some(q => BAD_Q.test(q)) || x.nd);
        if (flagged.length) { r.issues.push('nwis-flagged'); r.nwisFlags = flagged.map(x => x.q.join(',')); }
        if (nwHere.some(x => x.q.includes('e'))) { if (saysEst(g)) r.info.push('NWIS marks it estimated, and the card says so'); else r.issues.push('estimated-not-said'); }
      } else if (nwisOk) r.info.push('no NWIS reading at the published time');
      const n1 = newest(series), n2 = newest(nw);
      const nn = [n1, n2].filter(Boolean).sort((a, b) => b.t - a.t)[0];
      if (nn) r.newerNowMin = Math.round((nn.t - g.t) / M);
      const n2all = nw.slice().sort((a, b) => b.t - a.t)[0];
      if (n2all && (n2all.nd || n2all.q.some(q => BAD_Q.test(q)))) { r.nwisNow = {v: n2all.raw, q: n2all.q, t: new Date(n2all.t).toISOString()}; r.issues.push('nwis-flagged-now'); }
      // a day earlier
      const want = nearest(series, g.t - DAY, 45 * M);
      if (want) {
        r.v24Expected = want.v;
        const d = g.v - want.v, rel = want.v > 0 ? d / want.v : d > 0 ? 1 : 0;
        r.trExpected = rel >= 0.1 && d >= 1 ? 'up' : rel <= -0.1 && d <= -1 ? 'down' : 'flat';
        if (g.v24 == null) r.issues.push('trend-missing');
        else if (!same(g.v24, want.v)) { const alt = (series || []).filter(x => Math.abs(x.t - (g.t - DAY)) <= 45 * M && same(x.v, g.v24)); r.issues.push(alt.length ? 'v24-other-reading' : 'v24-differs'); }
        if (g.tr && g.tr !== r.trExpected) r.issues.push('trend-class-differs');
      } else if (g.v24 != null) r.info.push('trend given, but no reading 24 h earlier found now');
    } else {
      // not shown as current: is there really no good reading in the last day? A gauge whose latest report USGS flags (ice, off
      // season...) is meant to be gray; if NWIS's latest report isn't flagged while the API's is, the two USGS services disagree
      const good = newest(nw.filter(x => !x.nd && !x.q.some(q => /ice|eqp|dis|ssn|mnt|bkw/i.test(q))));
      const last = nw.slice().sort((a, b) => b.t - a.t)[0];
      const apiFlag = String(g.q || '').split(',').some(x => BAD_API.test(x.trim()));
      const lastHeld = last && (last.nd || last.q.some(q => BAD_Q.test(q)) || !(Number.isFinite(last.v) && last.v >= 0));
      if (apiFlag && (!last || lastHeld)) r.info.push(`gray: USGS flags the latest report ${g.q}${last ? `, and so does NWIS (${last.q.join(',')})` : ''}`);
      else if (good && built - good.t < DAY - H) { r.issues.push(apiFlag ? 'usgs-api-and-nwis-disagree' : 'gray-but-nwis-has-reading'); r.nwisGood = {v: good.raw, t: new Date(good.t).toISOString(), q: good.q}; }
      if (last) r.nwisLast = {v: last.raw, q: last.q, t: new Date(last.t).toISOString()};
    }
    // water temperature
    const wt = (nwis.get(g.id) || {})['00010'] || [];
    if (g.tf != null) {
      const w = at(wt, g.tt0);
      if (!w.length) r.issues.push('temp-no-nwis-reading-at-time');
      else {
        const exp = w.map(x => Math.round(x.v * 1.8 + 32));
        r.tfExpected = exp;
        if (!exp.includes(g.tf)) r.issues.push('temp-differs');
        if (new Set(w.map(x => x.m)).size > 1) r.info.push(`temperature has ${new Set(w.map(x => x.m)).size} sensors: ${[...new Set(w.map(x => x.m))].join(' | ')}`);
      }
    } else if (g.ok) {
      const w = newest(wt.filter(x => !x.nd && x.v > -1 && x.v < 35));
      if (w && built - w.t < DAY - H) { r.issues.push('temp-missing'); r.tfNwis = Math.round(w.v * 1.8 + 32); }
    }
    // place and name
    const L = locs.get(g.id);
    if (L) {
      r.srcName = L.name;
      if (L.ll) { r.llDiffM = Math.round(hav([g.lng, g.lat], L.ll)); if (r.llDiffM > 50) r.issues.push('place-differs'); }
      if (squash(L.name) !== squash(g.name.replace(/, CO$/, ', CO'))) r.issues.push('name-differs');
      r.state = L.state;
    } else r.info.push('not found in monitoring-locations');
  } else {
    const rows = dwrByAb.get(g.id) || [], par = g.par || 'DISCHRG';
    r.dwrRows = rows.length; r.par = par;
    if (rows.length > 1) r.info.push(`DWR lists this station ${rows.length} times: ${rows.map(x => x.parameter).join(', ')}`);
    const row = rows.find(x => String(x.parameter || '').toUpperCase() === par) || rows[0];
    if (row) {
      r.dwrParam = row.parameter; r.dwrUnit = row.units; r.srcName = row.stationName; r.usgsStationId = row.usgsStationId || ''; r.dwrFlagB = row.flagB || null;
      if (!isFlow(row.parameter)) r.issues.push('dwr-not-discharge');
      if (row.units && !/^cfs$/i.test(String(row.units).trim())) r.issues.push('dwr-unit-not-cfs');
      if (g.ok && row.flagB && BADF.test(String(row.flagB)) && Number(row.measValue) === g.v) r.issues.push('dwr-flagged-shown');
      r.dwrRowNow = {v: row.measValue, t: row.measDateTime, offset: hasOffset(row.measDateTime)};
      if (Number.isFinite(row.longitude) && Number.isFinite(row.latitude)) { r.llDiffM = Math.round(hav([g.lng, g.lat], [row.longitude, row.latitude])); if (r.llDiffM > 50) r.issues.push('place-differs'); }
    } else r.issues.push('dwr-station-gone');
    const raw0 = dwrRaw.get(g.id) || {DISCHRG: [], temp: []}, raw = {DISCHRG: raw0.DISCHRG.filter(x => String(x.p || 'DISCHRG').toUpperCase() === par), temp: raw0.temp};
    if (g.ok) {
      const here = at(raw.DISCHRG, g.t);
      if (!here.length) {
        const near = nearest(raw.DISCHRG, g.t, 90 * M);
        r.issues.push(near && near.v === g.v ? 'dwr-raw-time-shifted' : 'dwr-no-raw-at-time');
        if (near) r.dwrNear = {v: near.v, s: near.s, dMin: Math.round((near.t - g.t) / M)};
      } else {
        if (!here.some(x => same(x.v, g.v))) {
          r.dwrAtT = here.map(x => x.v);
          // the raw series rounds to 3 significant figures, the station list to 2 decimals (225.27 there is 225 here)
          if (here.some(x => Number.isFinite(x.v) && Number.isFinite(g.v) && Number(g.v.toPrecision(3)) === Number(x.v.toPrecision(3)))) r.info.push(`DWR's raw series rounds ${g.v} to ${r.dwrAtT.join(', ')}`);
          else r.issues.push('dwr-raw-value-differs');
        }
        const fl = here.filter(x => (x.fa && String(x.fa).trim()) || (x.fb && String(x.fb).trim()));
        if (fl.length) { r.dwrFlags = fl.map(x => `${x.fa || ''}/${x.fb || ''}`); r.info.push('DWR flags on the published reading: ' + r.dwrFlags.join(' ')); }
        if (here.some(x => x.fb && BADF.test(String(x.fb)))) r.issues.push('dwr-flagged-shown');
      }
      const nn = newest(raw.DISCHRG);
      if (nn) r.newerNowMin = Math.round((nn.t - g.t) / M);
      const want = nearest(raw.DISCHRG, g.t - DAY, 45 * M);
      if (want) {
        r.v24Expected = want.v;
        const d = g.v - want.v, rel = want.v > 0 ? d / want.v : d > 0 ? 1 : 0;
        r.trExpected = rel >= 0.1 && d >= 1 ? 'up' : rel <= -0.1 && d <= -1 ? 'down' : 'flat';
        if (g.v24 == null) r.issues.push('trend-missing');
        else if (!same(g.v24, want.v)) { const alt = raw.DISCHRG.filter(x => Math.abs(x.t - (g.t - DAY)) <= 45 * M && same(x.v, g.v24)); r.issues.push(alt.length ? 'v24-other-reading' : 'v24-differs'); }
        if (g.tr && g.tr !== r.trExpected) r.issues.push('trend-class-differs');
      }
      if (g.tf != null) {
        const w = at(raw.temp, g.tt0);
        if (!w.length) r.issues.push('temp-no-raw-at-time');
        else {
          const exp = w.map(x => Math.round(/c/i.test(x.u) && !/f/i.test(x.u) ? x.v * 1.8 + 32 : x.v));
          r.tfExpected = exp; r.tempUnits = [...new Set(w.map(x => `${x.p} ${x.u}`))];
          if (!exp.includes(g.tf)) r.issues.push('temp-differs');
        }
      }
      // the same station at USGS, when DWR carries its number (the build keeps DWR only when USGS had no fresh reading)
      if (r.usgsStationId) {
        const nw = (nwis.get('USGS-' + String(r.usgsStationId).trim()) || {})['00060'] || [];
        const u = nearest(nw.filter(x => !x.nd), g.t, 20 * M);
        if (u) { r.usgsSame = {v: u.v, q: u.q, dMin: Math.round((u.t - g.t) / M)}; r.issues.push('usgs-twin-reporting'); }
      }
    } else {
      const nn = newest(raw.DISCHRG), bad = x => x && x.fb && BADF.test(String(x.fb));
      if (nn && bad(nn)) {
        r.info.push(`gray: DWR flags its newest reading (${nn.v} cfs, ${nn.s}) ${nn.fb}`);
        if (!g.q && built - nn.t < DAY - H) r.issues.push('gray-flag-not-named');
        const good = newest(raw.DISCHRG.filter(x => !bad(x)));
        if (good) r.dwrLastGood = {v: good.v, s: good.s};
      } else if (row && g.q && ((row.flagB && BADF.test(String(row.flagB))) || row.measValue == null)) {
        // DWR's latest report (the station list) is flagged or has no value: gray is meant, even with good readings earlier in the day
        r.info.push(`gray: DWR's latest report is flagged ${row.flagB}${row.measValue == null ? ' and has no value' : ''}`);
        if (nn) r.dwrLastGood = {v: nn.v, s: nn.s};
      } else if (nn && built - nn.t < DAY - H) { r.issues.push('gray-but-dwr-has-reading'); r.dwrGood = {v: nn.v, s: nn.s}; }
    }
  }
  // normal flows: recomputed from the statistics API, and checked against NWIS's own percentiles
  if (g.ok && g.sid) {
    const es = (normals.get(g.sid) || []).filter(e => (!e.pc || String(e.pc) === '00060') && (!e.comp || e.comp === 'percentile') && (!e.type || e.type === 'day_of_year') && (!e.toy || String(e.toy).endsWith(mmdd)));
    r.normalEntries = es.length;
    let best = null;
    for (const e of es) {
      const pts = (e.ps || []).map((q, i) => [Number(q), parseFloat((e.vs || [])[i])]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b >= 0);
      if (pts.length >= 3 && (!best || pts.length > best.pts.length)) best = {pts, n: Number(e.n) || 0, toy: e.toy};
    }
    if (best) {
      r.normPts = best.pts; r.normYears = best.n;
      const p = pctFrom(g.v, best.pts), med = (() => { const P = best.pts; const i = P.findIndex(x => x[0] >= 50); if (i <= 0) return P[0][1]; const [a, va] = P[i - 1], [b, vb] = P[i]; return va + (vb - va) * (50 - a) / ((b - a) || 1); })();
      const pcx = clsFrom(g.v, best.pts);
      r.pctExpected = r2(p); r.pcExpected = pcx; r.medExpected = r2(med);
      if (!Number.isFinite(g.pct) || Math.abs(g.pct - p) > 0.01) r.issues.push('pct-differs');
      if ((g.pc || '') !== pcx) r.issues.push('class-differs');
      if (!Number.isFinite(g.med) || Math.abs(g.med - med) > 0.01 * Math.max(1, med)) r.issues.push('median-differs');
      if (g.nyr !== best.n) r.issues.push('years-differ');
      if (best.n < 10) r.issues.push('few-years');
    } else if (g.pc) r.issues.push('class-without-stats-now');
    else if (!g.nost) r.info.push('no statistics now and none in the file');
    const nn = x => x == null || String(x).trim() === '' ? NaN : Number(x);
    const ns = (nwisStat.get(g.sid) || []).map(o => ({p05: nn(o.p05_va), p10: nn(o.p10_va), p20: nn(o.p20_va), p25: nn(o.p25_va), p50: nn(o.p50_va), p75: nn(o.p75_va), p80: nn(o.p80_va), p90: nn(o.p90_va), p95: nn(o.p95_va), n: nn(o.count_nu), yrs: `${o.begin_yr}-${o.end_yr}`, ts: o.ts_id, loc: o.loc_web_ds || ''}));
    if (ns.length) {
      r.nwisStat = ns;
      const s = ns[0];
      if ([s.p10, s.p25, s.p75, s.p90].every(Number.isFinite)) {
        r.pcNwis = wwClass(g.v, s);
        if (g.pc && r.pcNwis !== g.pc) r.issues.push('class-differs-from-nwis-stats');
        if (Number.isFinite(g.med) && Number.isFinite(s.p50) && s.p50 > 0) { r.medNwis = s.p50; r.medDiffPct = r2((g.med - s.p50) / s.p50 * 100); if (Math.abs(r.medDiffPct) > 10) r.issues.push('median-far-from-nwis'); }
      }
      if (ns.length > 1) r.info.push(`NWIS has ${ns.length} statistics series here`);
    }
  }
  if (g.ok && Number.isFinite(g.t) && built - g.t > 6 * H) r.issues.push('older-than-6h-at-build');
  if (idCount.get(g.id) > 1) r.issues.push('listed-twice-in-file');
  if (g.pa != null) r.info.push(`a run of equal percentiles, ${g.pa}th to ${g.pb}th`);
  if (g.q) r.q = g.q;
  out.push(r);
}

// USGS sites reporting good discharge (per NWIS) that the file doesn't show as current
const shown = new Set(USG.filter(g => g.ok).map(g => g.id));
const inFile = new Set(USG.map(g => g.id));
const missing = [];
for (const [site, o] of nwis) {
  const q = o['00060'];
  if (!q) continue;
  const good = newest(q.filter(x => !x.nd && !x.q.some(z => /ice|eqp|dis|ssn|mnt|bkw/i.test(z))));
  if (good && built - good.t < DAY - H && !shown.has(site)) missing.push({site, inFile: inFile.has(site), v: good.raw, t: new Date(good.t).toISOString(), q: good.q});
}
// DWR stations dropped because USGS reports the same station: how far apart are the two?
const twins = [];
for (const r of dwrRows) {
  if (!r.usgsStationId) continue;
  const id = 'USGS-' + String(r.usgsStationId).trim(), g = USG.find(x => x.id === id && x.ok);
  if (!g) continue;
  const dw = dwrRaw.get(r.abbrev);
  const rowT = parseDwrTime(r.measDateTime), rowV = Number(r.measValue);
  const nw = (nwis.get(id) || {})['00060'] || [];
  const u = nearest(nw.filter(x => !x.nd), rowT, 20 * M);
  if (u && Number.isFinite(rowV)) twins.push({abbrev: r.abbrev, usgs: id, dwr: rowV, usgsV: u.v, dMin: Math.round((u.t - rowT) / M), diffPct: u.v > 0 ? r2((rowV - u.v) / u.v * 100) : null});
  void dw;
}

// ---------- 6. the cards' own requests for a few gauges, saved for an offline replay in the page ----------
const PREF = ['USGS-06752000', 'USGS-06701900', 'USGS-09085000', 'USGS-07091200', 'USGS-06741510', 'USGS-09070500', 'USGS-06620000', 'USGS-09163500'];
const okU = USG.filter(g => g.ok && g.pc);
const pick = [];
for (const id of PREF) { const g = okU.find(x => x.id === id); if (g && pick.length < 4) pick.push(g); }
for (const g of okU) { if (pick.length >= 4) break; if (!pick.includes(g)) pick.push(g); }
const okD = DWG.filter(g => g.ok);
for (const g of okD.filter(x => x.tf != null).concat(okD)) { if (pick.filter(x => x.src === 'DWR').length >= 3) break; if (!pick.includes(g)) pick.push(g); }
const NWPS = 'https://api.water.noaa.gov/nwps/v1';
const nwpsList = tableRows(live.gauges.nwps);
const replay = {now: NOW, built, gauges: []};
for (const g of pick) {
  const rec = {id: g.id, src: g.src};
  if (g.src === 'USGS') {
    rec.series = await get(`${API}/continuous/items?f=json&monitoring_location_id=${encodeURIComponent(g.id)}&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=${encodeURIComponent(`${iso(NOW - 7 * DAY)}/..`)}`);
    rec.latest = await get(`${API}/latest-continuous/items?f=json&monitoring_location_id=${encodeURIComponent(g.id)}&limit=50`);
  } else {
    const day = ms => { const p = denverParts(ms); return `${p.month}/${p.day}/${p.year}`; };
    rec.series = await get(`${DWRB}/telemetrytimeserieshour/?format=json&abbrev=${encodeURIComponent(g.id)}&parameter=DISCHRG&startDate=${day(NOW - 7 * DAY)}&endDate=${day(NOW + DAY)}&pageSize=5000`);
  }
  rec.forecasts = {};
  for (const x of nwpsList) {
    if (!x.fc || hav([g.lng, g.lat], [x.lng, x.lat]) > 3000) continue;
    rec.forecasts[x.lid] = await get(`${NWPS}/gauges/${encodeURIComponent(x.lid)}/stageflow/forecast`);
  }
  replay.gauges.push(rec);
}
save('replay.json', replay);

// ---------- 7. the report ----------
const count = k => out.filter(r => r.issues.includes(k)).length;
const ISSUES = [...new Set(out.flatMap(r => r.issues))].sort();
const summary = {
  now: new Date(NOW).toISOString(), built: live.gauges.built, fileAgeMin: Math.round((NOW - built) / M), mmdd, status: live.gauges.status, partial: live.gauges.partial,
  gauges: G.length, usgs: USG.length, dwrCount: DWG.length, flaggedGray: G.filter(g => !g.ok && String(g.q || '').split(',').some(x => BAD_API.test(x.trim()))).length, estimatedShown: G.filter(g => g.ok && g.q).length, ties: G.filter(g => g.pa != null).length, ok: G.filter(g => g.ok).length, okUsgs: USG.filter(g => g.ok).length, okDwr: DWG.filter(g => g.ok).length,
  withClass: G.filter(g => g.pc).length, withTemp: G.filter(g => g.tf != null).length, withTrend: G.filter(g => g.tr).length,
  sources: {usgsApi: API, latestSeries: latest.feats.length, latestSites: latestBySite.size, latestMatched: latest.matched, latestTruncated: latest.truncated, contCurPages: contCur.pages, contDayPages: contDay.pages,
    locations: locs.size, normalsSites: normals.size, normalsWanted: sids.length, nwisRequestsOk: nwisOk, nwisSites: nwis.size, nwisStatSites: nwisStat.size, nwisStatFail, dwrRows: dwrRows.length, dwrStations: dwrByAb.size,
    dwrRowsAsBuilt: ((dwrAsBuilt && dwrAsBuilt.ResultList) || []).length, dwrRawStations: dwrRaw.size, usgsApiRateLimited: usgsApiBlocked},
  issueCounts: Object.fromEntries(ISSUES.map(k => [k, count(k)])),
  dwr: {keys: dwrKeys, parameters: tally(dwrRows, 'parameter'), units: tally(dwrRows, 'units'), timeHasOffset: dwrRows.length ? dwrRows.filter(r => hasOffset(r.measDateTime)).length : 0, duplicates: [...dwrByAb].filter(([, v]) => v.length > 1).map(([k, v]) => ({abbrev: k, rows: v.map(x => ({parameter: x.parameter, measValue: x.measValue, units: x.units, measDateTime: x.measDateTime}))}))},
  missing, twins, notes,
  samples: {latest: latestSample, continuous: contSample, location: locSample, normals: normalsSample, nwis: nwisSample, dwrRow: dwrRows[0] || null, dwrRaw: dwrRawSample}
};
save('report.json', {summary, gauges: out});
save('requests.json', reqs);

const lines = [`# Gauge audit, ${summary.now}`, '', `Published file built ${summary.built} (${summary.fileAgeMin} min before this check), date ${mmdd}. Status: ${JSON.stringify(summary.status)}.`, '',
  `${summary.gauges} gauges: ${summary.usgs} USGS (${summary.okUsgs} current), ${summary.dwrCount} DWR (${summary.okDwr} current). ${summary.flaggedGray} gray gauges whose latest report USGS or DWR flags (ice, off season, equipment...); ${summary.estimatedShown} shown with a note (estimated, zero flow). ${summary.withClass} have a normal-flow class, ${summary.withTemp} a water temperature, ${summary.withTrend} a trend.`, '',
  '## Sources reached', '', '```', JSON.stringify(summary.sources, null, 1), '```', '', '## Issue counts', '', ...ISSUES.map(k => `- ${k}: ${count(k)}`), ''];
for (const k of ISSUES) {
  lines.push(`### ${k}`, '');
  for (const r of out.filter(x => x.issues.includes(k)).slice(0, 15)) lines.push(`- ${r.src} ${r.id} ${r.name}: v ${r.v} at ${r.tIso}; ${JSON.stringify(Object.fromEntries(Object.entries(r).filter(([kk]) => !['src', 'id', 'name', 'v', 't', 'tIso', 'issues', 'normPts', 'nwisStat'].includes(kk))))}`);
  lines.push('');
}
lines.push('## USGS sites with a good reading the file does not show as current', '', ...missing.slice(0, 40).map(m => `- ${m.site} ${m.v} cfs at ${m.t} (${m.q.join(',')})${m.inFile ? ', in the file but gray' : ', not in the file'}`), '');
lines.push('## DWR and USGS reporting the same station', '', ...twins.slice(0, 60).map(x => `- ${x.abbrev} / ${x.usgs}: DWR ${x.dwr}, USGS ${x.usgsV} (${x.dMin} min apart), ${x.diffPct}%`), '');
lines.push('## DWR station list', '', '```', JSON.stringify(summary.dwr, null, 1).slice(0, 6000), '```', '', '## Notes', '', ...notes.map(n => `- ${n}`), '');
lines.push('## Requests', '', ...reqs.map(q => `- ${q.status} ${q.ms ?? ''} ms ${q.url}${q.err ? ` — ${q.err}` : ''}${q.rate ? ` ${JSON.stringify(q.rate)}` : ''}`));
save('report.md', lines.join('\n'));
log(`done: ${ISSUES.map(k => `${k} ${count(k)}`).join(', ')}`);
