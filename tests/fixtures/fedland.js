// A small stand-in for the fedland archive (Reel Estate's map tiles of federal land by name), made from the PAD-US records in lands.js
// without tippecanoe, and the tiles site that serves it by byte ranges. The archive has the zoom 13 tiles the given points fall in, each
// holding every record that covers any of it, with the outlines left whole.
const zlib = require('zlib');
const lands = require('./lands.js');
const Z = 13, EXTENT = 4096;
const varint = n => { const a = []; while (n >= 128) { a.push((n % 128) | 128); n = Math.floor(n / 128); } a.push(n); return a; };

// GeoJSON polygons as a tile's command words
function geom(RD, g, t) {
  const words = [], z = n => (n < 0 ? -2 * n - 1 : 2 * n);
  let x = 0, y = 0;
  for (const ring of (g.type === 'Polygon' ? g.coordinates : g.coordinates.flat(1))) {
    const pts = ring.slice(0, -1).map(([lng, lat]) => { const s = RD.pm.spot(lng, lat, Z); return [Math.round((s.x + s.u - t.x) * EXTENT), Math.round((s.y + s.v - t.y) * EXTENT)]; });
    pts.forEach((p, i) => { if (i < 2) words.push(i ? ((pts.length - 1) << 3) | 2 : 9); words.push(z(p[0] - x), z(p[1] - y)); [x, y] = p; });
    words.push(15);
  }
  return words;
}
// a tile's bytes: GeoJSON features in the tile layer
const tile = (RD, features, t) => RD.pm.encode([{name: 'fedland', extent: EXTENT, version: 2, features: features.map((f, i) => ({id: i + 1, type: 3, props: f.properties, geom: geom(RD, f.geometry, t)}))}]);

// the archive's bytes, for points [lng, lat]
function archive(RD, points) {
  const recs = lands.answer(`${RD.url.SVC.padus}/0/query`, new URLSearchParams({where: RD.PADUS_SPOT, outFields: 'FeatClass,Mang_Name,Des_Tp,Unit_Nm', f: 'geojson'}).toString()).body.features;
  const tiles = new Map(points.map(p => { const t = RD.pm.spot(p[0], p[1], Z); return [RD.pm.tileId(Z, t.x, t.y), t]; }));
  const near = t => recs.filter(f => { const b = f.geometry.coordinates.flat(f.geometry.type === 'Polygon' ? 1 : 2).map(p => RD.pm.spot(p[0], p[1], Z)); const x = b.map(s => s.x + s.u), y = b.map(s => s.y + s.v);
    return Math.min(...x) < t.x + 1 && Math.max(...x) > t.x && Math.min(...y) < t.y + 1 && Math.max(...y) > t.y; });
  const list = [...tiles].sort((a, b) => a[0] - b[0]).map(([id, t]) => [id, zlib.gzipSync(tile(RD, near(t), t))]);
  let last = 0, off = 0;
  const dir = zlib.gzipSync(Buffer.from([...varint(list.length), ...list.flatMap(([id]) => { const d = id - last; last = id; return varint(d); }), ...list.flatMap(() => [1]), ...list.flatMap(([, b]) => varint(b.length)),
    ...list.flatMap(([, b]) => { const o = off; off += b.length; return varint(o + 1); })]));
  const head = Buffer.alloc(127);
  head.write('PMTiles', 0, 'latin1'); head[7] = 3;
  for (const [at, n] of [[8, 127], [16, dir.length], [40, 127 + dir.length], [56, 127 + dir.length]]) head.writeBigUInt64LE(BigInt(n), at);
  head[97] = 2; head[98] = 2; head[99] = 1; head[100] = Z; head[101] = Z;
  return Buffer.concat([head, dir, ...list.map(x => x[1])]);
}

// answers the tiles site for route.fulfill, or null for another address. bytes: the archive, null for a site without one
const FILE = 'fedland-20261207-1117.pmtiles';
function serve(bytes, url, headers = {}) {
  const m = /\/reel-estate-tiles\/([^?]+)/.exec(url);
  if (!m) return null;
  if (m[1] === 'tiles.json' && bytes) return {contentType: 'application/json', body: JSON.stringify({v: 1, built: '2026-12-07T11:17:00.000Z', archives: {fedland: {file: FILE, bytes: bytes.length, minzoom: Z, maxzoom: Z, built: '2026-12-07T11:17:00.000Z', layers: {fedland: {count: 1}}}}, status: {}})};
  const r = /^bytes=(\d+)-(\d+)$/.exec(headers.range || '');
  if (m[1] !== FILE || !bytes || !r) return {status: 404, contentType: 'text/plain', body: 'not found'};
  const a = +r[1], b = Math.min(+r[2], bytes.length - 1);
  return {status: 206, headers: {'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${a}-${b}/${bytes.length}`}, body: bytes.subarray(a, b + 1)};
}
// the page's ReelData block, for the suites that don't load it themselves
const reelData = html => new Function(`${/<script id="reel-data">([\s\S]*?)<\/script>/.exec(html)[1]}\nreturn ReelData;`)();
module.exports = {archive, tile, serve, reelData, Z};
