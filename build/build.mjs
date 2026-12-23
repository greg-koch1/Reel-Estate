// Builds the data files Reel Estate reads from data/, with the page's own data code (the <script id="reel-data"> block in index.html).
//
//   node build/build.mjs --out <folder> [--site <published site URL>] [--daily] [--now <ISO time>]
//
// Gauges and fishing closures are rebuilt on every run; the site's workflow runs this every hour. USGS place names for Satellite
// (names.json), the public lands the search box finds (lands.json) and CPW's list of waters for search (waters.json, built after the lands,
// whose names it uses for the land each water is in) are rebuilt once a week, and so are the seasonal fishing closures (seasonal.json, made
// after the special regulations, whose rules it reads the dates from). The daily sets (CPW spots, Gold Medal
// waters, SNOTEL, trailheads and campgrounds, burn scars, cutthroat dots, invasive species, special fishing regulations) are rebuilt on
// the first run after 5 am in Colorado, or with --daily, and otherwise copied from the published site. The satellite snow map (snow.json
// and the tiles it lists in snow/<id>/) is rebuilt on the first run after 5 am and after 7 pm, or with --daily, and otherwise copied too.
// When a set fails, the copy already published is kept with its original time, so the page can still tell how old it is; a set that
// never built is left out and the page asks the services itself (except the regulations and the seasonal closures, which only the build can read). It also writes
// status.json, which says what happened to each set, and flowstats.json, today's USGS flow percentiles, so the next run doesn't ask for
// them again.
import {readFileSync, writeFileSync, mkdirSync, appendFileSync, realpathSync, rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync, crc32} from 'node:zlib';

// DWR's time series give Colorado clock times without a zone, and the page reads them as local time; build on Colorado time too
process.env.TZ = 'America/Denver';

export const HOURLY = ['gauges', 'closures'];
export const DAILY = ['spots', 'gold', 'snotel', 'rec', 'burns', 'cutt', 'ans', 'regs'];
export const DAILY_HOUR = 5;
// rebuilt when the published copy is a week old (or with --daily): USGS's place names for Satellite, and the public lands and CPW waters
// search finds, and the seasonal fishing closures
export const WEEKLY = ['names', 'lands', 'waters', 'seasonal'];
// a weekly set with a source missing (the waters without their public land) is published only when there's no complete copy this recent
const WEEKLY_KEEP_H = 15 * 24;
// the satellite passes over Colorado land on NASA GIBS through the afternoon; 7 pm catches the day's passes, 5 am any late ones
export const SNOW_HOURS = [5, 19];
const SITE = 'https://topotrout.com/';
const UA = 'ReelEstate-data-build (+https://topotrout.com/)';
const H = 36e5;

export function loadReelData(html) {
  const m = /<script id="reel-data">([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('index.html has no <script id="reel-data"> block');
  return new Function(`${m[1]}\n;return ReelData;`)();
}

// Free keys that raise the agencies' request limits, from the environment (repository secrets on GitHub). The page never has them.
export const KEYS = [
  {name: 'USGS', env: 'USGS_API_KEY', host: 'api.waterdata.usgs.gov', header: 'X-Api-Key'},
  {name: 'DWR', env: 'DWR_API_KEY', host: 'dwr.state.co.us', header: 'ApiKey'}
];

// a fetch that sends each key to its own agency's host, over https, and nowhere else. When an agency refuses a keyed request (USGS
// answers 403 to a bad key, DWR 400), the request is sent again without the key, so a key that's wrong or revoked never costs a data set. use[name] counts both
export function keyedFetch(fetchFn, env, use = {}) {
  const keys = KEYS.map(k => ({...k, value: String(env[k.env] || '').trim()})).filter(k => k.value);
  for (const k of keys) use[k.name] = {sent: 0, refused: 0};
  return async (url, init) => {
    const u = new URL(url), k = u.protocol === 'https:' && keys.find(x => x.host === u.hostname);
    if (!k) return fetchFn(url, init);
    use[k.name].sent++;
    const r = await fetchFn(url, {...init, headers: {...(init && init.headers), [k.header]: k.value}});
    if (![400, 401, 403].includes(r.status)) return r;
    use[k.name].refused++;
    return fetchFn(url, init);
  };
}

// the Colorado date a daily set belongs to: the calendar date from 5 am on, the day before until then
export function dataDay(ms) {
  const parts = t => Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  const p = parts(ms), q = Number(p.hour) >= DAILY_HOUR ? p : parts(ms - 12 * H);
  return `${q.year}-${q.month}-${q.day}`;
}

// the latest 5 am or 7 pm in Colorado at or before ms: the snow map is rebuilt on the first run after each
export function snowSlot(ms) {
  const hour = t => Number(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', hour: '2-digit', hourCycle: 'h23'}).format(new Date(t)));
  for (let t = Math.floor(ms / H) * H, i = 0; i < 48; i++, t -= H) if (SNOW_HOURS.includes(hour(t))) return t;
  return 0;
}

// an 8-bit grayscale PNG; each row gets the filter that leaves the smallest sum, as most encoders do
export function grayPng(w, h, px) {
  const raw = Buffer.alloc(h * (w + 1)), cand = [0, 1, 2, 3, 4].map(() => Buffer.alloc(w));
  for (let y = 0; y < h; y++) {
    const r = y * w, q = r - w;
    let best = 0, least = Infinity;
    for (let f = 0; f < 5; f++) {
      const c = cand[f];
      let sum = 0;
      for (let x = 0; x < w; x++) {
        const a = x ? px[r + x - 1] : 0, b = y ? px[q + x] : 0, d = x && y ? px[q + x - 1] : 0;
        let p = 0;
        if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
        else if (f === 4) { const s = a + b - d, pa = Math.abs(s - a), pb = Math.abs(s - b), pc = Math.abs(s - d); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : d; }
        const v = (px[r + x] - p) & 255;
        c[x] = v;
        sum += v < 128 ? v : 256 - v;
      }
      if (sum < least) { least = sum; best = f; }
    }
    raw[y * (w + 1)] = best;
    cand[best].copy(raw, y * (w + 1) + 1);
  }
  const chunk = (type, data) => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, {level: 9})), chunk('IEND', Buffer.alloc(0))]);
}

// runs fn over items, n at a time
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({length: Math.min(n, items.length)}, async () => { while (i < items.length) await fn(items[i++]); }));
}

const count = (name, d) => name === 'gold' ? d.streams.features.length + d.lakes.features.length : name === 'cutt' ? d.pts.length : name === 'ans' ? d.places.length
  : name === 'regs' ? Object.keys(d.regs).length : name === 'seasonal' ? Object.keys(d.seasonal).length : name === 'names' ? d.places.r.length : name === 'lands' ? d.lands.r.length : name === 'waters' ? d.waters.r.length : (d.gauges || d.recs || d.spots || d.stations || d.sites || d.fires || {r: []}).r.length;

// what became of CPW's waters: features, pieces joined, rows and rows with a land
export const waterCounts = s => `${s.features.toLocaleString('en-US')} features from CPW, ${s.inCounty.toLocaleString('en-US')} pieces joined in the same county, ` +
  `${s.acrossCounties.toLocaleString('en-US')} lakes joined across counties, ${s.rows.toLocaleString('en-US')} rows, ${s.tagged.toLocaleString('en-US')} with a public land`;

// how many public lands of each kind a lands.json holds, most first: "Leased state trust land 410, State wildlife area 320, ..."
export function landCounts(d) {
  const k = d.lands.k.indexOf('k'), n = new Map();
  for (const r of d.lands.r) n.set(r[k], (n.get(r[k]) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x.join(' ')).join(', ');
}

export async function run(opt) {
  const {out, site = SITE, daily = false, log = console.log} = opt;
  const keyUse = {}, fetchFn = keyedFetch(opt.fetchFn || fetch, opt.env || process.env, keyUse);
  const now = opt.now || Date.now(), built = new Date(now).toISOString();
  const html = opt.html || readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8');
  const RD = loadReelData(html);
  const io = RD.io(fetchFn, {minMs: 60000, headers: {'User-Agent': UA}});
  mkdirSync(out, {recursive: true});

  // what the site has published now
  const published = async name => {
    try {
      const r = await fetchFn(new URL(`data/${name}.json`, site).href, {headers: {'User-Agent': UA}});
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.v === RD.V && Number.isFinite(Date.parse(j.built)) ? j : null;
    } catch (e) { return null; }
  };
  const prev = Object.fromEntries(await Promise.all([...HOURLY, ...DAILY, ...WEEKLY, 'flowstats', 'snow'].map(async n => [n, await published(n)])));
  const age = j => now - Date.parse(j.built);
  const write = (name, obj) => { const s = JSON.stringify(obj); writeFileSync(path.join(out, `${name}.json`), s); return Math.round(s.length / 1024); };

  // the gauges reuse station names and today's flow percentiles from the last run
  const stats = prev.flowstats ? {d: prev.flowstats.d, s: prev.flowstats.s} : {};
  const names = {};
  if (prev.gauges) for (const g of RD.read.gauges(prev.gauges)) if (g.src === 'USGS' && g.name) names[g.id] = g.name;
  const builders = {
    gauges: () => RD.gauges(io, {now, names, stats}),
    closures: () => RD.closures(io),
    spots: () => RD.spots(io),
    gold: () => RD.gold(io),
    snotel: () => RD.snotel(io, {now}),
    rec: () => RD.rec(io),
    burns: () => RD.burns(io, {now}),
    cutt: () => RD.cutt(io),
    ans: () => RD.ans(io),
    regs: () => RD.regs(io, {last: prev.regs ? count('regs', prev.regs) : 0, retryMs: opt.retryMs}),
    names: () => RD.names(io),
    // PAD-US can be busy for a minute (RD.whenBusy), and the build can wait that out
    lands: () => RD.lands(io, {waits: opt.retryMs != null ? [opt.retryMs, opt.retryMs] : [20000, 30000, 40000]}),
    // the regs file this run wrote (built, current or kept), so the seasonal closures come from the same rules as the regulations card
    seasonal: () => RD.seasonal(io, {regs: readOut('regs'), prev: prev.seasonal, retryMs: opt.retryMs}),
    // the lands file this run wrote (built, current or kept), so the waters name their land as search's land results do
    waters: () => RD.waters(io, {lands: landRows(), waits: opt.retryMs != null ? [opt.retryMs, opt.retryMs] : [20000, 30000, 40000]})
  };
  // a set's file from this run, null when it has none
  const readOut = name => { if (!status[name] || status[name].state === 'missing') return null; try { return JSON.parse(readFileSync(path.join(out, `${name}.json`), 'utf8')); } catch (e) { return null; } };
  const landRows = () => { try { return RD.read.lands(JSON.parse(readFileSync(path.join(out, 'lands.json'), 'utf8'))); } catch (e) { return []; } };
  // what a set found that a person should know, for the summary: corrections that no longer apply, seasonal rules it couldn't use
  const reports = {};
  let waterStats = null;

  const status = {};
  const keep = (name, note) => {
    const p = prev[name];
    if (!p) { status[name] = {state: 'missing', note}; return; }
    status[name] = {state: 'kept', built: p.built, kb: write(name, p), n: count(name, p), note};
  };
  // ---------- the satellite snow map: a manifest (snow.json) and 256 x 512 grayscale tiles, the snow values over the looks they came from ----------
  const sp = prev.snow && /^\w+$/.test(prev.snow.id || '') && Array.isArray(prev.snow.tiles) && Array.isArray(prev.snow.days) ? prev.snow : null;
  const writeFile = (rel, buf) => { const f = path.join(out, rel); mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, buf); return buf.length; };
  const writeJson = (name, obj) => writeFile(`${name}.json`, Buffer.from(JSON.stringify(obj)));
  const kbOf = b => Math.round(b / 1024);
  // the published tiles that can be fetched, written as they are; the manifest then lists just those
  async function copySnow(p) {
    const got = new Set();
    let bytes = 0;
    await pool(p.tiles, 8, async key => {
      try {
        const r = await fetchFn(new URL(`data/snow/${p.id}/${key}.png`, site).href, {headers: {'User-Agent': UA}});
        if (!r.ok) return;
        bytes += writeFile(`snow/${p.id}/${key}.png`, Buffer.from(await r.arrayBuffer()));
        got.add(key);
      } catch (e) { /* that tile is left out */ }
    });
    return {tiles: p.tiles.filter(k => got.has(k)), bytes};
  }
  async function buildSnow() {
    let copied = null;
    // a complete map made since the last 5 am or 7 pm is copied; a partial one is tried again every run
    if (sp && !daily && !sp.partial && Date.parse(sp.built) >= snowSlot(now)) {
      copied = await copySnow(sp);
      if (copied.tiles.length === sp.tiles.length) return {state: 'current', built: sp.built, n: sp.tiles.length, kb: kbOf(copied.bytes + writeJson('snow', sp))};
    }
    const t0 = Date.now();
    let d = null, note;
    try { d = await RD.snow(io, {now, retryMs: opt.retryMs}); } catch (e) { note = String((e && e.message) || e); }
    // some images missing: a complete map from the last 12 hours is better
    if (d && d.partial && sp && !sp.partial && age(sp) < 12 * H) { note = `${d.failed} of ${d.asked} satellite images did not load`; d = null; }
    if (d) {
      if (copied) rmSync(path.join(out, 'snow', sp.id), {recursive: true, force: true});
      const id = built.replace(/\D/g, '').slice(0, 14);
      let bytes = 0;
      for (const key of d.keys) {
        const px = new Uint8Array(2 * 65536);
        px.set(d.tiles[key].val); px.set(d.tiles[key].from, 65536);
        bytes += writeFile(`snow/${id}/${key}.png`, grayPng(256, 512, px));
      }
      bytes += writeJson('snow', {v: RD.V, built, id, days: d.days, sats: d.sats, newest: d.newest, partial: d.partial, tiles: d.keys});
      const short = RD.snowTileList().length - d.keys.length;
      return {state: d.partial ? 'partial' : 'built', built, ms: Date.now() - t0, n: d.keys.length, kb: kbOf(bytes),
        note: d.partial ? `${d.failed} of ${d.asked} satellite images did not load` + (short ? `; ${short} tile${short === 1 ? '' : 's'} left out` : '') : undefined};
    }
    if (sp) {
      const c = copied || await copySnow(sp);
      if (c.tiles.length) return {state: 'kept', built: sp.built, n: c.tiles.length, kb: kbOf(c.bytes + writeJson('snow', Object.assign({}, sp, {tiles: c.tiles}))), note};
    }
    return {state: 'missing', note};
  }

  const job = async name => {
    const p = prev[name];
    if (p && !daily && (DAILY.includes(name) ? dataDay(Date.parse(p.built)) === dataDay(now) : WEEKLY.includes(name) && age(p) < 7 * 24 * H)) {
      status[name] = {state: 'current', built: p.built, kb: write(name, p), n: count(name, p)};
      return;
    }
    const t0 = Date.now();
    let d;
    try { d = await builders[name](); } catch (e) { keep(name, String((e && e.message) || e)); return; }
    const ms = Date.now() - t0;
    // a set can say what went wrong: that goes in the summary, not in the file
    const {note, stats: counts, report, ...set} = d;
    if (report && report.length) reports[name] = report;
    if (name === 'waters') waterStats = counts;
    // a set missing one of its sources: keep a complete copy that's still recent instead
    if (d.partial && p && !p.partial && age(p) < (WEEKLY.includes(name) ? WEEKLY_KEEP_H : DAILY.includes(name) ? 50 : 2) * H) { keep(name, note || 'one source did not answer'); return; }
    status[name] = {state: d.partial ? 'partial' : 'built', built, ms, kb: write(name, Object.assign({v: RD.V, built}, set)), n: count(name, d), note: note || undefined};
  };
  const jobs = Object.fromEntries([...HOURLY, ...DAILY, ...WEEKLY].filter(n => n !== 'waters' && n !== 'seasonal').map(n => [n, job(n)]));
  jobs.waters = jobs.lands.then(() => job('waters'));
  jobs.seasonal = jobs.regs.then(() => job('seasonal'));
  await Promise.all([...Object.values(jobs), buildSnow().then(st => { status.snow = st; }, e => { status.snow = {state: 'missing', note: String((e && e.message) || e)}; })]);
  if (stats.d && stats.s) write('flowstats', {v: RD.V, built, d: stats.d, s: stats.s});
  write('status', {v: RD.V, built, sets: status});

  const rows = [...HOURLY, ...DAILY, ...WEEKLY, 'snow'].map(n => { const s = status[n]; return [n, s.state, s.n ?? '', s.kb ?? '', s.ms != null ? (s.ms / 1000).toFixed(1) : '', s.built || '', s.note || '']; });
  for (const r of rows) log(`${r[0].padEnd(9)} ${r[1].padEnd(8)} ${String(r[2]).padStart(5)} items ${String(r[3]).padStart(5)} KB ${r[4] ? r[4].padStart(5) + ' s' : '       '}  ${r[5]} ${r[6]}`);
  let kinds = '';
  if (status.lands.state !== 'missing') {
    kinds = landCounts(JSON.parse(readFileSync(path.join(out, 'lands.json'), 'utf8')));
    log(`Public lands by kind: ${kinds}`);
  }
  const wtxt = waterStats ? waterCounts(waterStats) : '';
  if (wtxt) log(`CPW waters: ${wtxt}`);
  const found = Object.entries(reports).flatMap(([n, list]) => list.map(x => `${n}: ${x}`));
  for (const x of found) log(x);
  // what became of each key, never the key itself
  const keyed = KEYS.map(k => [k, keyUse[k.name]]);
  log(`API keys: ${keyed.map(([k, n]) => `${k.name} ${n ? `sent ${n.sent} times, refused ${n.refused}` : 'not set'}`).join('; ')}`);
  if (process.env.GITHUB_STEP_SUMMARY && !opt.quiet) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Reel Estate data, built ${built}\n\n| Set | State | Items | KB | Seconds | Data from | Note |\n|---|---|---|---|---|---|---|\n` +
      rows.map(r => `| ${r.join(' | ')} |`).join('\n') + '\n' + (kinds ? `\nPublic lands by kind: ${kinds}\n` : '') + (wtxt ? `\nCPW waters: ${wtxt}\n` : '') +
      (found.length ? `\n${found.map(x => `- ${x}`).join('\n')}\n` : ''));
  }
  // annotations show on the run's page, signed in or not: one line for the run, a warning for each set that wasn't refreshed
  if (process.env.GITHUB_ACTIONS === 'true' && !opt.quiet) {
    const esc = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    log(`::notice title=Data build::${esc(rows.map(r => `${r[0]} ${r[1]}${r[2] !== '' ? ` (${r[2]})` : ''}`).join(', '))}`);
    for (const r of rows) if (r[1] === 'missing' || r[1] === 'kept' || r[1] === 'partial') log(`::warning title=${r[0]} data ${r[1]}::${esc(r[6] || 'see the build log')}`);
    for (const [k, n] of keyed) if (n && n.refused) log(`::warning title=${k.name} API key refused::${n.refused} of ${n.sent} requests; they were sent again without it. Check the ${k.env} secret`);
  }
  return status;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(path.resolve(process.argv[1]))) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const now = arg('--now') ? Date.parse(arg('--now')) : undefined;
  await run({out: arg('--out', 'data'), site: arg('--site', SITE), daily: process.argv.includes('--daily'), now});
}
