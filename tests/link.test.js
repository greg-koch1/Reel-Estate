// Copy link (December 2026): the button in the map's corner and on the spot card copies a link to this view, with its layers, base map and
// open spot card, and opening that link brings them back. Real, self-hosted MapLibre with the stand-in base map tiles from
// make-fixtures.py and the stand-in services in fixtures/services.js. Everything in the link sits after the #, so no server sees it.
// SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const {idle, unhurried} = require('./fixtures/idle.js');
const fs = require('fs'), path = require('path');
const {make} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..'), FIX = path.join(__dirname, 'fixtures');
if (!fs.existsSync(path.join(FIX, 'dem.png'))) require('child_process').execFileSync('python3', [path.join(__dirname, 'make-fixtures.py'), FIX], {stdio: 'inherit'});
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.pbf': 'application/x-protobuf', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json'};
const EXPOSE = `;(function () { var ml = window.maplibregl; if (!ml || ml.__wrapped) return; var M = ml.Map;
  var W = class extends M { constructor(o) { super(o); window.__map = this; } };
  window.maplibregl = new Proxy(ml, {get: function (t, k) { return k === 'Map' ? W : k === '__wrapped' ? true : t[k]; }}); })();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

async function open(browser, hash = '', o = {}) {
  const ctx = o.ctx || await browser.newContext({viewport: o.phone ? {width: 390, height: 844} : {width: 1280, height: 860}, isMobile: !!o.phone, hasTouch: !!o.phone, timezoneId: 'America/Denver'});
  const page = await ctx.newPage(), errors = [], reqs = [], respond = make(Date.now());
  // the clipboard, kept in the page; noCopy stands for a browser that refuses
  await page.addInitScript(no => { window.__clip = null; Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async t => { if (no) throw new Error('not allowed'); window.__clip = t; }}}); }, !!o.noCopy);
  if (o.saved) await page.addInitScript(s => { if (!localStorage.getItem('reel-estate-v1')) localStorage.setItem('reel-estate-v1', s); }, JSON.stringify(o.saved));
  // whether this page was opened with a link that has layers, noted before MapLibre shortens the address
  await page.addInitScript(() => { window.__linkOn = /&on=/.test(location.hash); });
  page.on('pageerror', e => errors.push(String(e)));
  await unhurried(page);
  await page.route('**/*', async route => {
    const url = route.request().url(), u = new URL(url), p = decodeURIComponent(u.pathname);
    if (/^(data|blob):/.test(url)) return route.continue();
    reqs.push(url);
    const file = (f, extra) => { if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return route.fulfill({status: 404, body: ''});
      return route.fulfill({contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: extra ? Buffer.concat([fs.readFileSync(f), Buffer.from(extra)]) : fs.readFileSync(f)}); };
    // topotrout.com/hunt is the same page (published as hunt.html), with the Wildlife section
    if (u.host === 'topotrout.com') return file(path.join(SITE, p === '/' || p === '/hunt' ? 'index.html' : p), /maplibre-gl\.js$/.test(p) ? EXPOSE : null);
    if (/USGSTopo|USGSImageryOnly/.test(p)) return file(path.join(FIX, 'topo.png'));
    if (/USGSHydroCached/.test(p)) return file(path.join(FIX, 'hydro.png'));
    if (/\/export$/.test(p)) return o.noPictures ? route.fulfill({status: 500, body: ''}) : file(path.join(FIX, 'hydro.png'));
    if (/elevation-tiles-prod\/terrarium/.test(p)) return file(path.join(FIX, 'dem.png'));
    const a = respond(url, route.request().postData());
    if (a && !a.bin) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    if (/\/query$/.test(p)) return route.fulfill({contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: []})});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  // o.lands: where the page should end up when it sends itself on (an old link with wildlife goes to /hunt)
  await page.goto('https://topotrout.com/' + hash, o.lands ? {waitUntil: 'commit'} : undefined);
  if (o.lands) await page.waitForURL(o.lands, {timeout: 30000});
  await page.waitForFunction(() => window.__map && window.__map.loaded !== undefined && window.__map.isStyleLoaded(), null, {timeout: 90000});
  await started(page);
  return {ctx, page, errors, reqs};
}
// The page turns a link's layers on once MapLibre says it has loaded, or 5 s after the style if it never does, and asks for the gauges
// then too. 0.9 s later it puts the whole link back in the address, which MapLibre had shortened to the view.
async function started(page) {
  await page.waitForFunction(() => { const s = window.__map.getStyle().sources.gauges.data; return s && s.features && s.features.length > 3; }, null, {timeout: 60000});
  if (await page.evaluate(() => window.__linkOn)) await page.waitForFunction(() => /&on=/.test(location.hash), null, {timeout: 30000});
}
const state = page => page.evaluate(() => { const m = window.__map, c = m.getCenter(); return {z: +m.getZoom().toFixed(2), lat: +c.lat.toFixed(4), lng: +c.lng.toFixed(4), turn: +m.getBearing().toFixed(1), tilt: Math.round(m.getPitch()),
  on: [...document.querySelectorAll('[data-l]')].filter(x => x.checked).map(x => x.dataset.l).sort().join(), wild: [...document.querySelectorAll('[data-wv]')].filter(x => x.checked).map(x => +x.dataset.wv).sort((a, b) => a - b).join(),
  base: document.querySelector('[data-base][aria-checked="true"]').dataset.base, names: document.querySelector('#names').checked, card: document.querySelector('#insp').hidden ? null : document.querySelector('#i-ll').textContent,
  feat: document.querySelector('#i-feat').innerText.trim(), hash: location.hash, toast: (document.querySelector('.toast') || {}).innerText || ''}; });
const tick = (page, k) => page.evaluate(k => document.querySelector(`[data-l="${k}"]`).click(), k);
const copy = async (page, sel = '.copyview') => { await page.click(sel); await page.waitForFunction(() => window.__clip); return page.evaluate(() => window.__clip); };
const hashOf = u => u.slice('https://topotrout.com/'.length);

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const BIG = '#12.5/40.6281/-105.8045';

  const A = await open(browser, BIG);
  await test('the corner button is labeled, and copies the view with the layers that are on', async () => {
    ok(await A.page.$eval('.copyview', b => b.textContent === 'Copy link' && /with its layers/.test(b.title) && b.type === 'button'), 'label');
    await idle(A.page);
    const u = await copy(A.page);
    ok(u === 'https://topotrout.com/#12.5/40.6281/-105.8045&on=hill,hydro', u);
    const s = await state(A.page);
    ok(/Link copied/.test(s.toast) && /same layers\.$/.test(s.toast.trim()), s.toast);
    await A.page.screenshot({path: path.join(__dirname, 'link-laptop.png')});
  });
  // the wildlife layers are on topotrout.com/hunt, and a link copied there opens there
  let full;
  const W = await open(browser, 'hunt' + BIG);
  await test('on /hunt: layers, hidden sections, picked wildlife layers, Satellite without names, tilt and turn all go in the link', async () => {
    for (const k of ['gauges', 'land', 'elk', 'gold']) await tick(W.page, k);
    await W.page.evaluate(() => { document.querySelector('[data-wv="36"]').click(); document.querySelector('[data-g="fish"]').click(); document.querySelector('[data-base="sat"]').click(); document.querySelector('#names').click();
      window.__map.jumpTo({bearing: 30, pitch: 45}); window.__clip = null; });
    full = await copy(W.page);
    const q = new URLSearchParams(full.split('#')[1].split('&').slice(1).join('&')), on = q.get('on').split(',').sort().join();
    ok(full.startsWith('https://topotrout.com/hunt#12.5/40.6281/-105.8045/30/45&on='), full);
    ok(on === 'elk,gauges,hill,hydro,land', 'a layer in a switched-off section should stay out: ' + on);
    ok(q.get('wild').split(',').includes('36') && q.get('wild').split(',').length === 2 && q.get('base') === 'sat' && q.get('names') === 'off' && !q.has('pin'), full);
  });
  await test('opening that link brings all of it back, on /hunt', async () => {
    const before = await state(W.page), B = await open(browser, hashOf(full)), s = await state(B.page);
    ok(await B.page.evaluate(() => location.pathname) === '/hunt', 'not on /hunt');
    for (const k of ['z', 'lat', 'lng', 'turn', 'tilt', 'wild', 'base', 'names']) ok(s[k] === before[k], `${k}: ${s[k]} not ${before[k]}`);
    ok(s.on === 'elk,gauges,hill,hydro,land', s.on);
    ok(await B.page.evaluate(() => ['gauges', 'land', 'hydro-nl', 'wild-hatch'].every(id => window.__map.getLayoutProperty(id, 'visibility') !== 'none') && window.__map.getLayoutProperty('gold', 'visibility') === 'none'), 'map layers');
    ok(await B.page.evaluate(() => { const s = window.__map.getStyle().sources.gauges.data; return s && s.features.length > 3; }), 'gauges loaded');
    ok(s.hash === '#' + full.split('#')[1], 'the address should keep the whole link: ' + s.hash);
    ok(!B.errors.length, B.errors.join(' | '));
    await B.ctx.close();
  });
  await test('a reload keeps the layers; moving the map shortens the address again', async () => {
    const B = await open(browser, hashOf(full));
    await B.page.reload(); await B.page.waitForFunction(() => window.__map && window.__map.isStyleLoaded(), null, {timeout: 90000}); await started(B.page);
    ok((await state(B.page)).on === 'elk,gauges,hill,hydro,land', 'after a reload');
    await B.page.evaluate(() => window.__map.panBy([60, 0], {duration: 0})); await B.page.waitForTimeout(700);
    ok(!/&on=/.test((await state(B.page)).hash), (await state(B.page)).hash);
    await B.ctx.close();
  });
  await test("a link's layers still come on when USGS's map pictures fail, which keeps MapLibre from ever saying it has loaded", async () => {
    const B = await open(browser, hashOf(full).replace('&names=off', ''), {noPictures: true});
    await B.page.waitForFunction(() => document.querySelector('[data-l="gauges"]').checked, null, {timeout: 12000});
    await B.page.waitForFunction(() => { const s = window.__map.getStyle().sources.gauges.data; return s && s.features && s.features.length > 3; }, null, {timeout: 15000});
    await B.ctx.close();
  });
  await test("a link doesn't change the visitor's own saved base map and names, until they pick one", async () => {
    const B = await open(browser, hashOf(full), {saved: {base: 'topo', names: true, open: {}, view: {c: [-105.5, 39.5], z: 9}}});
    const own = () => B.page.evaluate(() => JSON.parse(localStorage.getItem('reel-estate-v1')));
    await B.page.evaluate(() => window.__map.panBy([60, 0], {duration: 0})); await B.page.waitForTimeout(700);
    let s = await own(); ok(s.base === 'topo' && s.names === true, JSON.stringify(s));
    await B.page.click('[data-base="sat"]'); await B.page.waitForTimeout(500);
    s = await own(); ok(s.base === 'sat', 'their own pick: ' + JSON.stringify(s));
    await B.ctx.close();
  });
  await A.ctx.close(); await W.ctx.close();

  await test('a link made with wildlife layers on before they moved to /hunt opens there, with them on', async () => {
    const R = await open(browser, BIG + '&on=elk,hydro,hill,gauges&wild=36,44', {lands: /\/hunt#12\.5\/40\.6281\/-105\.8045&on=elk,hydro,hill,gauges&wild=36,44$/}), s = await state(R.page);
    ok(s.on === 'elk,gauges,hill,hydro' && s.wild === '36,44', JSON.stringify([s.on, s.wild]));
    ok(!R.errors.length, R.errors.join(' | '));
    await R.ctx.close();
  });
  await test('without /hunt, a link has no wildlife to carry and nothing to switch on', async () => {
    const P = await open(browser, BIG + '&on=hydro,hill,gauges&wild=36');
    ok(await P.page.evaluate(() => location.pathname) === '/' && !(await P.page.$('[data-l="elk"], [data-wv]')), 'wildlife on the plain page');
    await tick(P.page, 'land');
    const u = await copy(P.page);
    ok(u === 'https://topotrout.com/#12.5/40.6281/-105.8045&on=hill,hydro,gauges,land', u);
    ok(!P.errors.length, P.errors.join(' | '));
    await P.ctx.close();
  });

  let gaugeUrl, at;
  await test('from a gauge card, the link marks the gauge, and opening it shows the same card', async () => {
    const C = await open(browser, BIG);
    await tick(C.page, 'gauges');
    at = await C.page.waitForFunction(() => { const s = window.__map.getStyle().sources.gauges.data, f = s && s.features && s.features.find(x => x.properties.fresh); return f && f.geometry.coordinates; }, null, {timeout: 30000}).then(x => x.jsonValue());
    await C.page.evaluate(c => window.__map.jumpTo({center: c, zoom: 13}), at); await idle(C.page);
    const p = await C.page.evaluate(c => { const q = window.__map.project(c); return [q.x, q.y]; }, at);
    await C.page.mouse.click(p[0], p[1]); await C.page.waitForFunction(() => document.querySelector('#i-feat h2'));
    const name = await C.page.$eval('#i-feat h2', e => e.textContent);
    gaugeUrl = await copy(C.page, '#i-link');
    ok(/&pin=[\d.]+,-[\d.]+&card=gauges$/.test(gaugeUrl), gaugeUrl);
    ok(/this spot marked/.test((await state(C.page)).toast), 'toast');
    await idle(C.page);
    await C.page.screenshot({path: path.join(__dirname, 'link-card-laptop.png')});
    const D = await open(browser, hashOf(gaugeUrl));
    await D.page.waitForFunction(() => document.querySelector('#i-feat h2'), null, {timeout: 20000});
    ok(await D.page.$eval('#i-feat h2', e => e.textContent) === name, 'card');
    ok((await state(D.page)).card === `${at[1].toFixed(5)}, ${at[0].toFixed(5)}`, (await state(D.page)).card);
    ok(!C.errors.length && !D.errors.length, [...C.errors, ...D.errors].join(' | '));
    await C.ctx.close(); await D.ctx.close();
  });
  await test('nothing after the # reaches a server: no request carries the layers or the spot as a link would', async () => {
    const D = await open(browser, hashOf(gaugeUrl));
    ok(!D.reqs.some(r => /[&?]on=|card=gauges|[&?]pin=/.test(r)), D.reqs.filter(r => /on=|pin=/.test(r)).join());
    await D.ctx.close();
  });
  await test('phone: the spot sits above the card, the corner button is there until the card covers it, and the card has its own', async () => {
    const P = await open(browser, hashOf(gaugeUrl), {phone: true});
    await P.page.waitForFunction(() => document.querySelector('#i-feat h2'), null, {timeout: 20000});
    const r = await P.page.evaluate(c => { const q = window.__map.project(c), card = document.querySelector('#insp').getBoundingClientRect(); return {y: q.y, x: q.x, top: card.top, over: document.documentElement.scrollWidth > innerWidth}; }, at);
    ok(r.y > 72 && r.y < r.top && r.x > 0 && r.x < 390 && !r.over, JSON.stringify(r));
    ok(await P.page.isVisible('#i-link') && !(await P.page.isVisible('.copyview')), 'buttons with the card open');
    ok(await P.page.evaluate(() => { const b = document.querySelector('#i-link').getBoundingClientRect(), c = document.querySelector('#i-copy').getBoundingClientRect(); return b.bottom < innerHeight && Math.abs(b.top - c.top) < 2; }), 'the card link should sit by the coordinates, in view without scrolling');
    await idle(P.page);
    await P.page.screenshot({path: path.join(__dirname, 'link-card-phone.png')});
    await P.page.click('#i-close');
    ok(await P.page.isVisible('.copyview'), 'corner button');
    const b = await P.page.$eval('.copyview', e => { const q = e.getBoundingClientRect(); return [q.width, q.height, q.right, q.bottom]; });
    ok(b[0] >= 29 && b[1] >= 29 && b[2] <= 390 && b[3] < 844, b.join());
    const u = await copy(P.page); ok(!/pin=/.test(u), 'closed card still in the link: ' + u);
    await idle(P.page);
    await P.page.screenshot({path: path.join(__dirname, 'link-phone.png')});
    await P.ctx.close();
  });
  await test('a link to the whole state made on a laptop fits the whole state on a phone, and the other way around', async () => {
    const P = await open(browser, '#6.44/39.03/-106.78&on=hydro,hill,cutt', {phone: true}), s = await state(P.page);
    const b = await P.page.evaluate(() => { const q = window.__map.getBounds(); return [q.getWest(), q.getEast()]; });
    ok(b[0] <= -109 && b[1] >= -102.1 && s.on === 'cutt,hill,hydro', JSON.stringify([b, s.on]));
    await P.ctx.close();
    const L = await open(browser, '#5.16/39/-105.55&on=hydro,hill'), z = (await state(L.page)).z;
    ok(z > 6, 'zoom ' + z); await L.ctx.close();
  });
  await test('older links to the three trail layers turn on Trails, and a new link says trails', async () => {
    for (const on of ['usfs', 'nps', 'other', 'nps,hydro,usfs,other,trails']) {
      const T = await open(browser, `#12/40.6/-105.8&on=${on}`), s = await state(T.page);
      ok(s.on === (/hydro/.test(on) ? 'hydro,trails' : 'trails') && !T.errors.length, `${on}: ${s.on} ${T.errors}`);
      if (on === 'usfs' || /hydro/.test(on)) { const u = await copy(T.page); ok(u.endsWith(`&on=${/hydro/.test(on) ? 'trails,hydro' : 'trails'}`), u); }
      await T.ctx.close();
    }
  });
  await test('a link copied while closures were under Access still turns them on, in Fishery', async () => {
    const old = await open(browser, BIG + '&on=hydro,hill,gauges,closures,land');
    const s = await state(old.page), n = await old.page.$$eval('[data-grp="fish"] .gcount, [data-grp="access"] .gcount', l => l.map(x => x.textContent));
    ok(s.on === 'closures,gauges,hill,hydro,land', s.on);
    ok(n.every(x => /1 on/.test(x)) && await old.page.evaluate(() => window.__map.getLayoutProperty('clos-pt', 'visibility')) === 'visible', n.join());
    ok(/[=,]closures[,&]/.test(await copy(old.page)), 'a new link leaves them out');
    ok(!old.errors.length, old.errors.join());
    await old.ctx.close();
  });
  await test('plain links, odd links and later links', async () => {
    const P = await open(browser, BIG), s = await state(P.page);
    ok(s.on === 'hill,hydro' && s.z === 12.5 && s.base === 'topo', 'a plain link changed: ' + JSON.stringify(s));
    const O = await open(browser, '#12/40.6/-105.8&on=gauges,nosuch,constructor,__proto__&wild=abc&pin=51.5,-0.1&card=<b>x'), o = await state(O.page);
    ok(o.on === 'gauges' && o.card === null && !O.errors.length, JSON.stringify([o.on, o.card, O.errors]));
    const N = await open(browser, '#12/40.6/-105.8&on=none'); ok((await state(N.page)).on === '', 'none'); await N.ctx.close();
    // pasted into a page that is already open: only the part after the # changes
    await P.page.evaluate(() => { window.__old = 1; location.hash = '#11/39.5/-106.5&on=hydro,snotel'; });
    await P.page.waitForFunction(() => !window.__old && window.__map && window.__map.isStyleLoaded(), null, {timeout: 60000}); await started(P.page);
    const q = await state(P.page); ok(q.on === 'hydro,snotel' && q.z === 11 && q.lat === 39.5, JSON.stringify(q));
    ok(!P.errors.length, P.errors.join()); await P.ctx.close(); await O.ctx.close();
  });
  await test("when the browser won't copy, the link is shown, selected, to copy by hand", async () => {
    const X = await open(browser, BIG, {noCopy: true});
    await idle(X.page);
    await X.page.click('.copyview'); await X.page.waitForSelector('.toast input');
    const r = await X.page.evaluate(() => { const i = document.querySelector('.toast input'); return [i.value, document.activeElement === i, i.selectionEnd - i.selectionStart === i.value.length, document.querySelector('.toast').innerText]; });
    ok(r[0].startsWith('https://topotrout.com/#12.5/') && r[1] && r[2] && /Copy this link/.test(r[3]), JSON.stringify(r));
    await X.page.screenshot({path: path.join(__dirname, 'link-nocopy.png')});
    await X.ctx.close();
  });
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
