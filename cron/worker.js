// Reel Estate's hourly clock: a Cloudflare Worker whose Cron Trigger starts the site's "Data and site" workflow on GitHub every hour.
// GitHub's own schedule for that workflow fires only about twice a day, so the workflow keeps it as a backup and this does the real
// timing. It only asks GitHub to run the workflow (workflow_dispatch on main); the build itself still runs on GitHub.
//
// Needs one secret, GITHUB_TOKEN: a fine-grained personal access token for greg-koch1/Reel-Estate with Actions: Read and write.
// A failed start throws, so it shows as an error under the Worker's Settings > Trigger Events, and in its logs.
export const REPO = 'greg-koch1/Reel-Estate';
export const WORKFLOW = 'pages.yml';

export async function startBuild(env, fetchFn = fetch) {
  if (!env || !env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is not set');
  const r = await fetchFn(`https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      // GitHub's API refuses requests without a User-Agent
      'User-Agent': 'reel-estate-cron'
    },
    body: JSON.stringify({ref: 'main'})
  });
  // GitHub answers 204 No Content when the run is queued
  if (r.status !== 204) {
    let why = '';
    try { why = (await r.text()).slice(0, 300); } catch (e) { /* no body */ }
    throw new Error(`GitHub did not start the build: HTTP ${r.status} ${why}`);
  }
  return true;
}

export default {
  async scheduled(controller, env, ctx) {
    await startBuild(env);
    console.log(`started ${WORKFLOW} on ${REPO} for the ${new Date(controller.scheduledTime).toISOString()} run`);
  },
  // a visit to the Worker's address starts nothing; it only says what this is
  async fetch() {
    return new Response('Reel Estate hourly data refresh. It runs on a schedule and does nothing when visited.\n', {headers: {'content-type': 'text/plain; charset=utf-8'}});
  }
};
