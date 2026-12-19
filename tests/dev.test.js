// The development copy, dev.topotrout.com (December 2026): builds of the dev branch deploy a second Worker there (wrangler.jsonc's dev
// environment), kept out of search results (build/_headers), and main's runs start a run on dev once a data day (build/dev-daily.mjs).
// On that address the page shows a Dev badge and a (dev) tab title, copies links to dev.topotrout.com (and dev.topotrout.com/hunt from
// the Wildlife page there), and About the data describes the once-a-day gauge update; on topotrout.com nothing changes. The workflow
// itself is checked in data.test.js; /hunt on topotrout.com in layers.test.js and link.test.js.
// The browser part uses a mocked MapLibre and the stand-in services (fixtures/services.js), with data files the build makes from them,
// in Colorado time. SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const {execFileSync} = require('child_process');
const {make} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const HTML = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const H = 36e5;
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.pbf': 'application/x-protobuf'};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

// wrangler.jsonc: comments sit on their own lines
const wrangler = () => JSON.parse(fs.readFileSync(path.join(SITE, 'wrangler.jsonc'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'));
// build/_headers as [{url, headers: {name: value}}]
function headerRules() {
  const rules = [];
  for (const line of fs.readFileSync(path.join(SITE, 'build', '_headers'), 'utf8').split('\n')) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    if (!/^\s/.test(line)) rules.push({url: line.trim(), headers: {}});
    else { const m = /^\s+([^:]+):\s*(.*)$/.exec(line); rules[rules.length - 1].headers[m[1].toLowerCase()] = m[2].trim(); }
  }
  return rules;
}

// a stand-in for GitHub's REST API: the dev branch (or none), the runs on dev, and what the dispatch answers
function github({branch = true, runs = [], listStatus = 200, dispatchStatus = 204} = {}) {
  const calls = [];
  const fetchFn = async (url, init = {}) => {
    calls.push({url, method: init.method || 'GET', headers: init.headers || {}, body: init.body});
    const res = (status, body) => ({ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body)});
    if (/\/branches\/dev$/.test(url)) return branch ? res(200, {name: 'dev'}) : res(404, {message: 'Branch not found'});
    if (/\/actions\/workflows\/pages\.yml\/runs\?/.test(url)) return res(listStatus, {total_count: runs.length, workflow_runs: runs});
    if (/\/actions\/workflows\/pages\.yml\/dispatches$/.test(url)) return res(dispatchStatus, dispatchStatus === 204 ? null : {message: 'No ref found for: dev'});
    return res(404, {message: 'Not Found'});
  };
  return {fetchFn, calls};
}
const run = (iso, event = 'workflow_dispatch') => ({head_branch: 'dev', event, created_at: new Date(Date.parse(iso)).toISOString(), status: 'completed'});

// the page, with a mocked MapLibre (getBearing and getPitch for Copy link)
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
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; } getBearing() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
// the build, run against the stand-in services, into a fresh folder; at = when it ran
async function buildData(at, tag) {
  const {run: build} = await import(path.join(SITE, 'build', 'build.mjs'));
  const respond = make(at), out = fs.mkdtempSync(path.join(os.tmpdir(), `reel-dev-${tag}-`));
  const fetchFn = async (url, init) => {
    const a = respond(url, init && init.body), r = a || {status: 404, body: {}}, buf = r.bin ? Buffer.from(r.bin) : Buffer.from(JSON.stringify(r.body));
    return {ok: r.status === 200, status: r.status, json: async () => JSON.parse(buf.toString('utf8')), arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)};
  };
  await build({out, site: 'https://site.invalid/', now: at, html: HTML, fetchFn, log: () => {}});
  return out;
}
async function open(browser, host, {data, tweak, phone, at = '/'} = {}) {
  const ctx = await browser.newContext({viewport: phone ? {width: 390, height: 844} : {width: 1280, height: 860}, isMobile: !!phone, hasTouch: !!phone, timezoneId: 'America/Denver'});
  await ctx.addInitScript(() => {
    localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {cond: true}, view: {c: [-105.8, 40.62], z: 8}}));
    window.__clip = null;
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: async t => { window.__clip = t; }}});
  });
  const page = await ctx.newPage(), respond = make(Date.now()), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', async route => {
    const u = route.request().url(), url = new URL(u);
    // /hunt is the same page, published as hunt.html
    if (url.host === host && (url.pathname === '/' || url.pathname === '/hunt')) return route.fulfill({contentType: 'text/html', body: HTML});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    // the page font and the other files the site serves, so the header is measured in its real font
    const own = url.host === host && /^\/vendor\//.test(url.pathname) && path.join(SITE, decodeURIComponent(url.pathname));
    if (own && fs.existsSync(own) && fs.statSync(own).isFile()) return route.fulfill({contentType: TYPES[path.extname(own)] || 'application/octet-stream', body: fs.readFileSync(own)});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    let m;
    if (url.host === host && (m = /^\/data\/(\w+)\.json$/.exec(url.pathname))) {
      const f = data && path.join(data, `${m[1]}.json`);
      if (!f || !fs.existsSync(f)) return route.fulfill({status: 404, contentType: 'text/html', body: '<h1>404</h1>'});
      const body = fs.readFileSync(f, 'utf8');
      return route.fulfill({contentType: 'application/json', body: tweak ? tweak(m[1], body) : body});
    }
    if (url.host === host && (m = /^\/data\/(snow\/[\w/]+\.png)$/.exec(url.pathname))) {
      const f = data && path.join(data, m[1]);
      return f && fs.existsSync(f) ? route.fulfill({contentType: 'image/png', body: fs.readFileSync(f)}) : route.fulfill({status: 404, body: ''});
    }
    const a = respond(u, route.request().postData());
    if (a && !a.bin) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto(`https://${host}${at}`);
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  await page.waitForFunction(() => window.__map.src.gauges.data && window.__map.src.gauges.data.features.length > 3, null, {timeout: 20000});
  return {ctx, page, errors};
}
const header = page => page.evaluate(() => { const t = document.querySelector('#devtag');
  return {title: document.title, h1: document.querySelector('#panel .brand h1').textContent, sub: document.querySelector('#panel .brand .sub').textContent,
    tag: t && !t.hidden && getComputedStyle(t).display !== 'none' ? t.textContent : null, tagTitle: t && t.title}; });
async function copied(page) {
  await page.evaluate(() => { window.__clip = null; document.querySelector('#i-link').click(); });
  await page.waitForFunction(() => window.__clip);
  return page.evaluate(() => window.__clip);
}
async function aboutText(page) {
  await page.click('#menubtn');
  await page.click('#menu [data-act="about"]');
  await page.waitForFunction(() => document.querySelector('#about').open);
  return page.$eval('#about .fresh', d => [...d.querySelectorAll('p')].map(p => ({text: p.innerText.replace(/\s+/g, ' '), warn: p.classList.contains('warn')})));
}
// where the badge sits: right of the name and on its line, left of the menu button, with the subtitle still on one line
const badgeBox = page => page.evaluate(() => {
  const r = e => document.querySelector(e).getBoundingClientRect(), t = r('#devtag'), h = r('#panel .brand h1'), m = r('#menubtn'), s = document.querySelector('#panel .brand .sub');
  const lines = Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight));
  // the name's own width, so a squeezed heading can't hide text running under the badge
  const rg = document.createRange(); rg.selectNodeContents(document.querySelector('#panel .brand h1'));
  const text = rg.getBoundingClientRect().width;
  return {ok: t.left >= h.right && text <= h.width + 0.5 && t.right < m.left && t.top < h.bottom && t.bottom > h.top && lines === 1,
    badge: [t.left, t.right, t.top, t.bottom], name: [h.right, h.top, h.bottom, h.width, text], menu: m.left, lines};
});
const setBuilt = (body, t) => { const j = JSON.parse(body); j.built = new Date(t).toISOString(); return JSON.stringify(j); };

(async () => {
  await test('wrangler: the dev environment is a second Worker on dev.topotrout.com only, serving the same files', async () => {
    const w = wrangler(), d = w.env && w.env.dev;
    ok(w.name === 'reel-estate' && JSON.stringify(w.routes) === JSON.stringify([{pattern: 'topotrout.com', custom_domain: true}, {pattern: 'www.topotrout.com', custom_domain: true}]), 'topotrout.com routes changed: ' + JSON.stringify(w.routes));
    ok(JSON.stringify(Object.keys(w.env)) === '["dev"]' && d, 'environments: ' + JSON.stringify(Object.keys(w.env || {})));
    // its own routes, or Wrangler would deploy it to topotrout.com's; no name of its own, so Wrangler calls it reel-estate-dev
    ok(JSON.stringify(d.routes) === JSON.stringify([{pattern: 'dev.topotrout.com', custom_domain: true}]) && !('route' in d) && !('name' in d), JSON.stringify(d));
    ok(JSON.stringify(d.assets) === JSON.stringify(w.assets) && d.workers_dev === false && d.preview_urls === false && w.workers_dev === true, JSON.stringify(d));
  });

  await test('headers: dev.topotrout.com and workers.dev are kept out of search results; topotrout.com is not', async () => {
    const rules = headerRules(), robots = rules.filter(r => r.headers['x-robots-tag']);
    ok(robots.some(r => r.url === 'https://dev.topotrout.com/*' && r.headers['x-robots-tag'] === 'noindex'), JSON.stringify(robots));
    ok(robots.every(r => /^https:\/\/(dev\.topotrout\.com|:version\.:subdomain\.workers\.dev)\//.test(r.url)), 'a noindex rule that reaches topotrout.com: ' + JSON.stringify(robots));
    // the rules every address shares still apply on dev
    ok(rules.some(r => r.url === '/data/*' && r.headers['access-control-allow-origin'] === '*') && rules.some(r => r.url === '/*' && r.headers['x-content-type-options'] === 'nosniff'), 'shared rules');
  });

  const {startDevDaily, BRANCH, WORKFLOW} = await import(path.join(SITE, 'build', 'dev-daily.mjs'));
  const at = iso => Date.parse(iso), quiet = () => {};
  const go = (o, now) => startDevDaily({token: 't0k', repo: 'greg-koch1/Reel-Estate', now: at(now), log: quiet, ...o});

  await test('daily dev run: started when dev has no run since 5 am Colorado time, with the workflow token and ref dev', async () => {
    ok(BRANCH === 'dev' && WORKFLOW === 'pages.yml', 'names');
    const g = github({runs: [run('2026-12-16T21:10:00-07:00', 'push'), run('2026-12-16T05:20:00-07:00')]});
    ok(await go({fetchFn: g.fetchFn}, '2026-12-17T05:12:00-07:00') === 'started', 'not started');
    const d = g.calls.find(c => c.method === 'POST');
    ok(d && d.url === 'https://api.github.com/repos/greg-koch1/Reel-Estate/actions/workflows/pages.yml/dispatches' && JSON.parse(d.body).ref === 'dev', JSON.stringify(g.calls));
    ok(g.calls.every(c => c.headers.Authorization === 'Bearer t0k' && c.headers['User-Agent'] && c.headers['X-GitHub-Api-Version']), 'headers');
    ok(g.calls.some(c => /\/runs\?branch=dev&/.test(c.url)), 'runs listed for dev only');
    // no runs on dev at all yet
    const e = github();
    ok(await go({fetchFn: e.fetchFn}, '2026-12-17T09:00:00-07:00') === 'started' && e.calls.some(c => c.method === 'POST'), 'first run');
  });

  await test('daily dev run: at most one a day; a push to dev since 5 am counts, and before 5 am yesterday\'s data day still holds', async () => {
    for (const [now, runs] of [
      ['2026-12-17T14:00:00-07:00', [run('2026-12-17T05:11:00-07:00')]],
      ['2026-12-17T14:00:00-07:00', [run('2026-12-17T10:42:00-07:00', 'push'), run('2026-12-16T05:11:00-07:00')]],
      // 4:30 am belongs to the day before, like the daily data sets
      ['2026-12-18T04:30:00-07:00', [run('2026-12-17T05:11:00-07:00')]],
      // a run still in progress counts
      ['2026-12-17T05:40:00-07:00', [{...run('2026-12-17T05:12:00-07:00'), status: 'in_progress'}]],
      // the day the clocks spring forward (March 8, 2026), 5 am MDT
      ['2026-03-08T07:00:00-06:00', [run('2026-03-08T05:10:00-06:00')]]
    ]) {
      const g = github({runs});
      ok(await go({fetchFn: g.fetchFn}, now) === 'current' && !g.calls.some(c => c.method === 'POST'), `started a second run at ${now}`);
    }
    // a run from 4:50 am is yesterday's, so the first run after 5 am starts one
    const g = github({runs: [run('2026-12-17T04:50:00-07:00')]});
    ok(await go({fetchFn: g.fetchFn}, '2026-12-17T05:08:00-07:00') === 'started', 'the 4:50 am run counted for today');
  });

  await test('daily dev run: nothing without a dev branch; GitHub refusing is an error; the command line only warns', async () => {
    const n = github({branch: false});
    ok(await go({fetchFn: n.fetchFn}, '2026-12-17T06:00:00-07:00') === 'no-branch' && n.calls.length === 1, JSON.stringify(n.calls));
    for (const [o, re] of [[{listStatus: 500}, /could not list the runs on dev: HTTP 500/], [{dispatchStatus: 422}, /did not start the dev build: HTTP 422.*No ref found/]]) {
      let err = '';
      try { await go({fetchFn: github(o).fetchFn}, '2026-12-17T06:00:00-07:00'); } catch (e) { err = e.message; }
      ok(re.test(err), err || 'no error');
    }
    let err = '';
    try { await startDevDaily({repo: 'x/y', fetchFn: github().fetchFn}); } catch (e) { err = e.message; }
    ok(/GITHUB_TOKEN is not set/.test(err), err);
    // topotrout.com is already deployed when this runs, so a failure leaves a warning and a green run
    const env = {...process.env};
    delete env.GITHUB_TOKEN;
    const out = execFileSync('node', [path.join(SITE, 'build', 'dev-daily.mjs')], {env, encoding: 'utf8'});
    ok(/^::warning title=dev build not started::GITHUB_TOKEN is not set$/m.test(out), out);
  });

  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const fresh = await buildData(Date.now() - 30 * 6e4, 'fresh'), late = await buildData(Date.now() - 5 * H, 'late');

  const D = await open(browser, 'dev.topotrout.com', {data: fresh});
  await test('on dev.topotrout.com: a Dev badge beside the name and a (dev) tab title; the name itself stays TopoTrout', async () => {
    const r = await header(D.page);
    ok(r.title === 'TopoTrout (dev) · Colorado trout water' && r.h1 === 'TopoTrout' && r.sub === 'Colorado trout water' && r.tag === 'Dev', JSON.stringify(r));
    ok(/dev branch/.test(r.tagTitle) && /topotrout\.com/.test(r.tagTitle) && !/Reel Estate/i.test(r.tagTitle), r.tagTitle);
    const b = await badgeBox(D.page);
    ok(b.ok, 'laptop layout: ' + JSON.stringify(b));
    await D.page.screenshot({path: path.join(__dirname, 'dev-laptop.png'), clip: {x: 0, y: 0, width: 400, height: 140}});
  });
  await test('on dev.topotrout.com: Copy link copies a link to dev.topotrout.com, and the page has no Wildlife section, like topotrout.com', async () => {
    const u = await copied(D.page);
    ok(/^https:\/\/dev\.topotrout\.com\/#8\/40\.62\/-105\.8&on=/.test(u), u);
    ok(!(await D.page.$('[data-grp="wild"], [data-l="elk"]')), 'wildlife on the plain dev page');
  });
  await test('on dev.topotrout.com: About the data says the gauges are saved once a day, and when', async () => {
    const f = await aboutText(D.page), t = f.map(p => p.text).join(' | ');
    const p = f.find(x => /^Daily gauge update:/.test(x.text));
    ok(p && p.text === 'Daily gauge update: This development copy saves the gauges and fishing closures once a day. It last saved them 30 min ago.' && !p.warn, t);
    ok(!/Hourly update/.test(t) && /Flow gauges: readings collected 30 min ago\./.test(t), t);
  });
  await test('no page errors on dev.topotrout.com', async () => ok(!D.errors.length, D.errors.join('\n')));
  await D.ctx.close();

  // the daily copy from 5 hours ago: too old to use, so the page asked the stand-in agencies, and says why without a warning
  const L = await open(browser, 'dev.topotrout.com', {data: late});
  await test('on dev.topotrout.com, 5 hours after the daily update: the page asked the agencies directly, and About says why', async () => {
    const f = await aboutText(L.page), t = f.map(p => p.text).join(' | '), p = f.find(x => /^Daily gauge update:/.test(x.text));
    ok(p && /It last saved them 5 h ago\. That copy is more than 3 hours old, so this page asked the agencies directly\.$/.test(p.text) && !p.warn, t);
    ok(/Flow gauges: readings collected (just now|\d+ min ago), straight from USGS and DWR\./.test(t), t);
  });
  await L.ctx.close();

  // a daily update that hasn't come for 30 hours is late
  const W = await open(browser, 'dev.topotrout.com', {data: late, tweak: (k, b) => k === 'gauges' ? setBuilt(b, Date.now() - 30 * H) : b});
  await test('on dev.topotrout.com, 30 hours after the last update: About warns that it is late', async () => {
    const f = await aboutText(W.page), p = f.find(x => /^Daily gauge update:/.test(x.text));
    ok(p && p.warn && /That is later than usual, so this page asked the agencies directly instead\.$/.test(p.text), JSON.stringify(f));
  });
  await W.ctx.close();

  const P = await open(browser, 'topotrout.com', {data: fresh});
  await test('on topotrout.com nothing changes: no badge, the usual title, links to topotrout.com, the hourly update', async () => {
    const r = await header(P.page);
    ok(r.title === 'TopoTrout · Colorado trout water' && r.h1 === 'TopoTrout' && r.tag === null, JSON.stringify(r));
    const u = await copied(P.page);
    ok(/^https:\/\/topotrout\.com\/#8\/40\.62\/-105\.8&on=/.test(u), u);
    const t = (await aboutText(P.page)).map(p => p.text).join(' | ');
    ok(/Hourly update: TopoTrout last saved the gauges and fishing closures 30 min ago\./.test(t) && !/development copy|Daily gauge update/.test(t), t);
    ok(!P.errors.length, P.errors.join('\n'));
  });
  await P.ctx.close();

  const DH = await open(browser, 'dev.topotrout.com', {data: fresh, at: '/hunt'});
  await test('on dev.topotrout.com/hunt: the badge, the Wildlife section, and links that stay on dev.topotrout.com/hunt', async () => {
    const r = await header(DH.page);
    ok(r.tag === 'Dev' && r.title === 'TopoTrout (dev) · Colorado trout water', JSON.stringify(r));
    ok(await DH.page.$$eval('[data-grp]', s => s.map(x => x.dataset.grp).join()) === 'cond,fish,access,wild,elev', 'sections');
    const u = await copied(DH.page);
    ok(/^https:\/\/dev\.topotrout\.com\/hunt#8\/40\.62\/-105\.8&on=/.test(u), u);
    ok(!DH.errors.length, DH.errors.join('\n'));
  });
  await DH.ctx.close();

  const M = await open(browser, 'dev.topotrout.com', {data: fresh, phone: true});
  await test('on a phone, the badge sits on the line with the name, clear of the menu button, and the subtitle keeps one line', async () => {
    const b = await badgeBox(M.page);
    ok(b.ok, JSON.stringify(b));
    await M.page.screenshot({path: path.join(__dirname, 'dev-phone.png'), clip: {x: 0, y: 0, width: 390, height: 120}});
  });
  await M.ctx.close();

  await browser.close();
  for (const d of [fresh, late]) fs.rmSync(d, {recursive: true, force: true});
  process.exitCode = failures ? 1 : 0;
})();
