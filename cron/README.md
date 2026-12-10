# Hourly data refresh (Cloudflare Worker)

GitHub's own hourly schedule for the **Data and site** workflow fires only about twice a day (11 runs from December 5 to 9, 2026,
6 to 13 hours apart). GitHub delays and drops scheduled runs when it's busy. This Worker fixes the timing. Its Cron Trigger runs at
5 minutes past every hour (UTC) and asks GitHub to run `pages.yml` on `main` (`workflow_dispatch`). The build itself still runs on
GitHub, and GitHub's schedule stays in `pages.yml` as a backup.

It runs within Cloudflare's free plan, which allows 5 Cron Triggers per account and 100,000 requests a day.

## Setup (once, about 10 minutes)

### 1. A GitHub token that can only start this repository's workflows

1. On GitHub, go to **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Fill in the token:
   - **Token name:** `reel-estate-cron`
   - **Resource owner:** greg-koch1
   - **Expiration:** the longest offered. Note the date.
3. Under **Repository access**, choose **Only select repositories** and pick **Reel-Estate**.
4. Under **Permissions > Repository permissions**, set **Actions** to **Read and write**. GitHub adds Metadata (read-only) itself.
5. Generate the token and copy it. GitHub shows it only once.

### 2. The Worker, in the Cloudflare dashboard

1. Go to **Workers & Pages > Create > Start with Hello World**, name it `reel-estate-cron`, and select **Deploy**.
2. Select **Edit code**, replace everything with the contents of `cron/worker.js`, and select **Deploy**.
3. Under **Settings > Variables and Secrets**, select **Add**.
   - **Type:** Secret
   - **Name:** `GITHUB_TOKEN`
   - **Value:** the token from step 1
4. Under **Settings > Trigger Events** (Triggers), select **Add > Cron Triggers**.
   - **Schedule:** `5 * * * *`

   Cloudflare can take up to 15 minutes to start a new trigger.

Or, with Wrangler, run these from this folder: `npx wrangler deploy`, then `npx wrangler secret put GITHUB_TOKEN`.

## Checking it

- **On GitHub:** **Actions > Data and site** should show a `workflow_dispatch` run every hour, a few minutes after :05.
- **On Cloudflare:** the Worker's **Settings > Trigger Events > View events** lists each run. A failed one shows GitHub's answer. A 401 means the token expired or was revoked: make a new one (step 1) and replace the secret.
- **When the token runs out:** the site falls back to GitHub's twice-a-day schedule, and the page asks the agencies directly whenever its saved data is more than 3 hours old.

Visiting the Worker's address does nothing but say what it is. Only the schedule starts a build.
