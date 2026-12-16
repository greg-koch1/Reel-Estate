// Draws the pictures in site/ from the logo in index.html and the map picture site/map-view.jpg: the card shown when someone shares a
// link (share-card-1.jpg), the home-screen icons and favicon.ico. Run by hand after changing the logo or the map picture, then commit:
//   PLAYWRIGHT=<path to playwright> CHROME=<path to Chrome> node build/images.mjs
// Apps keep their own copy of a share card, so a changed card needs a new number in its name, here and in index.html.
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT || 'playwright');
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(ROOT, ...p);
const html = readFileSync(at('index.html'), 'utf8');
const logo = /<svg class="logo"[\s\S]*?<\/svg>/.exec(html)[0];
const icon = decodeURIComponent(/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,([^"]*)"/.exec(html)[1]);
const b64 = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const font = w => `@font-face{font-family:"Public Sans";font-weight:${w};src:url(${b64(at('vendor', 'public-sans', `public-sans-latin-${w}-normal.woff2`), 'font/woff2')})}`;

const card = `<style>${[500, 700].map(font).join('')}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;font-family:"Public Sans";color:#14201b;background:url(${b64(at('site', 'map-view.jpg'), 'image/jpeg')}) 0 0/1200px 630px}
div{position:absolute;left:44px;top:44px;bottom:44px;width:520px;padding:44px 44px 40px;display:flex;flex-direction:column;background:#fff;border-radius:22px;box-shadow:0 2px 4px rgba(0,0,0,.16),0 16px 48px rgba(0,0,0,.22)}
svg{width:400px;height:205px;margin-left:-6px;fill:#1769aa;stroke:#1769aa;stroke-width:4;stroke-linejoin:round}
h1{margin-top:26px;font-size:82px;line-height:1;font-weight:700;letter-spacing:-.025em}
p{margin-top:12px;font-size:35px;line-height:1.25;font-weight:500;color:#566660}
b{margin-top:auto;font-size:30px;font-weight:700;color:#1769aa}
</style><div>${logo}<h1>TopoTrout</h1><p>Colorado trout water</p><b>topotrout.com</b></div>`;

const browser = await chromium.launch({executablePath: process.env.CHROME || undefined});
const shot = async (w, h, body, opt) => {
  const page = await browser.newPage({viewport: {width: w, height: h}});
  await page.setContent(`<!doctype html><meta charset="utf-8">${body}`);
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot(opt);
  await page.close();
  return buf;
};
writeFileSync(at('site', 'share-card-1.jpg'), await shot(1200, 630, card, {type: 'jpeg', quality: 88}));
// home-screen icons: the fish on white, with room around it for the rounded or round mask phones apply
const square = (px, pad, bg) => shot(px, px, `<style>body{margin:0;background:${bg}}svg{display:block;width:${px - 2 * pad}px;height:${px - 2 * pad}px;margin:${pad}px}</style>${icon}`, {type: 'png', omitBackground: true});
for (const [name, px] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]]) writeFileSync(at('site', `${name}.png`), await square(px, Math.round(px * .09), '#fff'));
// favicon.ico: 16, 32 and 48 px PNGs behind an icon directory
const sizes = [16, 32, 48], pngs = [];
for (const s of sizes) pngs.push(await square(s, 0, 'transparent'));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  head[o] = s; head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(off, o + 12);
  off += pngs[i].length;
});
writeFileSync(at('site', 'favicon.ico'), Buffer.concat([head, ...pngs]));
await browser.close();
