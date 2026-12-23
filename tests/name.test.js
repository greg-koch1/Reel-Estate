// The public name: visitors see "TopoTrout" everywhere (tab title, header, home-screen name, About the data, every (i) note), while
// the project, the repository, the saved-view key, the data and tiles sites and the data build keep "Reel Estate". Against the
// stand-in services (fixtures/services.js) and data files the build makes from them. Mocked MapLibre; runs in Colorado time.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {make, service} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const NEW = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.z = o.zoom; this.c = o.center; this.src = {}; this.imgs = new Set(); this.vis = {}; this.qrf = []; this.style = o.style;
      for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; this.n = (this.n || 0) + 1; }};
      for (const l of o.style.layers) this.vis[l.id] = (l.layout && l.layout.visibility) || 'visible';
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty(id, p, v) { if (p === 'visibility') this.vis[id] = v; } setPaintProperty() {}
    getLayoutProperty(id, p) { return p === 'visibility' ? this.vis[id] : undefined; } getZoom() { return this.z; }
    getBounds() { return {getWest: () => -105.9, getEast: () => -105.7, getNorth: () => 40.7, getSouth: () => 40.55}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
// the build, run against the stand-in services, into a fresh folder; at = when it ran
async function buildData(at, tag) {
  const {run} = await import(path.join(SITE, 'build', 'build.mjs'));
  const respond = make(at), out = fs.mkdtempSync(path.join(os.tmpdir(), `reel-data-${tag}-`));
  const fetchFn = async (url, init) => {
    const a = respond(url, init && init.body), r = a || {status: 404, body: {}}, buf = r.bin ? Buffer.from(r.bin) : Buffer.from(JSON.stringify(r.body));
    return {ok: r.status === 200, status: r.status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
  await run({out, site: 'https://site.invalid/', now: at, html: NEW, fetchFn, log: () => {}});
  return out;
}

async function open(browser, {html, data, tweak} = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver'});
  // a returning visitor near Big South, zoomed out far enough that the per-tile layers stay quiet
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {cond: true}, view: {c: [-105.8, 40.62], z: 8}})));
  const page = await ctx.newPage(), respond = make(Date.now());
  const log = {svc: {}, data: [], urls: [], errors: []};
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: html});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    let m;
    if ((m = /^https:\/\/reel\.test\/data\/(\w+)\.json$/.exec(u))) {
      log.data.push(m[1]);
      const f = data && path.join(data, `${m[1]}.json`);
      if (!f || !fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
      let body = fs.readFileSync(f, 'utf8');
      if (tweak) body = tweak(m[1], body);
      return route.fulfill({contentType: 'application/json', body});
    }
    // the snow map's tiles, if the build made any
    if ((m = /^https:\/\/reel\.test\/data\/(snow\/[\w/]+\.png)$/.exec(u))) {
      const f = data && path.join(data, m[1]);
      return f && fs.existsSync(f) ? route.fulfill({contentType: 'image/png', body: fs.readFileSync(f)}) : route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
    }
    const s = service(u);
    if (s) { log.svc[s] = (log.svc[s] || 0) + 1; log.urls.push(u); }
    const a = respond(u, route.request().postData());
    if (a) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  await page.waitForFunction(() => window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 3, null, {timeout: 20000});
  return {ctx, page, log};
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const H = 36e5;
const about = page => page.$eval('#about', d => d.open ? d.innerText.replace(/\s+/g, ' ') : null);
async function openAbout(page) {
  await page.click('#menubtn');
  await page.click('#menu [data-act="about"]');
  await page.waitForFunction(() => document.querySelector('#about').open);
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const fresh = await buildData(Date.now() - 30 * 6e4, 'name');
  const A = await open(browser, {html: NEW, data: fresh});

  await test('the page is called TopoTrout: the tab title, the header and the home-screen name', async () => {
    const r = await A.page.evaluate(() => ({title: document.title, h1: document.querySelector('#panel .brand h1').textContent,
      apple: (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content, sub: document.querySelector('#panel .brand .sub').textContent}));
    ok(r.title === 'TopoTrout · Colorado trout water' && r.h1 === 'TopoTrout' && r.apple === 'TopoTrout' && r.sub === 'Colorado trout water', JSON.stringify(r));
  });
  await test('no text a visitor can see or hear says Reel Estate: the panel, About the data and every (i) note', async () => {
    await openAbout(A.page);
    const ab = await about(A.page);
    ok(/TopoTrout puts public data/.test(ab) && /TopoTrout is a personal project and is not affiliated/.test(ab), ab.slice(0, 300));
    await A.page.keyboard.press('Escape');
    const seen = await A.page.evaluate(() => {
      const out = [document.title, document.body.innerText, document.querySelector('#about').innerText];
      for (const b of document.querySelectorAll('#panel .ib[aria-controls^="about-"]')) {
        b.click(); out.push(document.getElementById(b.getAttribute('aria-controls')).innerText); b.click();
      }
      for (const e of document.querySelectorAll('[aria-label], [title], [alt], [placeholder], meta[content]'))
        for (const a of ['aria-label', 'title', 'alt', 'placeholder', 'content']) if (e.getAttribute(a)) out.push(e.getAttribute(a));
      return {all: out.join('\n'), notes: document.querySelectorAll('#panel .ib[aria-controls^="about-"]').length};
    });
    ok(seen.notes === 20, `${seen.notes} notes`);
    const hit = /Reel[\s-]?Estate/i.exec(seen.all);
    ok(!hit, 'still says ' + (hit && seen.all.slice(Math.max(0, hit.index - 80), hit.index + 40)));
    ok(/TopoTrout updated its copy/.test(seen.all) && /TopoTrout collects the latest readings about once an hour/.test(seen.all), 'notes lack the new name');
  });
  await test('the search box, its results and its messages never say Reel Estate', async () => {
    const say = [];
    for (const v of ['rawah', 'rio grande', 'zzzz', '44.4280, -110.5885', '40.62', '40.62808, -105.80445']) {
      await A.page.fill('#q', v);
      await A.page.waitForFunction(() => { const e = document.querySelector('#results'); return !e.hidden && e.children.length && !/Searching/.test(e.innerText); });
      say.push(await A.page.$eval('#results', e => [...e.querySelectorAll('li')].map(l => l.textContent).join('\n')));
    }
    await A.page.fill('#q', '');
    ok(/Rawah Wilderness/.test(say[0]) && /Rio Grande National Forest/.test(say[1]) && /No waters(, public land or places| or public land) match/.test(say[2]) && /TopoTrout maps Colorado only/.test(say[3]), JSON.stringify(say));
    ok(!/Reel[\s-]?Estate/i.test(say.join('\n')) && !/Reel[\s-]?Estate/i.test(await A.page.$eval('#search', e => e.innerText + e.querySelector('input').placeholder)), JSON.stringify(say));
  });
  await test('behind the scenes it is still Reel Estate: the saved view, the data and tiles sites and the data code', async () => {
    // opening a section saves the view under the old key
    await A.page.click('[data-grp="fish"] .gx');
    await A.page.waitForTimeout(300);
    const st = await A.page.evaluate(() => ({keys: Object.keys(localStorage), saved: JSON.parse(localStorage.getItem('reel-estate-v1') || '{}')}));
    ok(st.saved.open && st.saved.open.fish === true && !st.keys.some(k => /topo/i.test(k)), JSON.stringify(st));
    // one public address since December 15, 2026; the github.io tiles site stays for copies of the page that aren't on topotrout.com
    ok(NEW.includes("'https://topotrout.com/'") && NEW.includes("'https://tiles.topotrout.com/'") && NEW.includes("'https://greg-koch1.github.io/reel-estate-tiles/'"), 'site addresses changed');
    ok(!/greg-koch1\.github\.io\/Reel-Estate(?!-tiles)/i.test(NEW), 'the page still points at the old github.io address');
    const data = /<script id="reel-data">([\s\S]*?)<\/script>/.exec(NEW)[1];
    ok(!/TopoTrout/.test(data), 'the data code shared with the build mentions TopoTrout');
    const comments = NEW.split('\n').filter(l => /^\s*\/\//.test(l));
    ok(comments.some(l => /Reel Estate/.test(l)) && !comments.some(l => /TopoTrout/.test(l)), 'code comments renamed');
  });
  await test('no page errors', async () => ok(!A.log.errors.length, A.log.errors.join(' | ')));
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
