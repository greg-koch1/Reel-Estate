// Builds the data files Reel Estate reads from data/, with the page's own data code (the <script id="reel-data"> block in index.html).
//
//   node build/build.mjs --out <folder> [--site <published site URL>] [--daily] [--now <ISO time>]
//
// Gauges and fishing closures are rebuilt on every run; the site's workflow runs this every hour. The daily sets (CPW spots, Gold Medal
// waters, SNOTEL, trailheads and campgrounds, burn scars, cutthroat dots, invasive species) are rebuilt on the first run after 5 am in
// Colorado, or with --daily, and otherwise copied from the published site. When a set fails, the copy already published is kept with
// its original time, so the page can still tell how old it is; a set that never built is left out and the page asks the services itself.
// It also writes status.json, which says what happened to each set, and flowstats.json, today's USGS flow percentiles, so the next run
// doesn't ask for them again.
import {readFileSync, writeFileSync, mkdirSync, appendFileSync, realpathSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// DWR's time series give Colorado clock times without a zone, and the page reads them as local time; build on Colorado time too
process.env.TZ = 'America/Denver';

export const HOURLY = ['gauges', 'closures'];
export const DAILY = ['spots', 'gold', 'snotel', 'rec', 'burns', 'cutt', 'ans'];
export const DAILY_HOUR = 5;
const SITE = 'https://greg-koch1.github.io/Reel-Estate/';
const UA = 'ReelEstate-data-build (+https://github.com/greg-koch1/Reel-Estate)';
const H = 36e5;

export function loadReelData(html) {
  const m = /<script id="reel-data">([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('index.html has no <script id="reel-data"> block');
  return new Function(`${m[1]}\n;return ReelData;`)();
}

// the Colorado date a daily set belongs to: the calendar date from 5 am on, the day before until then
export function dataDay(ms) {
  const parts = t => Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  const p = parts(ms), q = Number(p.hour) >= DAILY_HOUR ? p : parts(ms - 12 * H);
  return `${q.year}-${q.month}-${q.day}`;
}

const count = (name, d) => name === 'gold' ? d.streams.features.length + d.lakes.features.length : name === 'cutt' ? d.pts.length : name === 'ans' ? d.places.length
  : (d.gauges || d.recs || d.spots || d.stations || d.sites || d.fires || {r: []}).r.length;

export async function run(opt) {
  const {out, site = SITE, daily = false, fetchFn = fetch, log = console.log} = opt;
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
  const prev = Object.fromEntries(await Promise.all([...HOURLY, ...DAILY, 'flowstats'].map(async n => [n, await published(n)])));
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
    ans: () => RD.ans(io)
  };

  const status = {};
  const keep = (name, note) => {
    const p = prev[name];
    if (!p) { status[name] = {state: 'missing', note}; return; }
    status[name] = {state: 'kept', built: p.built, kb: write(name, p), n: count(name, p), note};
  };
  await Promise.all([...HOURLY, ...DAILY].map(async name => {
    const p = prev[name], isDaily = DAILY.includes(name);
    if (isDaily && p && !daily && dataDay(Date.parse(p.built)) === dataDay(now)) {
      status[name] = {state: 'current', built: p.built, kb: write(name, p), n: count(name, p)};
      return;
    }
    const t0 = Date.now();
    let d;
    try { d = await builders[name](); } catch (e) { keep(name, String((e && e.message) || e)); return; }
    const ms = Date.now() - t0;
    // a set missing one of its sources: keep a complete copy that's still recent instead
    if (d.partial && p && !p.partial && age(p) < (isDaily ? 50 : 2) * H) { keep(name, 'one source did not answer'); return; }
    status[name] = {state: d.partial ? 'partial' : 'built', built, ms, kb: write(name, Object.assign({v: RD.V, built}, d)), n: count(name, d)};
  }));
  if (stats.d && stats.s) write('flowstats', {v: RD.V, built, d: stats.d, s: stats.s});
  write('status', {v: RD.V, built, sets: status});

  const rows = [...HOURLY, ...DAILY].map(n => { const s = status[n]; return [n, s.state, s.n ?? '', s.kb ?? '', s.ms != null ? (s.ms / 1000).toFixed(1) : '', s.built || '', s.note || '']; });
  for (const r of rows) log(`${r[0].padEnd(9)} ${r[1].padEnd(8)} ${String(r[2]).padStart(5)} items ${String(r[3]).padStart(5)} KB ${r[4] ? r[4].padStart(5) + ' s' : '       '}  ${r[5]} ${r[6]}`);
  if (process.env.GITHUB_STEP_SUMMARY && !opt.quiet) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Reel Estate data, built ${built}\n\n| Set | State | Items | KB | Seconds | Data from | Note |\n|---|---|---|---|---|---|---|\n` +
      rows.map(r => `| ${r.join(' | ')} |`).join('\n') + '\n');
  }
  // annotations show on the run's page, signed in or not: one line for the run, a warning for each set that wasn't refreshed
  if (process.env.GITHUB_ACTIONS === 'true' && !opt.quiet) {
    const esc = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    log(`::notice title=Data build::${esc(rows.map(r => `${r[0]} ${r[1]}${r[2] !== '' ? ` (${r[2]})` : ''}`).join(', '))}`);
    for (const r of rows) if (r[1] === 'missing' || r[1] === 'kept' || r[1] === 'partial') log(`::warning title=${r[0]} data ${r[1]}::${esc(r[6] || 'see the build log')}`);
  }
  return status;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(path.resolve(process.argv[1]))) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const now = arg('--now') ? Date.parse(arg('--now')) : undefined;
  await run({out: arg('--out', 'data'), site: arg('--site', SITE), daily: process.argv.includes('--daily'), now});
}
