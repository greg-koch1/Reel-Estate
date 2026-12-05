// One-off scoping for PMTiles (item 2 of the December 2026 architecture review), run by .github/workflows/scope.yml on GitHub's
// runners, which can reach the agency services (Claude's workspace can't). For each static layer the page loads per map tile or asks
// about on every click, it records the service's metadata and terms, the feature count over Colorado, a download of the features with
// the fields the page uses, and the size of a PMTiles archive tippecanoe makes from them. It also compares USGS EPQS elevations with
// the terrain tiles the page already loads, and sizes NHDPlus HR's bulk downloads for Colorado. Writes results.json and report.md.
//
//   node scope/measure.mjs <out folder>
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {loadReelData} from '../build/build.mjs';

const OUT = path.resolve(process.argv[2] || 'scope-out');
for (const d of ['geo', 'pmtiles']) fs.mkdirSync(path.join(OUT, d), {recursive: true});
const RD = loadReelData(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
const {SVC, CO_BBOX} = RD.url;
const [W, S, E, N] = CO_BBOX.split(',').map(Number);
const ENV = `geometry=${encodeURIComponent(`${W},${S},${E},${N}`)}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects`;
const UA = 'ReelEstate-scope (+https://github.com/greg-koch1/Reel-Estate)';
const LAYER_MS = 12 * 60e3, MAX_FEATS = 400000, START = Date.now();
const log = (...a) => console.log(`[${((Date.now() - START) / 1000).toFixed(0).padStart(5)} s]`, ...a);

async function get(url, {ms = 60000, method = 'GET', body, tries = 3} = {}) {
  for (let a = 1; ; a++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms), t0 = Date.now();
    try {
      const r = await fetch(url, {method, body, signal: c.signal, headers: {'User-Agent': UA, ...(body ? {'Content-Type': 'application/x-www-form-urlencoded'} : {})}});
      const buf = Buffer.from(await r.arrayBuffer());
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), {status: r.status});
      return {buf, ms: Date.now() - t0, status: r.status, headers: r.headers};
    } catch (e) {
      if (a >= tries || e.status === 404) throw e;
      await new Promise(res => setTimeout(res, 2000 * a));
    } finally { clearTimeout(t); }
  }
}
async function getJSON(url, o) {
  const r = await get(url, o), j = JSON.parse(r.buf.toString('utf8'));
  if (j && j.error) throw new Error(`ArcGIS error ${j.error.code}: ${j.error.message}`);
  return {j, ms: r.ms, bytes: r.buf.length};
}
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---------- the static layers: what the page draws per tile or asks on every click ----------
const MVUM_FIELDS = 'objectid,name,id,symbol,mvum_symbol_name,seasonal,passengervehicle,passengervehicle_datesopen,highclearancevehicle,highclearancevehicle_datesopen,atv,atv_datesopen,motorcycle,motorcycle_datesopen,operationalmaintlevel,surfacetype';
const WILD = [80, 81, 82, 83, 84, 85, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 19, 20, 21, 22, 93, 94, 95, 199, 200, 201, 202, 203, 147, 148, 160];
const WDEF = {34: "ACTIVITYCO IS NULL OR ACTIVITYCO NOT LIKE 'MD%'", 40: "ACTIVITYCO IS NULL OR ACTIVITYCO NOT LIKE 'MD%'"};
const REGS = [11, 12, 13, 15, 16, 17, 19, 20, 21, 22, 24, 25, 26, 27, 29, 30, 31, 32];
const LAYERS = [
  {key: 'trails_usfs', host: 'fs', url: `${SVC.usfs}/0`, fields: 'trail_name,trail_no,trail_class,allowed_terra_use,gis_miles', off: 0.00001, z: [9, 14],
    uses: 'National Forest trails layer (per tile from zoom 10.5); Trail row'},
  {key: 'mvum', host: 'fs', url: `${SVC.mvum}/1`, fields: MVUM_FIELDS, off: 0.00001, z: [9, 14], uses: 'Forest roads open today (per tile from zoom 10); Roads row'},
  {key: 'norwest', host: 'fs', url: `${SVC.norwest}/2`, where: 's1_93_11 > -50', fields: 's1_93_11,gnis_name', off: 0.00002, z: [8, 13],
    uses: 'Summer water temperature (per tile from zoom 10); Water row'},
  {key: 'trails_nps', host: 'nps', url: `${SVC.nps}/0`, fields: 'TRLNAME,TRLCLASS,TRLUSE,UNITNAME,SEASONAL,SEASDESC', off: 0.00001, z: [9, 14],
    uses: 'National Park trails layer (per tile from zoom 10.5); Trail row'},
  {key: 'trails_tnm', host: 'tnm', url: `${SVC.tnm}/37`, fields: 'name,trailnumber,hikerpedestrian,packsaddle,bicycle,motorcycle,ohvover50inches,lengthmiles,primarytrailmaintainer',
    off: 0.00001, z: [9, 14], uses: 'Other trails layer (server images from zoom 10); Trail row'},
  {key: 'nhdplus_hr', host: 'hydro', url: `${SVC.hr}/3`, where: 'slope >= 0 AND (gnis_name IS NOT NULL OR streamorde >= 3)', fields: 'gnis_name,fcode,slope,qama,streamorde',
    off: 0.00001, z: [9, 14], countAll: true, uses: 'Stream steepness (per tile from zoom 11); Water row slope and modeled flow'},
  {key: 'nhd_flowline', host: 'hydro', url: `${SVC.nhd}/6`, fields: 'gnis_name,fcode', countOnly: true, uses: 'Water row stream name and intermittent flag'},
  {key: 'sma', host: 'blm', url: `${SVC.sma}/1`, fields: 'ADMIN_AGENCY_CODE,ADMIN_UNIT_NAME', off: 0.000005, z: [5, 14], poly: true,
    uses: 'Public land layer (cached server tiles); Land row agency'},
  {key: 'cpw_land', host: 'cpw', url: `${SVC.land}/0`, fields: 'PropName,PropType,CPW_URL', off: 0.000005, z: [6, 14], poly: true,
    uses: 'CPW wildlife areas and access (server images from zoom 6); Land row'},
  {key: 'regs_lines', host: 'cpw', url: `${SVC.nd}/5`, fields: 'LOC_ID', off: 0.00001, z: [7, 14], uses: 'Water row special regulations (stretches)'},
  {key: 'regs_areas', host: 'cpw', url: `${SVC.nd}/12`, fields: 'LOC_ID', off: 0.00001, z: [7, 14], poly: true, uses: 'Water row special regulations (lakes)'},
  ...REGS.map(id => ({key: `regsmap_${id}`, group: 'regs_display', host: 'cpw', url: `${SVC.fish}/${id}`, fields: '*', off: 0.00001, z: [7, 14],
    uses: 'Special regulations layer (server images from zoom 7)'})),
  {key: 'hph_cutthroat', host: 'agol', url: `${SVC.hph}/0`, fields: 'OBJECTID', off: 0.00002, z: [7, 13], poly: true, uses: 'Native cutthroat layer (per tile from zoom 9); Water row'},
  {key: 'hph_native', host: 'agol', url: `${SVC.hph}/2`, fields: 'OBJECTID', off: 0.00002, z: [7, 13], poly: true, uses: 'Native species waters (per tile from zoom 10); Water row'},
  ...WILD.map(id => ({key: `wild_${id}`, group: 'wildlife', host: 'agol', url: `${SVC.species}/${id}`, where: WDEF[id], fields: 'FID', off: 0.00005, z: [5, 12],
    uses: 'Wildlife layers (statewide GeoJSON today); Wildlife row'})),
  {key: 'parcels', host: 'parcels', url: `${SVC.parcels}/0`, countOnly: true, uses: 'Stays live: property lines and owners'}
];
// second run (SCOPE_SET=2): the land layer one feature per request, every NHDPlus HR flowline kept at zoom 14 only for clicks
const SET2 = [
  {key: 'sma', host: 'blm', url: `${SVC.sma}/1`, fields: 'ADMIN_AGENCY_CODE,ADMIN_UNIT_NAME', off: 0.00002, z: [5, 14], poly: true, batch: 1, ms: 600000,
    uses: 'Public land layer (cached server tiles); Land row agency'},
  {key: 'sma_limited', host: 'blm2', url: 'https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_LimitedScale/MapServer/1', fields: 'ADMIN_AGENCY_CODE,ADMIN_UNIT_NAME',
    off: 0.00002, z: [5, 14], poly: true, batch: 1, ms: 600000, uses: 'Alternative source for the land layer'},
  {key: 'nhdplus_hr_all', host: 'hydro', url: `${SVC.hr}/3`, fields: 'gnis_name,fcode', off: 0.00001, z: [14, 14], maxFeats: 1100000,
    uses: 'Every flowline, for the Water row name and intermittent flag (zoom 14 only, not drawn)'},
  {key: 'cpw_admin', host: 'agol', url: 'https://services5.arcgis.com/ttNGmDvKQA7oeDQ3/ArcGIS/rest/services/CPWAdminData/FeatureServer/5', countOnly: true,
    uses: 'CPW managed properties in CPW\'s admin data (terms check)'}
];
const SET3 = [
  {key: 'streams_all', host: 'hydro', url: `${SVC.hr}/3`, fields: 'gnis_name,fcode,slope,qama,streamorde', off: 0.00001, z: [9, 14], grid: 0.5, maxFeats: 1200000,
    smallMinzoom: 13, uses: 'Every flowline: steepness layer, Water row name, intermittent flag, slope and flow (small unnamed streams from zoom 13)'},
  {key: 'sma', host: 'blm', url: `${SVC.sma}/1`, fields: 'ADMIN_AGENCY_CODE,ADMIN_UNIT_NAME', off: 0.00002, z: [5, 13], poly: true, batch: 1, ms: 600000, variants: [[5, 12], [5, 11]],
    uses: 'Public land layer and the Land row agency'}
];
if (process.env.SCOPE_SET === '2') LAYERS.splice(0, LAYERS.length, ...SET2);
if (process.env.SCOPE_SET === '3') LAYERS.splice(0, LAYERS.length, ...SET3);

// ArcGIS JSON geometry to GeoJSON, for services without f=geojson (rings kept in one polygon; good enough for sizing)
function esriToGeo(g) {
  if (!g) return null;
  if (g.x != null) return {type: 'Point', coordinates: [g.x, g.y]};
  if (g.points) return {type: 'MultiPoint', coordinates: g.points};
  if (g.paths) return {type: 'MultiLineString', coordinates: g.paths};
  if (g.rings) return {type: 'Polygon', coordinates: g.rings};
  return null;
}

const results = {started: new Date(START).toISOString(), bbox: CO_BBOX, layers: {}, groups: {}, services: {}, epqs: [], hu4: [], notes: []};
const save = () => fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));

async function measure(L) {
  const R = results.layers[L.key] = {url: L.url, uses: L.uses, group: L.group || null, z: L.z || null};
  try {
    const {j: meta} = await getJSON(`${L.url}?f=json`, {ms: 60000});
    Object.assign(R, {name: meta.name, geometry: meta.geometryType, maxRecordCount: meta.maxRecordCount, edited: meta.editingInfo && meta.editingInfo.lastEditDate || null,
      copyrightText: strip(meta.copyrightText).slice(0, 600), description: strip(meta.description).slice(0, 400)});
    const where = encodeURIComponent(L.where || '1=1');
    const c = await getJSON(`${L.url}/query?where=${where}&${ENV}&returnCountOnly=true&f=json`, {ms: 180000});
    R.count = c.j.count; R.countMs = c.ms;
    if (L.countAll) R.countAll = (await getJSON(`${L.url}/query?where=1%3D1&${ENV}&returnCountOnly=true&f=json`, {ms: 180000})).j.count;
    log(L.key, 'count', R.count, R.countAll != null ? `(all ${R.countAll})` : '');
    save();
    if (L.countOnly || !R.count) return;
    // the object ids, then the features in batches, three requests at a time, until done or out of time
    let ids;
    if (L.grid) {
      // list ids cell by cell, then drop the repeats from features crossing cell edges
      const cells = [], seen = new Set();
      for (let x = W; x < E; x += L.grid) for (let y = S; y < N; y += L.grid) cells.push([x, y, Math.min(x + L.grid, E), Math.min(y + L.grid, N)]);
      let ci = 0, cellFails = 0;
      await Promise.all([1, 2, 3].map(async () => {
        while (ci < cells.length) {
          const c = cells[ci++], env = `geometry=${encodeURIComponent(c.join(','))}&geometryType=esriGeometryEnvelope&inSR=4326&spatialRel=esriSpatialRelIntersects`;
          try { for (const id of (await getJSON(`${L.url}/query?where=${where}&${env}&returnIdsOnly=true&f=json`, {ms: 300000})).j.objectIds || []) seen.add(id); }
          catch (e) { cellFails++; log(L.key, 'cell failed', c.join(','), e.message); }
        }
      }));
      ids = [...seen].sort((a, b) => a - b);
      Object.assign(R, {cells: cells.length, cellFails});
      log(L.key, `${cells.length} cells listed ${ids.length} ids`);
    } else ids = ((await getJSON(`${L.url}/query?where=${where}&${ENV}&returnIdsOnly=true&f=json`, {ms: 300000})).j.objectIds || []).sort((a, b) => a - b);
    const batch = L.batch || Math.max(50, Math.min(meta.maxRecordCount || 1000, L.poly ? 250 : 500));
    const chunks = [];
    for (let i = 0; i < ids.length; i += batch) chunks.push(ids.slice(i, i + batch));
    const file = path.join(OUT, 'geo', `${L.key}.ndjson`), fd = fs.openSync(file, 'w'), t0 = Date.now();
    let next = 0, feats = 0, raw = 0, reqs = 0, fails = 0, capped = false, geojson = true, small = 0;
    const worker = async () => {
      while (next < chunks.length) {
        if (Date.now() - t0 > LAYER_MS || feats >= (L.maxFeats || MAX_FEATS)) { capped = true; return; }
        const ch = chunks[next++];
        const body = `objectIds=${ch.join(',')}&outFields=${encodeURIComponent(L.fields)}&returnGeometry=true&outSR=4326${L.off ? `&maxAllowableOffset=${L.off}` : ''}&geometryPrecision=6&f=${geojson ? 'geojson' : 'json'}`;
        try {
          const r = await get(`${L.url}/query`, {method: 'POST', body, ms: L.ms || 180000});
          reqs++; raw += r.buf.length;
          const j = JSON.parse(r.buf.toString('utf8'));
          if (j.error) { if (geojson) { geojson = false; next--; continue; } throw new Error(j.error.message); }
          let s = '';
          for (const f of j.features || []) {
            const g = geojson ? f.geometry : esriToGeo(f.geometry);
            if (!g) continue;
            const pr = (geojson ? f.properties : f.attributes) || {}, ft = {type: 'Feature', properties: pr, geometry: g};
            // small unnamed streams only at the deepest zooms, where clicks read them
            if (L.smallMinzoom && !pr.gnis_name && !(Number(pr.streamorde) >= 3)) { ft.tippecanoe = {minzoom: L.smallMinzoom}; small++; }
            s += JSON.stringify(ft) + '\n';
            feats++;
          }
          fs.writeSync(fd, s);
        } catch (e) { fails++; if (fails <= 3) log(L.key, 'batch failed:', e.message); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    fs.closeSync(fd);
    const size = fs.statSync(file).size;
    const gz = zlib.gzipSync(fs.readFileSync(file)).length;
    Object.assign(R, {small, ids: ids.length, downloaded: feats, batches: chunks.length, batchesDone: Math.min(next, chunks.length), reqs, fails, capped, geojson,
      dlMs: Date.now() - t0, rawMB: +(raw / 1e6).toFixed(2), ndjsonMB: +(size / 1e6).toFixed(2), gzMB: +(gz / 1e6).toFixed(2), file});
    log(L.key, `downloaded ${feats} of ${ids.length} in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${R.ndjsonMB} MB${capped ? ' (capped)' : ''}`);
    save();
    if (!L.group) tile(L.key, [[L.key, file]], L.z, L.poly, R);
    for (const v of L.variants || []) { const V = R[`z${v[0]}_${v[1]}`] = {}; tile(`${L.key}_z${v[0]}_${v[1]}`, [[L.key, file]], v, L.poly, V); }
  } catch (e) { R.error = String(e.message || e); log(L.key, 'error', R.error); }
  save();
}

// a PMTiles archive from features, the way a weekly build would make it
function tile(name, files, z, poly, into) {
  const out = path.join(OUT, 'pmtiles', `${name}.pmtiles`), t0 = Date.now();
  const args = ['-o', out, '--force', '-q', '-Z', String(z[0]), '-z', String(z[1]), '--extend-zooms-if-still-dropping',
    ...(poly ? ['--coalesce-densest-as-needed', '--detect-shared-borders'] : ['--drop-densest-as-needed'])];
  for (const [layer, file] of files) if (fs.existsSync(file) && fs.statSync(file).size) args.push('-L', `${layer}:${file}`);
  if (!args.includes('-L')) return;
  try {
    execFileSync('tippecanoe', args, {stdio: ['ignore', 'pipe', 'pipe'], timeout: 25 * 60e3, maxBuffer: 1 << 26});
    into.pmtilesMB = +(fs.statSync(out).size / 1e6).toFixed(2);
    into.tileMs = Date.now() - t0;
    // a layer only partly downloaded: scale up by features
    if (into.capped && into.downloaded) into.pmtilesMBest = +(into.pmtilesMB * into.count / into.downloaded).toFixed(1);
    log(name, 'PMTiles', into.pmtilesMB, 'MB', into.pmtilesMBest ? `(about ${into.pmtilesMBest} MB for all)` : '');
  } catch (e) { into.tileError = String(e.stderr || e.message).slice(0, 400); log(name, 'tippecanoe failed', into.tileError); }
}

// ---------- terms: copyright and license text for each service ----------
async function terms(L) {
  const svc = L.url.replace(/\/\d+$/, '');
  if (results.services[svc]) return;
  const T = results.services[svc] = {};
  try {
    const {j} = await getJSON(`${svc}?f=json`);
    T.copyrightText = strip(j.copyrightText).slice(0, 600);
    T.description = strip(j.serviceDescription || j.description).slice(0, 600);
    if (j.serviceItemId) {
      T.item = j.serviceItemId;
      const it = (await getJSON(`https://www.arcgis.com/sharing/rest/content/items/${j.serviceItemId}?f=json`)).j;
      T.licenseInfo = strip(it.licenseInfo).slice(0, 1500); T.accessInformation = strip(it.accessInformation).slice(0, 400);
    }
  } catch (e) { T.error = String(e.message || e); }
  for (const u of [`${svc}/info/iteminfo?f=pjson`, `${L.url}/iteminfo?f=pjson`]) {
    try {
      const {j} = await getJSON(u, {tries: 1});
      if (j && (j.licenseInfo || j.accessInformation)) { T.iteminfo = u; T.licenseInfo = T.licenseInfo || strip(j.licenseInfo).slice(0, 1500); T.accessInformation = T.accessInformation || strip(j.accessInformation).slice(0, 400); break; }
    } catch (e) { /* not offered */ }
  }
}

// ---------- elevation: USGS EPQS against the terrain tiles the page already loads ----------
function pngRGB(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let p = 8, w = 0, h = 0, ct = 0;
  const idat = [];
  while (p + 8 <= buf.length) {
    const len = dv.getUint32(p), type = buf.toString('latin1', p + 4, p + 8), d = p + 8;
    if (type === 'IHDR') { w = dv.getUint32(d); h = dv.getUint32(d + 4); ct = buf[d + 9]; }
    else if (type === 'IDAT') idat.push(buf.subarray(d, d + len));
    else if (type === 'IEND') break;
    p = d + len + 4;
  }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), row = w * bpp, px = Buffer.alloc(h * row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const a = x >= bpp ? px[y * row + x - bpp] : 0, b = y ? px[(y - 1) * row + x] : 0, c = x >= bpp && y ? px[(y - 1) * row + x - bpp] : 0;
      let v = raw[y * (row + 1) + 1 + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const s = a + b - c, pa = Math.abs(s - a), pb = Math.abs(s - b), pc = Math.abs(s - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[y * row + x] = v & 255;
    }
  }
  return {w, h, bpp, px};
}
async function terrarium(lng, lat, z) {
  const n = 2 ** z, r = lat * Math.PI / 180, xf = (lng + 180) / 360 * n, yf = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  const x = Math.floor(xf), y = Math.floor(yf), t = pngRGB((await get(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`)).buf);
  const i = (Math.min(255, Math.floor((yf - y) * 256)) * 256 + Math.min(255, Math.floor((xf - x) * 256))) * t.bpp;
  return t.px[i] * 256 + t.px[i + 1] + t.px[i + 2] / 256 - 32768;
}
const PTS = [['Big South trailhead', 40.62808, -105.80445], ['Longs Peak summit', 40.25493, -105.61515], ['Bear Lake', 40.31334, -105.64764],
  ['Poudre Canyon mouth', 40.6644, -105.2242], ['Pikes Peak summit', 38.84052, -105.0442], ['Black Canyon floor', 38.5596, -107.6870],
  ['Denver', 39.7392, -104.9903], ['Maroon Lake', 39.0985, -106.9408], ['Cheesman Canyon', 39.2128, -105.2794], ['Rio Grande at Del Norte', 37.6786, -106.3539]];
async function elevation() {
  await Promise.all(PTS.map(async ([name, lat, lng]) => {
    const row = {name, lat, lng};
    try { const t0 = Date.now(); const {j} = await getJSON(`https://epqs.nationalmap.gov/v1/json?x=${lng}&y=${lat}&wkid=4326&units=Meters&includeDate=false`, {ms: 60000}); row.epqs = Number(j.value); row.epqsMs = Date.now() - t0; } catch (e) { row.epqsError = String(e.message); }
    for (const z of [12, 14, 15]) { try { row[`z${z}`] = +(await terrarium(lng, lat, z)).toFixed(1); } catch (e) { row[`z${z}Error`] = String(e.message); } }
    results.epqs.push(row);
  }));
  save();
}

// ---------- NHDPlus HR bulk downloads covering Colorado ----------
async function hu4() {
  try {
    const {j} = await getJSON(`https://hydro.nationalmap.gov/arcgis/rest/services/wbd/MapServer/2/query?where=1%3D1&${ENV}&returnGeometry=false&outFields=huc4,name&f=json`, {ms: 120000});
    for (const f of j.features || []) {
      const h = f.attributes.huc4 || f.attributes.HUC4, row = {huc4: h, name: f.attributes.name || f.attributes.NAME};
      for (const u of [`https://prd-tnm.s3.amazonaws.com/StagedProducts/Hydrography/NHDPlusHR/Beta/GDB/NHDPLUS_H_${h}_HU4_GDB.zip`,
        `https://prd-tnm.s3.amazonaws.com/StagedProducts/Hydrography/NHDPlusHR/VPU/Current/GDB/NHDPLUS_H_${h}_HU4_GDB.zip`]) {
        try { const r = await fetch(u, {method: 'HEAD', headers: {'User-Agent': UA}}); if (r.ok) { row.url = u; row.mb = +(Number(r.headers.get('content-length')) / 1e6).toFixed(0); break; } row[`status_${u.includes('/Beta/') ? 'beta' : 'current'}`] = r.status; } catch (e) { /* next */ }
      }
      results.hu4.push(row);
    }
  } catch (e) { results.notes.push(`HU4 lookup failed: ${e.message}`); }
  save();
}

// ---------- run: hosts side by side, layers on one host one after another ----------
const hosts = {};
for (const L of LAYERS) (hosts[L.host] = hosts[L.host] || []).push(L);
const SECOND = Boolean(process.env.SCOPE_SET);   // later runs skip elevation, HU4 sizes and the grouped archives
await Promise.all([
  ...Object.values(hosts).map(async list => { for (const L of list) { await terms(L); await measure(L); } }),
  ...(SECOND ? [] : [elevation(), hu4()])
]);
// grouped archives: the 33 wildlife layers in one, the 18 regulation map layers in one
for (const [g, z, poly] of SECOND ? [] : [['wildlife', [5, 12], true], ['regs_display', [7, 14], false]]) {
  const members = LAYERS.filter(L => L.group === g), G = results.groups[g] = {layers: members.length};
  G.count = members.reduce((a, L) => a + (results.layers[L.key].count || 0), 0);
  G.downloaded = members.reduce((a, L) => a + (results.layers[L.key].downloaded || 0), 0);
  G.ndjsonMB = +members.reduce((a, L) => a + (results.layers[L.key].ndjsonMB || 0), 0).toFixed(2);
  G.capped = members.some(L => results.layers[L.key].capped);
  tile(g, members.map(L => [L.key, path.join(OUT, 'geo', `${L.key}.ndjson`)]), z, poly, G);
}
results.finished = new Date().toISOString();
results.minutes = +((Date.now() - START) / 60e3).toFixed(1);
save();

// ---------- report ----------
const fmt = v => v == null ? '' : String(v);
let md = `# PMTiles scoping measurements\n\nRun ${results.started} to ${results.finished} (${results.minutes} min) on GitHub's runner, over Colorado's box ${CO_BBOX}.\n\n`;
md += '| Layer | Count | Downloaded | GeoJSON MB | gzip MB | Download s | PMTiles MB | Zooms | Note |\n|---|---|---|---|---|---|---|---|---|\n';
for (const [k, R] of Object.entries(results.layers)) {
  md += `| ${k} | ${fmt(R.count)}${R.countAll != null ? ` (all ${R.countAll})` : ''} | ${fmt(R.downloaded)} | ${fmt(R.ndjsonMB)} | ${fmt(R.gzMB)} | ${R.dlMs ? (R.dlMs / 1000).toFixed(0) : ''} | ${fmt(R.pmtilesMB)}${R.pmtilesMBest ? ` (≈${R.pmtilesMBest} all)` : ''} | ${R.z ? R.z.join('–') : ''} | ${[R.capped ? 'capped' : '', R.error || '', R.tileError ? 'tippecanoe: ' + R.tileError.slice(0, 80) : '', R.fails ? `${R.fails} failed batches` : ''].filter(Boolean).join('; ')} |\n`;
}
md += '\n## Grouped archives\n\n| Archive | Layers | Count | GeoJSON MB | PMTiles MB |\n|---|---|---|---|---|\n';
for (const [g, G] of Object.entries(results.groups)) md += `| ${g} | ${G.layers} | ${G.count} | ${G.ndjsonMB} | ${fmt(G.pmtilesMB)}${G.capped ? ' (capped)' : ''} |\n`;
md += '\n## Elevation: EPQS vs terrain tiles (meters)\n\n| Spot | EPQS | z12 | z14 | z15 | EPQS s |\n|---|---|---|---|---|---|\n';
for (const r of results.epqs) md += `| ${r.name} | ${fmt(r.epqs)} | ${fmt(r.z12)} | ${fmt(r.z14)} | ${fmt(r.z15)} | ${r.epqsMs ? (r.epqsMs / 1000).toFixed(1) : r.epqsError || ''} |\n`;
md += '\n## NHDPlus HR bulk downloads (HU4)\n\n';
for (const r of results.hu4) md += `- ${r.huc4} ${r.name}: ${r.mb != null ? r.mb + ' MB' : 'no file found'}\n`;
md += '\n## Terms\n\n';
for (const [svc, T] of Object.entries(results.services)) md += `- ${svc}\n  - copyright: ${T.copyrightText || '—'}\n  - license: ${T.licenseInfo || '—'}\n  - access: ${T.accessInformation || '—'}\n`;
fs.writeFileSync(path.join(OUT, 'report.md'), md);
log('done');
