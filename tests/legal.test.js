// Terms and privacy (December 12, 2026): its own dialog, opened from the menu (About the data, Terms and privacy, Feedback) or the panel
// footer's Terms link. It holds Terms of use and Privacy; About the data no longer does, but keeps the Keep in mind lines about private
// streambeds and CPW property rules. Focus starts on Close and goes back to whatever opened it; Esc, Close and the backdrop close it;
// only one dialog is open at a time; nothing in it says Reel Estate; it fits a phone. Self-contained: every service answers 404, so the
// page runs on its live fallback with nothing loaded. Mocked MapLibre.
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
const STUB = `window.maplibregl = (() => {
  class Map {
    constructor(o) { this.h = {}; this.opts = o; this.z = o.zoom; this.src = {}; this.imgs = new Set(); this.qrf = []; this.style = o.style;
      this.c = o.center || [-105.5, 39]; for (const k in o.style.sources) this.src[k] = {setData(d) { this.data = d; }};
      this.lay = new Set(o.style.layers.map(l => l.id)); window.__map = this; setTimeout(() => this.fire('load'), 30); }
    on(ev, a, b) { (this.h[ev] = this.h[ev] || []).push(b || a); return this; }
    fire(ev, e) { (this.h[ev] || []).forEach(f => f(e || {})); }
    addControl() {} getSource(k) { return this.src[k]; } getLayer(id) { return this.lay.has(id) ? {id} : undefined; }
    setLayoutProperty() {} setPaintProperty() {} getLayoutProperty() { return 'visible'; } getZoom() { return this.z || 7; }
    getBounds() { return {getWest: () => -109, getEast: () => -102, getNorth: () => 41, getSouth: () => 37}; }
    getCenter() { return {lng: this.c[0], lat: this.c[1]}; } easeTo() {} fitBounds() {} setTerrain() {} setSky() {}
    hasImage(id) { return this.imgs.has(id); } addImage(id) { this.imgs.add(id); } getCanvas() { return {style: {}}; }
    queryRenderedFeatures() { return this.qrf; } getPitch() { return 0; }
  }
  const C = class {};
  return {Map, NavigationControl: C, GeolocateControl: C, ScaleControl: C, addProtocol() {}};
})();`;
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }

async function open(browser, ctxOpts = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}, timezoneId: 'America/Denver', ...ctxOpts});
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u === 'https://reel.test/') return route.fulfill({contentType: 'text/html', body: PAGE});
    if (u.includes('maplibre-gl.js')) return route.fulfill({contentType: 'text/javascript', body: STUB});
    return route.fulfill({status: 404, contentType: 'application/json', body: '{}'});
  });
  await page.goto('https://reel.test/');
  await page.waitForFunction(() => window.__map && window.__map.imgs.size > 10);
  return {ctx, page, errors};
}
const flat = s => s.replace(/\s+/g, ' ').trim();
const active = page => page.evaluate(() => document.activeElement.id || document.activeElement.dataset.act || document.activeElement.tagName);
const isOpen = (page, id) => page.$eval(`#${id}`, d => d.open);
async function fromMenu(page, act) {
  await page.click('#menubtn');
  await page.click(`#menu [data-act="${act}"]`);
  await page.waitForFunction(id => document.querySelector(`#${id}`).open, act);
}
// the text under a heading, up to the next heading
const section = (page, id) => page.evaluate(id => { const h = document.getElementById(id); let s = '', n = h.nextElementSibling;
  while (n && n.tagName !== 'H3') { s += n.innerText + ' '; n = n.nextElementSibling; } return s; }, id).then(flat);

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
  const A = await open(browser);

  await test('the menu lists About the data, Terms and privacy, Feedback, and the arrow keys walk all three', async () => {
    await A.page.click('#menubtn');
    const items = await A.page.$$eval('#menu [role="menuitem"]', b => b.map(x => [x.textContent, x.dataset.act]));
    ok(JSON.stringify(items) === '[["About the data","about"],["Terms and privacy","terms"],["Feedback","feedback"]]', JSON.stringify(items));
    const seq = [];
    for (const k of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'End', 'Home']) { await A.page.keyboard.press(k); seq.push(await active(A.page)); }
    ok(seq.join(',') === 'terms,feedback,about,feedback,feedback,about', seq.join(','));
    await A.page.keyboard.press('Escape');
  });
  await test('Terms and privacy opens from the menu with focus on Close, and Esc gives focus back to the menu button', async () => {
    await A.page.click('#menubtn');
    await A.page.keyboard.press('ArrowDown');
    await A.page.keyboard.press('Enter');
    await A.page.waitForFunction(() => document.querySelector('#terms').open);
    ok(await A.page.$eval('#menu', m => m.hidden), 'menu still open');
    ok(await active(A.page) === 'terms-x', 'focus not on Close: ' + await active(A.page));
    ok(!(await isOpen(A.page, 'about')) && !(await isOpen(A.page, 'feedback')), 'another dialog opened too');
    ok(await A.page.$eval('#terms', d => d.getAttribute('aria-labelledby')) === 'terms-h' && await A.page.$eval('#terms-h', e => e.textContent) === 'Terms and privacy', 'dialog label');
    await A.page.screenshot({path: path.join(__dirname, 'terms-laptop.png')});
    await A.page.keyboard.press('Escape');
    ok(!(await isOpen(A.page, 'terms')) && await active(A.page) === 'menubtn', 'Esc: ' + await active(A.page));
  });
  await test('Terms of use: as is, no warranty, not a legal ruling or navigation tool, your own risk, limited liability, Colorado law', async () => {
    const t = await section(A.page, 'terms-use');
    for (const re of [/^By using TopoTrout you agree to these terms\./, /free and provided as is, with no warranty of any kind/, /agencies named under About the data and can be out of date, incomplete or wrong/,
      /It isn't a survey, a legal ruling on land status or access, a navigation tool or a safety device\./, /up to the landowner, the managing agency and Colorado's laws and regulations, not this map/,
      /You are responsible for your own decisions and safety, and for anyone with you\./, /aren't liable for any loss, injury, fine or damage/, /Colorado law governs these terms\./]) ok(re.test(t), re + ' in ' + t);
  });
  await test('Privacy: no accounts or cookies, what goes to the agencies, hosting and cookieless analytics, nothing sold, a contact', async () => {
    const t = await section(A.page, 'terms-privacy');
    for (const re of [/has no accounts and sets no cookies/, /saved only in your own browser/, /your browser sends that point straight to the agencies' services/,
      /The locate button uses your location only to move the map\./, /hosted by Cloudflare, which sees/, /Cloudflare Web Analytics counts visits without cookies/,
      /doesn't sell or share anything about you/, /contact@topotrout\.com/]) ok(re.test(t), re + ' in ' + t);
    ok(await A.page.evaluate(() => document.cookie) === '', 'a cookie was set');
    const all = await A.page.$eval('#terms', d => d.outerHTML);
    ok(!/Reel[\s-]?Estate/i.test(all), 'says Reel Estate');
    ok(!(await A.page.$('#terms a')), 'a link in the dialog');
  });
  await test('the footer reads "About the data · Terms", and Terms opens the dialog and gives focus back to the link', async () => {
    const t = await A.page.$eval('#panel .src', e => e.innerText.trim());
    ok(t === 'Check land status, road closures and regulations on the ground. About the data · Terms', JSON.stringify(t));
    await A.page.$eval('#terms-link', b => b.scrollIntoView());
    await A.page.click('#terms-link');
    await A.page.waitForFunction(() => document.querySelector('#terms').open);
    ok(await active(A.page) === 'terms-x', 'focus not on Close');
    await A.page.click('#terms-x');
    ok(!(await isOpen(A.page, 'terms')) && await active(A.page) === 'terms-link', 'focus not back on the link: ' + await active(A.page));
    // the backdrop closes it, a click inside doesn't
    await A.page.click('#terms-link');
    await A.page.waitForFunction(() => document.querySelector('#terms').open);
    await A.page.click('#terms .ab p');
    ok(await isOpen(A.page, 'terms'), 'a click inside closed it');
    await A.page.mouse.click(8, 8);
    ok(!(await isOpen(A.page, 'terms')), 'backdrop');
  });
  await test('About the data no longer holds the terms, keeps its caveats, and still ends with the not-affiliated line', async () => {
    await fromMenu(A.page, 'about');
    const all = flat(await A.page.$eval('#about', d => d.innerText));
    const h3 = await A.page.$$eval('#about h3', h => h.map(x => x.textContent));
    ok(h3[h3.length - 1] === 'Credits' && !h3.includes('Terms of use') && !h3.includes('Privacy'), JSON.stringify(h3));
    ok(/TopoTrout is a personal project and is not affiliated with or endorsed by any of these agencies\.$/.test(all), all.slice(-200));
    ok(/In Colorado that includes the streambed: where a stream runs through private land, wading or touching the bottom without permission is trespassing\./.test(all), 'streambed line');
    ok(/Many CPW properties come with their own rules, such as walk-in access only, fishing only or set seasons\. Check them before you go\./.test(all), 'CPW rules line');
    for (const re of [/readings are provisional/, /Public land on the map comes from the Bureau of Land Management's and Colorado Parks and Wildlife's maps, not a survey/, /printed regulations and closure notices are what count/, /Don't rely on the map for navigation or safety\./]) ok(re.test(all), re);
    ok(!/Reel[\s-]?Estate/i.test(all), 'About says Reel Estate');
    await A.page.keyboard.press('Escape');
  });
  await test('Feedback still opens from the menu, alone', async () => {
    await fromMenu(A.page, 'feedback');
    ok(!(await isOpen(A.page, 'terms')) && !(await isOpen(A.page, 'about')) && await active(A.page) === 'feedback-x', 'feedback');
    await A.page.keyboard.press('Escape');
  });
  await test('the code keeps the behind-the-scenes name: no comment says TopoTrout, and the shared data code never does', async () => {
    const bad = PAGE.split('\n').filter(l => /^\s*\/\//.test(l) && /TopoTrout/.test(l));
    ok(!bad.length, bad.join(' | '));
    ok(!/TopoTrout/.test(/<script id="reel-data">([\s\S]*?)<\/script>/.exec(PAGE)[1]), 'data block');
  });
  await test('no page errors (laptop)', async () => ok(!A.errors.length, A.errors.join(' | ')));
  await A.ctx.close();

  for (const [name, o] of [['phone', {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}], ['small phone, dark', {viewport: {width: 360, height: 740}, isMobile: true, hasTouch: true, colorScheme: 'dark'}]]) {
    const P = await open(browser, o);
    await test(`${name}: Terms and privacy fits, scrolls to Privacy, and doesn't scroll sideways`, async () => {
      await fromMenu(P.page, 'terms');
      const W = o.viewport.width, Hh = o.viewport.height;
      const r = await P.page.$eval('#terms', d => { const b = d.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom, d.scrollWidth > d.clientWidth + 1]; });
      ok(r[0] >= 0 && r[1] <= W && r[2] >= 0 && r[3] <= Hh && !r[4], JSON.stringify(r));
      await P.page.$eval('#terms-privacy', e => e.scrollIntoView());
      ok(await P.page.$eval('#terms-privacy', (e, Hh) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.top < Hh; }, Hh), 'privacy heading not reachable');
      await P.page.screenshot({path: path.join(__dirname, `terms-${name.replace(/\W+/g, '-')}.png`)});
      ok(!P.errors.length, P.errors.join(' | '));
    });
    await P.ctx.close();
  }
  await browser.close();
  process.exitCode = failures ? 1 : 0;
})();
