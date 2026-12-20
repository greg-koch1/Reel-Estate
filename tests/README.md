# Tests

Offline tests for the map page (`index.html`), the data build (`build/build.mjs`), the GitHub workflow and the hourly cron Worker (`cron/worker.js`). Nothing here calls a real agency service: every USGS, DWR, NOAA, NRCS, CPW, USFS, NASA GIBS and USGS National Map request is answered by stand-ins in `fixtures/`, and the browser tests serve the page at `https://reel.test/`.

The tests aren't part of the published site. The workflow only copies `index.html`, `vendor/` and the built `data/` into `_site`.

## Setup

- Node 22 or later (the workflow builds with Node 24).
- Playwright and its Chromium: `cd tests && npm install && npx playwright install chromium`.
- Python 3 with Pillow and NumPy (`pip install pillow numpy pyyaml`). `make-fixtures.py` makes the stand-in map tiles the first time a browser test needs them, `snow.test.js` uses Pillow to check PNGs independently, and `data.test.js` reads the workflow with PyYAML.
- tippecanoe 2.79.0 on the PATH, for `roads`, `overlays`, `tiles` and the map checks in `regs`. The first three, and that part of `regs`, print SKIP without it. To build it: `git clone --depth 1 --branch 2.79.0 https://github.com/felt/tippecanoe && cd tippecanoe && make tippecanoe tippecanoe-decode`.

## Running

```sh
sh tests/run-all.sh                 # every suite, with a summary at the end
SUITES="name search" sh tests/run-all.sh
node tests/search.test.js           # one suite
```

Each suite prints PASS or FAIL for every check and exits non-zero if one failed. The suites set the Colorado time zone where it matters (DWR sends Colorado clock times without an offset); `run-all.sh` also sets `TZ=America/Denver`.

Optional environment variables:

| Variable | Default | What it is |
|---|---|---|
| `SITE` | the repository root | the checkout whose `index.html`, `build/`, `cron/`, `vendor/` and workflow are tested |
| `PLAYWRIGHT` | `playwright` (from `tests/node_modules`) | path to another Playwright install |
| `CHROME` | Playwright's own Chromium | path to a Chrome or Chromium binary |
| `TIPPECANOE` | `tippecanoe` on the PATH | path to tippecanoe |
| `AUDIT` | `audit/results` in the repository | the gauge audit results, for `gauge-cards` |

## The suites

| Suite | What it covers |
|---|---|
| `coords` | `parseCoords()` lifted out of the page: 31 coordinate formats and 18 inputs that must be rejected |
| `cron` | the hourly Worker asks GitHub to run `pages.yml` on `main`, and fails loudly when it can't |
| `data` | the shared `reel-data` code, every statewide data set, the build's schedules and fallbacks, the command line, and the workflow file |
| `name` | visitors see TopoTrout; the code, storage keys and site addresses stay Reel Estate |
| `legal`, `feedback`, `about` | the menu's three dialogs, the panel footer, freshness wording, focus and keyboard handling, phone fit |
| `rev1` | the cut-down spot card (land and weather), the menu, the first visit fitting the whole state |
| `search` | coordinate search in the search box, and CPW name search |
| `lands` | names in the search box: public land found the ways people type it, nearest first with the distance on each row, the 30-result limit, the creeks near the map when CPW has more matches than it sends, the waters CPW writes another way ("Thompson River, Big", "Poudre River", "St." or "Saint"), narrowing a water to a county or a public land ("blue lake boulder", "blue lake rmnp") or to part of its name ("blue lake ind"), outlines, the public land each water result is in, and the fallbacks when the weekly file, USGS or CPW doesn't answer |
| `weather` | the National Weather Service forecast on the spot card, including failures and retries |
| `layers` | the layer panel's sections, the wildlife layers, fishing closures and invasive species; run at `/hunt`, where the Wildlife section is, plus the plain page without it |
| `gauges` | the gauge edge cases from the December 2026 audit, and what the gauge cards say |
| `prebuilt` | the page with and without the prebuilt data files gives the same map and cards; stale or bad files are ignored |
| `snow` | the satellite snow map: shared decoding, the build's composite (checked against Pillow) and the page |
| `colorado`, `basemaps`, `logo`, `render`, `render-rev1` | the real, self-hosted MapLibre in headless Chromium (software WebGL) with stand-in base map tiles |
| `roads`, `overlays`, `tiles` | road labels, rivers, CPW land, regulations, trails and the other per-tile layers drawn from small PMTiles archives built with tippecanoe |
| `regs` | special fishing regulations: the parser for CPW's XML, the build's daily `regs` set (retries, the 5% and half-size limits, the kept copy), and the card a click opens, drawn from a small archive and without the tiles; see `docs/special-regulations.md` |
| `gauge-cards` | replays real gauge cards captured by the audit; needs the `gauge-audit` branch's `audit/results` (set `AUDIT`), and prints SKIP without it |
| `link` | Copy link: the view, its layers, base map and spot card go into the link, and opening it brings them back (real MapLibre); wildlife links stay on `/hunt`, and older ones are sent there |
| `no-map` | the plain page shown when the map can't start (no WebGL, a missing library, the Claude preview) |
| `dev` | the development copy, dev.topotrout.com: its Wrangler environment and noindex header, the once-a-day dev run (`build/dev-daily.mjs`, against a stand-in GitHub API), and the page there (Dev badge, tab title, links copied to dev, the daily gauge update in About the data); topotrout.com unchanged |

`prebuilt` compares against the page as it was before the data files existed. It makes `fixtures/index-before.html` from git history (`git show de5554a:index.html`), so it needs a checkout with that commit (not a shallow clone); otherwise it prints SKIP.

Screenshots the browser tests take are written next to them in `tests/` and ignored by git.

## Status (December 19, 2026)

With search results nearest first and narrowed by county or public land, every check in `search` and `lands` passes, and so does everything else that passed before it. `data`, `basemaps` (two checks of Satellite's names) and `render` (the elk hatching on both base maps) had failures on that computer, the same ones with and without the change. `link`, `colorado` (the locate button) and `render` (without `vendor/`) each failed a check in one full run and passed in another or on a re-run.

Earlier the same day, with the special regulations card, every check in the new `regs` suite passes, and so does everything else that passed before it. `data`, `basemaps`, `render` (the elk hatching) and `link` had failures on that computer, with and without the change. `link` passes in full with its 1.6 s waits raised to 12 s, so those two checks only show a slow computer. `logo` timed out on a screenshot in the full run and passed on a re-run.

Earlier the same day, with public land in the search box, every check in the new `lands` suite passes, and so does everything else that passed before it. Five suites had failures on that computer, the same ones with and without the change: `data` (its command-line check expects the services to be out of reach, and they weren't), `colorado` (the locate button outside Colorado), `basemaps` (two checks of Satellite's names), `render` (the elk hatching on both base maps) and `link` (opening a link with everything on, and a reload). `logo` can time out on a screenshot under load and passes on a re-run.

December 17, 2026: on the `dev` branch, with the Wildlife section moved to `/hunt` (`layers` and `render` now run there), every suite that ran passes: all but `roads`, `overlays` and `tiles` (no tippecanoe in that workspace) and `gauge-cards` (no audit results). `link`, `no-map` and `dev` are now part of `run-all.sh`.

December 13, 2026: every suite passed against `main`, with `gauge-cards` run against the `gauge-audit` branch's results. `roads` can fail its zoom-13 shield check once under load and passes on a re-run.
