// One-off: what a real browser gets from GitHub Pages for byte-range requests (PMTiles readers depend on them), same origin as a
// second Pages site under greg-koch1.github.io would be. Compares each range with the same bytes of the whole file.
import {chromium} from 'playwright';
const b = await chromium.launch(), p = await b.newPage(), sent = [];
p.on('request', async r => { if (/0-255\.pbf/.test(r.url())) sent.push(await r.allHeaders()); });
await p.goto('https://greg-koch1.github.io/Reel-Estate/data/status.json');
const out = await p.evaluate(async () => {
  const u = '/Reel-Estate/vendor/glyphs/Open%20Sans%20Semibold/0-255.pbf';
  const full = new Uint8Array(await (await fetch(u, {cache: 'no-store'})).arrayBuffer()), res = [];
  for (const r of ['bytes=0-15', 'bytes=100-199', 'bytes=40000-40099', 'bytes=77000-77570']) {
    const resp = await fetch(u, {headers: {Range: r}, cache: 'no-store'}), body = new Uint8Array(await resp.arrayBuffer());
    const [a, z] = r.slice(6).split('-').map(Number);
    res.push({range: r, status: resp.status, bytes: body.length, contentRange: resp.headers.get('content-range'), contentEncoding: resp.headers.get('content-encoding'),
      matchesFile: body.length === z - a + 1 && body.every((v, i) => v === full[a + i])});
  }
  return {fileBytes: full.length, res};
});
console.log(JSON.stringify({...out, acceptEncodingSent: sent.map(h => `${h.range || 'no range'}: ${h['accept-encoding']}`)}, null, 1));
await b.close();
