// The hourly clock (cron/worker.js): its Cron Trigger asks GitHub to run the site's workflow on main, with the token and headers
// GitHub needs; anything but 204 fails the trigger; a missing token fails before asking; a visit to the Worker starts nothing.
// SITE defaults to the repository root (this folder's parent).
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.env.SITE || path.join(here, '..');
const W = await import(pathToFileURL(path.join(SITE, 'cron', 'worker.js')).href);
const ok = (c, m) => { if (!c) throw new Error(m); };
let failures = 0;
async function test(name, fn) { try { await fn(); console.log('PASS', name); } catch (e) { failures++; console.log('FAIL', name + ':', e.message); } }
const answer = (status, body = '') => ({status, text: async () => body});

await test('the trigger asks GitHub to run pages.yml on main, with the token', async () => {
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({url, init}); return answer(204); };
  await W.default.scheduled({scheduledTime: Date.UTC(2026, 11, 10, 1, 5)}, {GITHUB_TOKEN: 'github_pat_test'}, {waitUntil() {}});
  ok(calls.length === 1, `${calls.length} calls`);
  const {url, init} = calls[0];
  ok(url === 'https://api.github.com/repos/greg-koch1/Reel-Estate/actions/workflows/pages.yml/dispatches', url);
  ok(init.method === 'POST' && JSON.parse(init.body).ref === 'main', JSON.stringify(init));
  ok(init.headers.Authorization === 'Bearer github_pat_test', 'token');
  ok(init.headers['User-Agent'] && init.headers.Accept === 'application/vnd.github+json' && init.headers['X-GitHub-Api-Version'], 'headers');
});
await test('GitHub saying no fails the trigger, with its answer', async () => {
  for (const [status, body] of [[401, '{"message":"Bad credentials"}'], [403, '{"message":"Resource not accessible by personal access token"}'], [404, 'Not Found'], [500, '']]) {
    globalThis.fetch = async () => answer(status, body);
    let err = null;
    try { await W.default.scheduled({scheduledTime: Date.now()}, {GITHUB_TOKEN: 'x'}, {}); } catch (e) { err = e; }
    ok(err && err.message.includes(`HTTP ${status}`) && err.message.includes(body.slice(0, 20)), `${status}: ${err && err.message}`);
  }
});
await test('a network failure fails the trigger too', async () => {
  globalThis.fetch = async () => { throw new Error('connection reset'); };
  let err = null;
  try { await W.default.scheduled({scheduledTime: Date.now()}, {GITHUB_TOKEN: 'x'}, {}); } catch (e) { err = e; }
  ok(err && /connection reset/.test(err.message), String(err));
});
await test('no token: fails without asking GitHub', async () => {
  let asked = 0;
  globalThis.fetch = async () => { asked++; return answer(204); };
  let err = null;
  try { await W.default.scheduled({scheduledTime: Date.now()}, {}, {}); } catch (e) { err = e; }
  ok(err && /GITHUB_TOKEN is not set/.test(err.message) && !asked, String(err));
});
await test('a visit to the Worker starts nothing', async () => {
  let asked = 0;
  globalThis.fetch = async () => { asked++; return answer(204); };
  const r = await W.default.fetch(new Request('https://reel-estate-cron.example.workers.dev/'), {GITHUB_TOKEN: 'x'}, {});
  ok(r.status === 200 && /does nothing when visited/.test(await r.text()) && !asked, 'visit');
});
process.exitCode = failures ? 1 : 0;
