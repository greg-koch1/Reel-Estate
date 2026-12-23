// The fish logo and the site icons, with the real, self-hosted MapLibre. Serves the site folder at https://reel.test/ with the stand-in
// base map tiles from make-fixtures.py, then checks: the header shows the logo beside the title, in the water color (lighter in dark mode),
// hidden from screen readers and sized for laptop and phone; the page lists an SVG icon and a 32 px PNG written into the page, and a
// 180 px home-screen icon that is a file in site/ (published at the root), so opening the page asks for no icon files; each icon decodes
// and draws the fish; the panel still lays out as before.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures');
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const send = (route, f, extra) => {
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, contentType: 'text/plain', body: 'not found'});
  let body = fs.readFileSync(f);
  if (extra) body = Buffer.concat([body, Buffer.from(extra)]);
  return route.fulfill({status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body});
};

async function open(browser, opts = {}) {
  const ctx = await browser.newContext({viewport: opts.phone ? {width: 390, height: 844} : {width: 1280, height: 860}, isMobile: !!opts.phone, hasTouch: !!opts.phone,
    deviceScaleFactor: opts.dpr || 1, colorScheme: opts.dark ? 'dark' : 'light', timezoneId: 'America/Denver'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {}, view: {c: [-105.80445, 40.62808], z: 11}})));
  const page = await ctx.newPage(), errors = [], reqs = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|404/.test(m.text())) errors.push(m.text()); });
  await unhurried(page);
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url.startsWith('data:')) return route.continue();
    const u = new URL(url), p = decodeURIComponent(u.pathname);
    reqs.push(u.host + p);
    if (u.host === 'reel.test') {
      // the workflow copies site/ to the root of the published site
      const f = path.join(SITE, p === '/' ? 'index.html' : p), g = path.join(SITE, 'site', p);
      return send(route, !fs.existsSync(f) && fs.existsSync(g) ? g : f, /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    }
    if (/USGSTopo/.test(p)) return send(route, path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return send(route, path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return send(route, path.join(FIX, 'dem.png'));
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await idle(page);
  return {ctx, page, errors, reqs};
}
// draw an image (by URL) on a canvas and report how much of it is ink, and the average ink color
const inkOf = (page, src, size) => page.evaluate(([src, size]) => new Promise((res, rej) => {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, size, size);
    const d = x.getImageData(0, 0, size, size).data;
    let n = 0, r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128 && !(d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230)) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    res({share: n / (size * size), rgb: n ? [r / n, g / n, b / n].map(Math.round) : null, w: img.naturalWidth, h: img.naturalHeight});
  };
  img.onerror = () => rej(new Error('icon did not decode: ' + src.slice(0, 60)));
  img.src = src;
}), [src, size]);

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

  const L = await open(browser, {dpr: 2});
  await test('the header shows the fish beside the title, in the water color, hidden from screen readers', async () => {
    const r = await L.page.evaluate(() => {
      const s = document.querySelector('#panel .ph .brand > svg.logo'), h = document.querySelector('#panel .brand h1'), sub = document.querySelector('#panel .brand .sub');
      const a = s.getBoundingClientRect(), b = h.getBoundingClientRect(), cs = getComputedStyle(s);
      return {w: a.width, h: a.height, right: a.right, top: a.top, bottom: a.bottom, hLeft: b.left, hTop: b.top, subBottom: sub.getBoundingClientRect().bottom,
        fill: cs.fill, hidden: s.getAttribute('aria-hidden'), focusable: s.getAttribute('focusable'), title: h.textContent, d: s.querySelector('path').getAttribute('d').length};
    });
    ok(r.w === 76 && r.h === 39, `size ${r.w}×${r.h}`);
    ok(r.hLeft >= r.right + 8, `title overlaps the logo: logo right ${r.right}, title left ${r.hLeft}`);
    ok(r.top >= r.hTop - 4 && r.bottom <= r.subBottom + 4, `logo not beside the title block ${JSON.stringify(r)}`);
    ok(r.fill === 'rgb(23, 105, 170)', 'fill ' + r.fill);
    ok(r.hidden === 'true' && r.focusable === 'false' && r.title === 'TopoTrout', JSON.stringify(r));
    ok(r.d > 5000, 'path looks empty');
    await L.page.screenshot({path: path.join(__dirname, 'logo-laptop.png'), clip: {x: 0, y: 0, width: 380, height: 220}});
  });
  await test('the logo draws: dark strokes on the white card where the fish is', async () => {
    const s = await L.page.evaluate(async () => {
      const el = document.querySelector('svg.logo'), xml = new XMLSerializer().serializeToString(el).replace('<svg', `<svg fill="${getComputedStyle(el).fill}" stroke="${getComputedStyle(el).stroke}" stroke-width="6"`);
      return 'data:image/svg+xml,' + encodeURIComponent(xml);
    });
    const ink = await inkOf(L.page, s, 152);
    ok(ink.share > 0.08 && ink.share < 0.5, 'ink share ' + ink.share);
  });
  await test('icons: SVG and 32 px PNG inside the page, and a 180 px home-screen PNG from the site folder', async () => {
    const links = await L.page.$$eval('link[rel="icon"], link[rel="apple-touch-icon"]', l => l.map(x => ({rel: x.rel, type: x.type, sizes: x.getAttribute('sizes'), href: x.getAttribute('href')})));
    ok(links.length === 3, JSON.stringify(links.map(l => [l.rel, l.type, l.sizes])));
    const [png, svg, touch] = links;
    ok(png.rel === 'icon' && png.type === 'image/png' && png.sizes === '32x32' && /^data:image\/png;base64,/.test(png.href), 'png link');
    ok(svg.rel === 'icon' && svg.type === 'image/svg+xml' && /^data:image\/svg\+xml,/.test(svg.href), 'svg link');
    ok(touch.rel === 'apple-touch-icon' && touch.sizes === '180x180' && touch.href === 'apple-touch-icon.png', 'touch link ' + touch.href.slice(0, 60));
    // checked before this test loads the home-screen icon itself
    const asked = L.reqs.filter(r => /favicon|apple-touch|\.ico$/.test(r));
    ok(!asked.length, 'asked for an icon file: ' + asked);
    const svgText = decodeURIComponent(svg.href.slice('data:image/svg+xml,'.length));
    ok(/prefers-color-scheme:dark/.test(svgText) && /#62b0ee/.test(svgText) && /#1769aa/.test(svgText), 'svg icon has no dark-mode color');
    const p = await inkOf(L.page, png.href, 32), s16 = await inkOf(L.page, svg.href, 16), s64 = await inkOf(L.page, svg.href, 64), t = await inkOf(L.page, touch.href, 180);
    ok(p.w === 32 && p.h === 32 && p.share > 0.15, 'png ' + JSON.stringify(p));
    ok(s16.share > 0.15 && s64.share > 0.15 && s64.rgb[2] > s64.rgb[0] + 60, 'svg ' + JSON.stringify([s16, s64]));
    ok(t.w === 180 && t.h === 180 && t.share > 0.1 && t.share < 0.6, 'touch ' + JSON.stringify(t));
  });
  await test('the panel still lays out: menu and fold buttons on the right, nothing overflowing', async () => {
    const r = await L.page.evaluate(() => {
      const ph = document.querySelector('#panel .ph').getBoundingClientRect(), m = document.querySelector('#menubtn').getBoundingClientRect(), t = document.querySelector('#ptoggle').getBoundingClientRect();
      return {phH: ph.height, phR: ph.right, mTop: m.top, tR: t.right, over: document.querySelector('#panel .ph').scrollWidth > document.querySelector('#panel .ph').clientWidth};
    });
    ok(!r.over && r.tR <= r.phR && r.phH < 72, JSON.stringify(r));
  });
  await test('no page errors (laptop)', async () => ok(!L.errors.length, L.errors.join(' | ')));
  await L.ctx.close();

  const D = await open(browser, {dark: true, dpr: 2});
  await test('dark mode: the logo turns the lighter water blue', async () => {
    ok(await D.page.$eval('svg.logo', s => getComputedStyle(s).fill) === 'rgb(98, 176, 238)', 'fill');
    await D.page.screenshot({path: path.join(__dirname, 'logo-laptop-dark.png'), clip: {x: 0, y: 0, width: 380, height: 220}});
  });
  await test('no page errors (dark)', async () => ok(!D.errors.length, D.errors.join(' | ')));
  await D.ctx.close();

  const P = await open(browser, {phone: true, dpr: 3});
  await test('phone: a smaller logo, the title still on one line, and the bar no taller than before', async () => {
    const r = await P.page.evaluate(() => {
      const s = document.querySelector('svg.logo').getBoundingClientRect(), h = document.querySelector('#panel h1'), ph = document.querySelector('#panel .ph').getBoundingClientRect();
      return {w: s.width, h: s.height, h1H: h.getBoundingClientRect().height, h1Line: parseFloat(getComputedStyle(h).lineHeight) || 0, fs: getComputedStyle(h).fontSize, phH: ph.height,
        over: document.querySelector('#panel .ph').scrollWidth > document.querySelector('#panel .ph').clientWidth};
    });
    ok(r.w === 58 && r.h === 30, `size ${r.w}×${r.h}`);
    ok(r.fs === '17px' && r.h1H < 17 * 1.6, 'title wraps ' + JSON.stringify(r));
    ok(!r.over && r.phH <= 56, JSON.stringify(r));
    await P.page.screenshot({path: path.join(__dirname, 'logo-phone.png'), clip: {x: 0, y: 0, width: 390, height: 160}});
  });
  await test('no page errors (phone)', async () => ok(!P.errors.length, P.errors.join(' | ')));
  await P.ctx.close();
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
