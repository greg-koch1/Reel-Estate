// When the map can't start (December 2026): one page takes the place of the map and its controls, which wouldn't work. It says what
// happened and what to try, for a browser without WebGL (Chromium started with it off), a map library that didn't load, and a start that
// failed for another reason. A browser where the map works never sees it. SITE defaults to the repository root (this folder's parent).
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
const SITE = process.env.SITE || path.join(__dirname, '..');
const TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/json'};
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
async function open(browser, o = {}) {
  const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, colorScheme: 'light', ...o.ctx}), page = await ctx.newPage(), errors = [];
  let loads = 0;
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', route => {
    const u = new URL(route.request().url()), p = decodeURIComponent(u.pathname);
    if (/maplibre-gl(@[\d.]+\/dist\/|\/5\.24\.1\/)maplibre-gl\.js$/.test(u.href) && o.library) return o.library === 'missing' ? route.fulfill({status: 404, body: ''}) : route.fulfill({contentType: 'text/javascript', body: o.library});
    if (u.host !== 'topotrout.com') return route.fulfill({status: 404, body: ''});
    if (p === '/') loads++;
    const f = [path.join(SITE, 'site', p), path.join(SITE, p === '/' ? 'index.html' : p)].find(x => fs.existsSync(x) && fs.statSync(x).isFile());
    return f ? route.fulfill({contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f)}) : route.fulfill({status: 404, body: ''});
  });
  await page.goto('https://topotrout.com/' + (o.hash || ''));
  return {ctx, page, errors, loads: () => loads};
}
const seen = page => page.evaluate(() => ({text: document.body.innerText.replace(/\s+/g, ' '), h1: [...document.querySelectorAll('h1')].filter(e => e.offsetParent).map(e => e.textContent).join(),
  controls: [...document.querySelectorAll('button, input, a')].filter(e => e.getClientRects().length).map(e => e.textContent.trim()), alert: !!document.querySelector('.fatal [role="alert"]'),
  over: document.documentElement.scrollWidth > innerWidth}));

(async () => {
  const off = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--disable-gpu', '--disable-3d-apis', '--disable-webgl', '--disable-webgl2']});
  const A = await open(off);
  await test('without WebGL: says so, gives things to try, and leaves no dead controls', async () => {
    await A.page.waitForSelector('.fatal');
    const s = await seen(A.page);
    ok(s.h1 === "This browser can't draw the map" && s.alert, s.h1);
    ok(/WebGL/.test(s.text) && /another browser/.test(s.text) && /hardware or graphics acceleration/.test(s.text) && /Lockdown Mode/.test(s.text), s.text);
    ok(s.controls.join('|') === 'Try again|contact@topotrout.com', s.controls.join('|'));
    ok(!/Conditions|Flow gauges|Point at the map|Reel Estate/.test(s.text), 'leftovers: ' + s.text);
    ok(await A.page.evaluate(() => { const r = document.querySelector('.fcard .logo').getBoundingClientRect(); return r.width > 50 && r.height > 20; }), 'logo');
    ok(!A.errors.length, A.errors.join(' | '));
    await A.page.waitForLoadState('networkidle');
    await A.page.screenshot({path: path.join(__dirname, 'no-map-laptop.png')});
  });
  await test('Try again loads the page again, keeping a link to a place', async () => {
    const B = await open(off, {hash: '#12/40.66/-105.22&on=hydro,gauges'});
    await B.page.waitForSelector('.fatal');
    await Promise.all([B.page.waitForEvent('load'), B.page.click('.fatal .go')]);
    ok(B.loads() === 2 && new URL(B.page.url()).hash === '#12/40.66/-105.22&on=hydro,gauges', `${B.loads()} ${B.page.url()}`);
    await B.ctx.close();
  });
  await test('fits small phones, light and dark, and scrolls when it has to', async () => {
    for (const [colorScheme, height] of [['light', 740], ['dark', 740], ['light', 420]]) {
      const P = await open(off, {ctx: {viewport: {width: 360, height}, isMobile: true, hasTouch: true, colorScheme}});
      await P.page.waitForSelector('.fatal'); await P.page.waitForLoadState('networkidle');
      ok(!(await seen(P.page)).over, 'wider than the screen');
      if (height === 740) await P.page.screenshot({path: path.join(__dirname, `no-map-phone-${colorScheme}.png`)});
      ok(await P.page.evaluate(() => { const f = document.querySelector('.fatal'); f.scrollTop = 0; const top = document.querySelector('.fcard').getBoundingClientRect().top; f.scrollTop = 9999; const b = document.querySelector('.fhelp').getBoundingClientRect().bottom; return top >= 0 && b <= innerHeight; }), `out of reach at ${height}`);
      await P.ctx.close();
    }
  });
  await A.ctx.close(); await off.close();

  const on = await chromium.launch({executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  await test("a map library that didn't load points at the connection, not the browser", async () => {
    const C = await open(on, {library: 'missing'}); await C.page.waitForSelector('.fatal');
    const s = await seen(C.page);
    ok(s.h1 === "The map didn't load" && /connection/.test(s.text) && !/WebGL/.test(s.text) && s.controls[0] === 'Try again', s.text);
    await C.ctx.close();
  });
  await test("a start that fails while WebGL works doesn't blame WebGL", async () => {
    const C = await open(on, {library: 'window.maplibregl = {Map: class { constructor() { throw new Error("boom"); } }, addProtocol() {}};'}); await C.page.waitForSelector('.fatal');
    const s = await seen(C.page);
    ok(s.h1 === "The map didn't start" && !/WebGL/.test(s.text), s.text);
    await C.ctx.close();
  });
  await test('a preview that blocks the map offers the real site', async () => {
    const C = await open(on, {library: 'window.maplibregl = {Map: class { constructor() { throw new Error("Failed to construct Worker"); } }, addProtocol() {}};'}); await C.page.waitForSelector('.fatal');
    const s = await seen(C.page);
    ok(s.h1 === "This preview can't run the map" && s.controls[0] === 'Open topotrout.com' && await C.page.$eval('.fatal .go', a => a.href) === 'https://topotrout.com/', JSON.stringify(s.controls));
    await C.ctx.close();
  });
  await test('where the map works, none of this shows', async () => {
    const C = await open(on); await C.page.waitForSelector('.copyview', {timeout: 60000});
    ok(!(await C.page.$('.fatal')) && await C.page.isVisible('#panel') && !(await C.page.evaluate(() => document.body.classList.contains('nomap'))), 'shown');
    await C.ctx.close();
  });
  await on.close();
  process.exitCode = failures ? 1 : 0;
})();
