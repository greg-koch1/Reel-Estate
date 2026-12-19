// Offline browser test of the menu's Feedback item. Against the stand-in services (fixtures/services.js), with no data files, so the
// page takes its live fallback: the menu lists About the data, Terms and privacy and Feedback and moves between them with the arrow keys,
// Home and End; Feedback opens a dialog with a few words and a mailto link to contact@topotrout.com, focus on Close; Copy address puts the
// address on the clipboard; Esc, Close and the backdrop close it, with focus back on the menu button; it fits a phone and dark mode; and
// nothing in it says Reel Estate. Mocked MapLibre; runs in Colorado time.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const {make} = require('./fixtures/services.js');
const SITE = process.env.SITE || path.join(__dirname, '..');
const NEW = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const ADDR = 'contact@topotrout.com';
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

async function open(browser, {width = 1280, height = 860, dark = false} = {}) {
  const ctx = await browser.newContext({viewport: {width, height}, timezoneId: 'America/Denver', colorScheme: dark ? 'dark' : 'light'});
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], {origin: 'https://reel.test'});
  await ctx.addInitScript(() => localStorage.setItem('reel-estate-v1', JSON.stringify({base: 'topo', open: {}, view: {c: [-105.8, 40.62], z: 8}})));
  const page = await ctx.newPage(), respond = make(Date.now());
  const log = {errors: [], mail: []};
  page.on('pageerror', e => log.errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|500|Failed to load resource/.test(m.text())) log.errors.push(m.text()); });
  await page.route('**/*', async route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: NEW});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    if (u.includes('unpkg.com') || u.includes('fonts.')) return route.fulfill({contentType: 'text/plain', body: ''});
    const a = respond(u, route.request().postData());
    if (a) return route.fulfill({status: a.status, contentType: 'application/json', body: JSON.stringify(a.body)});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  return {ctx, page, log};
}
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const active = page => page.evaluate(() => document.activeElement.id || document.activeElement.dataset.act || document.activeElement.tagName);
const isOpen = (page, id) => page.$eval(`#${id}`, d => d.open);
async function openFeedback(page) {
  await page.click('#menubtn');
  await page.click('#menu [data-act="feedback"]');
  await page.waitForFunction(() => document.querySelector('#feedback').open);
}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const A = await open(browser);

  await test('the menu lists About the data, Terms and privacy, then Feedback, and the arrow keys, Home and End move between them', async () => {
    await A.page.click('#menubtn');
    const items = await A.page.$$eval('#menu [role="menuitem"]', b => b.map(x => [x.textContent, x.dataset.act]));
    ok(JSON.stringify(items) === '[["About the data","about"],["Terms and privacy","terms"],["Feedback","feedback"]]', JSON.stringify(items));
    ok(await active(A.page) === 'about', 'focus does not start on the first item');
    const seq = [];
    for (const k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'Home', 'End']) { await A.page.keyboard.press(k); seq.push(await active(A.page)); }
    ok(seq.join(',') === 'terms,feedback,terms,about,feedback', seq.join(','));
    ok(!(await A.page.$eval('#menu', m => m.hidden)), 'the keys closed the menu');
    // Esc still closes the menu and gives focus back to its button
    await A.page.keyboard.press('Escape');
    ok(await A.page.$eval('#menu', m => m.hidden) && await active(A.page) === 'menubtn', 'Esc');
  });
  await test('picking Feedback with the keyboard closes the menu and opens the dialog with focus on Close', async () => {
    await A.page.click('#menubtn');
    await A.page.keyboard.press('End');
    await A.page.keyboard.press('Enter');
    await A.page.waitForFunction(() => document.querySelector('#feedback').open);
    ok(await A.page.$eval('#menu', m => m.hidden), 'menu still open');
    ok(await active(A.page) === 'feedback-x', 'focus not on Close: ' + await active(A.page));
    ok(!(await isOpen(A.page, 'about')) && !(await isOpen(A.page, 'terms')), 'another dialog opened too');
    await A.page.screenshot({path: path.join(__dirname, 'feedback-laptop.png')});
  });
  await test('the dialog has a heading, a few general words and a mailto link to the address', async () => {
    const t = await A.page.$eval('#feedback', d => d.innerText.replace(/\s+/g, ' ').trim());
    ok(/^Feedback /.test(t) && /TopoTrout is a work in progress/.test(t) && /Send a note to: contact@topotrout\.com Copy address/.test(t), t);
    ok(await A.page.$eval('#feedback', d => d.getAttribute('aria-labelledby')) === 'feedback-h' && await A.page.$eval('#feedback-h', e => e.textContent) === 'Feedback', 'dialog label');
    const a = await A.page.$eval('#feedback-mail', e => ({href: e.getAttribute('href'), text: e.textContent, target: e.target}));
    ok(a.href === `mailto:${ADDR}?subject=TopoTrout%20feedback` && a.text === ADDR && !a.target, JSON.stringify(a));
    ok(!/Reel[\s-]?Estate/i.test(t) && !/Reel[\s-]?Estate/i.test(await A.page.$eval('#feedback', d => d.outerHTML)), 'says Reel Estate');
  });
  await test('Copy address puts the address on the clipboard and says so, then goes back to its label', async () => {
    await A.page.click('#feedback-copy');
    await A.page.waitForFunction(() => document.querySelector('#feedback-copy').textContent === 'Copied');
    ok(await A.page.evaluate(() => navigator.clipboard.readText()) === ADDR, 'clipboard');
    await A.page.waitForFunction(() => document.querySelector('#feedback-copy').textContent === 'Copy address', null, {timeout: 3000});
    ok(await isOpen(A.page, 'feedback'), 'copying closed the dialog');
  });
  await test('Esc, the Close button and a click on the backdrop each close it, with focus back on the menu button', async () => {
    await A.page.keyboard.press('Escape');
    ok(!(await isOpen(A.page, 'feedback')) && await active(A.page) === 'menubtn', 'Esc: ' + await active(A.page));
    await openFeedback(A.page);
    await A.page.click('#feedback-x');
    ok(!(await isOpen(A.page, 'feedback')) && await active(A.page) === 'menubtn', 'Close');
    await openFeedback(A.page);
    // inside the dialog a click doesn't close it
    await A.page.click('#feedback .ab p');
    ok(await isOpen(A.page, 'feedback'), 'a click inside closed it');
    await A.page.mouse.click(8, 8);
    ok(!(await isOpen(A.page, 'feedback')), 'backdrop');
  });
  await test('About the data and Terms and privacy still open from the menu, and only one dialog is open at a time', async () => {
    for (const [act, x] of [['about', 'about-x'], ['terms', 'terms-x']]) {
      await A.page.click('#menubtn');
      await A.page.click(`#menu [data-act="${act}"]`);
      await A.page.waitForFunction(id => document.querySelector(`#${id}`).open, act);
      ok(!(await isOpen(A.page, 'feedback')) && await active(A.page) === x, act);
      await A.page.keyboard.press('Escape');
    }
  });
  await test('the code keeps the behind-the-scenes name: no comment says TopoTrout', async () => {
    const bad = NEW.split('\n').filter(l => /^\s*\/\//.test(l) && /TopoTrout/.test(l));
    ok(!bad.length, bad.join(' | '));
  });
  await test('no page errors (laptop)', async () => ok(!A.log.errors.length, A.log.errors.join(' | ')));
  await A.ctx.close();

  for (const [name, o] of [['phone', {width: 390, height: 844}], ['small phone, dark', {width: 360, height: 740, dark: true}]]) {
    const P = await open(browser, o);
    await test(`${name}: the dialog fits the screen and doesn't scroll sideways`, async () => {
      await openFeedback(P.page);
      const r = await P.page.$eval('#feedback', d => { const b = d.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom, d.scrollWidth > d.clientWidth + 1]; });
      ok(r[0] >= 0 && r[1] <= o.width && r[2] >= 0 && r[3] <= o.height && !r[4], JSON.stringify(r));
      const mail = await P.page.$eval('#feedback-mail', e => { const b = e.getBoundingClientRect(); return b.right; });
      ok(mail <= o.width, 'the address runs off the screen');
      await P.page.screenshot({path: path.join(__dirname, `feedback-${name.replace(/\W+/g, '-')}.png`)});
    });
    await test(`no page errors (${name})`, async () => ok(!P.log.errors.length, P.log.errors.join(' | ')));
    await P.ctx.close();
  }
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
