// Stand-in NASA GIBS snow tiles for the offline tests, shaped like the real ones (checked against GIBS on December 4, 2026): 256 x 256
// palette PNGs whose index 0-100 is the snow index (NDSI) and whose higher indexes are classes. Here NOAA-21's palette puts water
// and cloud at other indexes than NOAA-20's, so code has to find them by color. Today's UTC date is a blank image (what GIBS sends
// before a day's passes arrive), later dates are 404, and so is MODIS Terra, which stopped collecting on December 1, 2026.
// Clouds move from look to look, a patch near Grand Lake stays cloudy on every look, a lake by Joe Wright Reservoir is open water,
// and the snow index follows a made-up terrain. answer(url, now, down) gives {status, bin} like the services in services.js.
const zlib = require('zlib');
const DAY = 864e5;
const LAYERS = {VIIRS_NOAA20_NDSI_Snow_Cover: 0, VIIRS_NOAA21_NDSI_Snow_Cover: 1};
const ORDER = [{water: 103, ocean: 104, cloud: 105, night: 109}, {water: 106, ocean: 104, cloud: 103, night: 109}];

function palette(o) {
  const p = Buffer.alloc(768);
  for (let i = 0; i <= 100; i++) p.set([Math.round(2.55 * i), i === 100 ? 0 : 200 - i, 100], i * 3);
  p.set([0, 0, 255], o.water * 3); p.set([0, 191, 255], o.cloud * 3); p.set([35, 35, 117], o.ocean * 3); p.set([255, 255, 255], o.night * 3);
  return p;
}
const PAL = ORDER.map(palette), TRNS = Buffer.from(Array.from({length: 256}, (_, i) => i <= 100 ? 255 : 0));

function chunk(type, data) {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8);
  b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}
// row y uses PNG filter y % 5, so decoders meet all five
function png(idx, pal, trns) {
  const w = 256, h = 256, raw = Buffer.alloc(h * (w + 1));
  for (let y = 0; y < h; y++) {
    const f = y % 5, o = y * (w + 1);
    raw[o] = f;
    for (let x = 0; x < w; x++) {
      const a = x ? idx[y * w + x - 1] : 0, b = y ? idx[(y - 1) * w + x] : 0, c = x && y ? idx[(y - 1) * w + x - 1] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = (a + b) >> 1;
      else if (f === 4) { const s = a + b - c, pa = Math.abs(s - a), pb = Math.abs(s - b), pc = Math.abs(s - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      raw[o + 1 + x] = (idx[y * w + x] - p) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('PLTE', pal), chunk('tRNS', trns), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const BLANK = png(new Uint8Array(65536), Buffer.alloc(768), Buffer.from([0]));

const merc = (lng, lat) => { const r = lat * Math.PI / 180; return [(lng + 180) / 360, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2]; };
const LAKE = merc(-105.86, 40.55), CLOUD = merc(-105.85, 40.25);
const hash = (...n) => {
  let h = 0x811c9dc5;
  for (const v of n) { h = Math.imul(h ^ (v | 0), 0x01000193); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
};

// what satellite s saw on day d (1 = yesterday, 2 = the day before...) over tile z/x/y: 65536 palette indexes
const cache = new Map();
function indexes(s, d, z, x, y) {
  const key = `${s}/${d}/${z}/${x}/${y}`;
  if (cache.has(key)) return cache.get(key);
  const o = ORDER[s], n = 256 * 2 ** z, out = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++) {
    const u = (x * 256 + (i & 255) + 0.5) / n, v = (y * 256 + (i >> 8) + 0.5) / n;
    if (Math.hypot(u - LAKE[0], v - LAKE[1]) < 3e-5) { out[i] = o.water; continue; }
    if (Math.hypot(u - CLOUD[0], v - CLOUD[1]) < 6e-5) { out[i] = o.cloud; continue; }
    // clouds in blocks of about 6 km, a new pattern on every look
    const cu = Math.floor(u * 8192), cv = Math.floor(v * 8192), r = hash(cu, cv, d, s);
    if (r < 0.45) { out[i] = o.cloud; continue; }
    if (r > 0.98) { out[i] = o.night; continue; }
    const t = Math.sin(u * 9000) * Math.cos(v * 7000) * 1.4 + 0.2 + (d % 3) * 0.04;
    out[i] = Math.max(0, Math.min(100, Math.round(t * 100)));
  }
  cache.set(key, out);
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return out;
}
// the value code gives a palette index of satellite s: 0-100 as it is, 200 for water, 255 for anything else
const classOf = (s, i) => i <= 100 ? i : i === ORDER[s].water ? 200 : 255;

const files = new Map();
function answer(url, now, down = {}) {
  const m = /gibs\.earthdata\.nasa\.gov\/wmts\/epsg3857\/best\/(\w+)\/default\/(\d{4}-\d{2}-\d{2})\/GoogleMapsCompatible_Level8\/(\d+)\/(\d+)\/(\d+)\.png$/.exec(url);
  if (!m) return null;
  const [, layer, date] = m, z = +m[3], y = +m[4], x = +m[5];
  if (down.gibs) return {status: 503, bin: Buffer.from('Service Unavailable')};
  if (!(layer in LAYERS)) return {status: 404, bin: Buffer.from('Not Found')};
  const s = LAYERS[layer];
  if ((down.gibs21 && s === 1) || down.gibsTile === `${z}/${x}/${y}`) return {status: 500, bin: Buffer.from('Internal Server Error')};
  const d = Math.round((Date.parse(new Date(now).toISOString().slice(0, 10)) - Date.parse(date)) / DAY);
  if (d < 0) return {status: 404, bin: Buffer.from('Not Found')};
  if (d === 0) return {status: 200, bin: BLANK};
  const key = `${s}/${date}/${z}/${x}/${y}/${d}`;
  if (!files.has(key)) { files.set(key, png(indexes(s, d, z, x, y), PAL[s], TRNS)); if (files.size > 1500) files.delete(files.keys().next().value); }
  return {status: 200, bin: files.get(key)};
}

module.exports = {answer, indexes, classOf, ORDER, LAYERS, merc, png, BLANK};
