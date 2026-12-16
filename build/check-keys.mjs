// Temporary: does each agency accept its key? Prints only statuses and limits, never a key.
import {KEYS} from './build.mjs';
const UA = {'User-Agent': 'ReelEstate-data-build (+https://topotrout.com/)'};
const USGS = 'https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items/USGS-06752000?f=json';
const DWR = 'https://dwr.state.co.us/Rest/GET/UserLimits';
const out = [];
async function ask(label, url, h) {
  try {
    const r = await fetch(url, {headers: {...UA, ...h}, signal: AbortSignal.timeout(60000)});
    const t = await r.text(), o = {http: r.status};
    for (const n of ['x-ratelimit-limit', 'x-ratelimit-remaining']) if (r.headers.get(n)) o[n] = Number(r.headers.get(n));
    for (const m of t.matchAll(/"(\w*(?:Limit|Remaining))":\s*(\d+)/g)) o[m[1]] = Number(m[2]);
    const c = /"code":\s*"([A-Z_]+)"/.exec(t); if (c) o.code = c[1];
    out.push(`${label}: ${JSON.stringify(o)}`);
  } catch (e) { out.push(`${label}: ${e.name}`); }
}
for (const k of KEYS) {
  const v = String(process.env[k.env] || '').trim(), url = k.name === 'USGS' ? USGS : DWR;
  out.push(`${k.env} secret: ${v ? 'set' : 'NOT SET'}`);
  await ask(`${k.name} no key`, url, {});
  await ask(`${k.name} made-up key`, url, {[k.header]: 'not-a-real-key-000'});
  if (v) await ask(`${k.name} your key`, url, {[k.header]: v});
  if (v && k.name === 'DWR') await ask('DWR your key, Token header', url, {Token: v});
}
for (const l of out) console.log(l);
console.log(`::notice title=Key check::${out.join('%0A')}`);
