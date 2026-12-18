// Starts the "Data and site" workflow on the dev branch once a data day, so dev.topotrout.com, the development copy, gets that day's
// data. main's runs call it after topotrout.com is deployed (the dev-daily job in .github/workflows/pages.yml), so the dev run copies
// the daily sets and the snow map main has just published and rebuilds only the gauges and fishing closures.
// It starts a run only when there is a dev branch and no run on dev has started since the data day began (5 am Colorado time, as for
// the daily sets; a push to dev counts too), so at most one a day, and the next hourly run on main tries again if one couldn't start.
//
//   GITHUB_TOKEN=<token with actions: write> GITHUB_REPOSITORY=<owner/repo> node build/dev-daily.mjs [--now <ISO time>]
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
import {dataDay} from './build.mjs';

export const BRANCH = 'dev';
export const WORKFLOW = 'pages.yml';

export async function startDevDaily({token, repo, now = Date.now(), fetchFn = fetch, log = console.log}) {
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  if (!repo) throw new Error('GITHUB_REPOSITORY is not set');
  const api = (p, init = {}) => fetchFn(`https://api.github.com/repos/${repo}${p}`, {...init, headers: {
    Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
    // GitHub's API refuses requests without a User-Agent
    'User-Agent': 'reel-estate-dev-daily', ...(init.body ? {'Content-Type': 'application/json'} : {})}});
  const why = async r => { try { return (await r.text()).slice(0, 300); } catch (e) { return ''; } };

  const b = await api(`/branches/${BRANCH}`);
  if (b.status === 404) { log(`no ${BRANCH} branch; nothing to start`); return 'no-branch'; }
  if (!b.ok) throw new Error(`could not look up the ${BRANCH} branch: HTTP ${b.status} ${await why(b)}`);

  const today = dataDay(now);
  const r = await api(`/actions/workflows/${WORKFLOW}/runs?branch=${BRANCH}&per_page=30`);
  if (!r.ok) throw new Error(`could not list the runs on ${BRANCH}: HTTP ${r.status} ${await why(r)}`);
  const runs = ((await r.json()).workflow_runs || []).filter(x => x.head_branch === BRANCH);
  const done = runs.find(x => dataDay(Date.parse(x.created_at)) === today);
  if (done) { log(`${BRANCH} already has a run for the ${today} data day (${done.event}, started ${done.created_at})`); return 'current'; }

  const d = await api(`/actions/workflows/${WORKFLOW}/dispatches`, {method: 'POST', body: JSON.stringify({ref: BRANCH})});
  // GitHub answers 204 No Content when the run is queued (200 when asked for the run's details)
  if (d.status !== 204 && d.status !== 200) throw new Error(`GitHub did not start the ${BRANCH} build: HTTP ${d.status} ${await why(d)}`);
  log(`started ${WORKFLOW} on ${BRANCH} for the ${today} data day`);
  return 'started';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(path.resolve(process.argv[1]))) {
  const i = process.argv.indexOf('--now'), now = i > 0 ? Date.parse(process.argv[i + 1]) : Date.now();
  try {
    await startDevDaily({token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPOSITORY, now});
  } catch (e) {
    // topotrout.com is already deployed by now, so this only warns: the run stays green and the next hourly run tries again
    console.log(`::warning title=dev build not started::${String(e.message || e).replace(/\r?\n/g, ' ')}`);
  }
}
