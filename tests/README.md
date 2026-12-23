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
| `data` | the shared `reel-data` code, every statewide data set (with the weekly `waters` set: CPW's lists asked for 2,000 at a time, pieces joined or kept apart, land tags, distance points, lake numbers in the search keys), the build's schedules and fallbacks, the command line, and the workflow file |
| `name` | visitors see TopoTrout; the code, storage keys and site addresses stay Reel Estate |
| `legal`, `feedback`, `about` | the menu's three dialogs, the panel footer, freshness wording, focus and keyboard handling, phone fit |
| `rev1` | the cut-down spot card (land and weather), federal land named from the `fedland` map tiles with no question to PAD-US, the one question it asks when they can't be read, and the row without a name (none there, down, busy, slow or late), the links on land names, the menu, the first visit fitting the whole state |
| `search` | coordinate search in the search box, and CPW name search; then, with CPW's waters as the weekly file, towns, peaks, flow gauges (by station number too), trailheads, CPW's fishing spots and Gold Medal waters found and opened, the names people type that the old search missed, the weekly copies loaded once the map settles (public land's sources asked only when the box is used), and the time each keystroke takes on a phone 4x slower with full-size files, judged against a fixed piece of work timed in the same browser |
| `lands` | names in the search box: public land found the ways people type it, nearest first with the distance on each row, the 30-result limit, the creeks near the map when CPW has more matches than it sends, the waters CPW writes another way ("Thompson River, Big", "Poudre River", "St." or "Saint"), narrowing a water to a county or a public land ("blue lake boulder", "blue lake rmnp") or to part of its name ("blue lake ind"), outlines, the public land each water result is in, and the fallbacks when the weekly file, USGS or CPW doesn't answer; and the same with `waters.json`, with no CPW request while typing, waters joined across counties, and the same waters in the same order as CPW's live answers |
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

## Status (December 21, 2026)

With search faster (matches looked for from the start of a word, typing on looking only at the last matches, typos looked up once a word, rows out of the list's view not laid out, the weekly copies loaded once the map settles), every check in `search`, `lands`, `name`, `about`, `colorado`, `coords` and `regs` passes. `data` fails its command-line check (it expects the services to be out of reach), as before. `link` fails two checks ("gauges loaded" and "after a reload") on that computer, and fails them the same way with the page from before the change.

The keystroke check in `search` no longer depends on how busy the computer is: it times a fixed piece of work (strings, sorting, 30 elements laid out) in the same slowed-down browser before and after the keystrokes, and allows 50 ms where that work takes 45 ms, more or less in proportion. On a quiet computer search averaged about 0.4 times the fixed work, and with every core kept busy by another program, 0.56 times. A run that fails is tried once more. Its rows are read with textContent: innerText skips the rows scrolled out of the list's view, which aren't drawn.

## Status (December 20, 2026)

With CPW's waters as a weekly file and the new matching, every check in `name`, `about`, `search` and `lands` passes, and so do the new `waters` checks in `data`. Run on a Linux computer with numpy and Pillow added by hand and no tippecanoe (`roads`, `overlays`, `tiles` and part of `regs` print SKIP). `data` (its command-line check, which expects the services to be out of reach), `basemaps` (credits, Satellite's names loading, the weekly names drawn) and `render` (the elk hatching on both base maps) fail there the same way on `dev` without the change. `render`'s check of the page opened from disk failed in one run and passed in another. Three expectations in `lands` changed with the new order of matches: "blue lake" lists every Blue Lake before Blue Lake Upper (a whole name before one that starts with it), and "south boulder" also lists South Fork Middle Boulder Creek (every word typed, in another order).

The keystroke check in `search` (a 390 px phone with the CPU 4x slower, 15,000 made-up waters, 6,000 places and 1,500 lands) passes on its average and median. Its slowest keystrokes, the first three letters of a common word and lists filled by typos, take 100 to 180 ms there.

## Status (December 22, 2026)

With federal land named on the spot card, every check in `rev1`, `colorado` and `render-rev1` passes, and so does everything else that passed before it. `data` (its command-line check, which passes with the network off), `basemaps` (two checks of Satellite's names), `render` (the elk hatching on both base maps) and `link` (two checks, which pass with its 1.6 s waits raised to 12 s) had failures on that computer, the same ones with and without the change. `render` (without `vendor/`) failed in the full run and passed on a re-run.

December 19, 2026: with search results nearest first and narrowed by county or public land, every check in `search` and `lands` passes, and so does everything else that passed before it. `data`, `basemaps` (two checks of Satellite's names) and `render` (the elk hatching on both base maps) had failures on that computer, the same ones with and without the change. `link`, `colorado` (the locate button) and `render` (without `vendor/`) each failed a check in one full run and passed in another or on a re-run.

Earlier the same day, with the special regulations card, every check in the new `regs` suite passes, and so does everything else that passed before it. `data`, `basemaps`, `render` (the elk hatching) and `link` had failures on that computer, with and without the change. `link` passes in full with its 1.6 s waits raised to 12 s, so those two checks only show a slow computer. `logo` timed out on a screenshot in the full run and passed on a re-run.

Earlier the same day, with public land in the search box, every check in the new `lands` suite passes, and so does everything else that passed before it. Five suites had failures on that computer, the same ones with and without the change: `data` (its command-line check expects the services to be out of reach, and they weren't), `colorado` (the locate button outside Colorado), `basemaps` (two checks of Satellite's names), `render` (the elk hatching on both base maps) and `link` (opening a link with everything on, and a reload). `logo` can time out on a screenshot under load and passes on a re-run.

December 17, 2026: on the `dev` branch, with the Wildlife section moved to `/hunt` (`layers` and `render` now run there), every suite that ran passes: all but `roads`, `overlays` and `tiles` (no tippecanoe in that workspace) and `gauge-cards` (no audit results). `link`, `no-map` and `dev` are now part of `run-all.sh`.

December 13, 2026: every suite passed against `main`, with `gauge-cards` run against the `gauge-audit` branch's results. `roads` can fail its zoom-13 shield check once under load and passes on a re-run.
