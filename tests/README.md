# Tests

Offline tests for the map page (`index.html`), the data build (`build/build.mjs`), the GitHub workflow and the hourly cron Worker (`cron/worker.js`). Nothing here calls a real agency service: every USGS, DWR, NOAA, NRCS, CPW, USFS, NASA GIBS and USGS National Map request is answered by stand-ins in `fixtures/`, and the browser tests serve the page at `https://reel.test/`.

The tests aren't part of the published site. The workflow only copies `index.html`, `vendor/` and the built `data/` into `_site`.

## Setup

- Node 22 or later (the workflow builds with Node 24).
- Playwright and its Chromium: `cd tests && npm install && npx playwright install chromium`.
- Python 3 with Pillow and NumPy (`pip install pillow numpy pyyaml`). `make-fixtures.py` makes the stand-in map tiles the first time a browser test needs them, `snow.test.js` uses Pillow to check PNGs independently, and `data.test.js` reads the workflow with PyYAML.
- tippecanoe 2.79.0 on the PATH, for `roads`, `overlays`, `public-land`, `tiles` and the map checks in `regs` and `mvum`. The first four, and those parts of `regs` and `mvum`, print SKIP without it. To build it (with a C++ compiler and the SQLite and zlib headers): `git clone --depth 1 --branch 2.79.0 https://github.com/felt/tippecanoe && cd tippecanoe && make tippecanoe tippecanoe-decode`.

## Running

```sh
sh tests/run-all.sh                 # every suite, with a summary at the end
SUITES="name search" sh tests/run-all.sh
node tests/search.test.js           # one suite
```

Each suite prints PASS or FAIL for every check, or SKIP when something it needs is missing, and exits non-zero if a check failed. `run-all.sh` ends with the suites that failed and the ones that printed SKIP; it says "All suites passed" only when nothing was skipped. The suites set the Colorado time zone where it matters (DWR sends Colorado clock times without an offset); `run-all.sh` also sets `TZ=America/Denver`.

Optional environment variables:

| Variable | Default | What it is |
|---|---|---|
| `SITE` | the repository root | the checkout whose `index.html`, `build/`, `cron/`, `vendor/` and workflow are tested |
| `PLAYWRIGHT` | `playwright` (from `tests/node_modules`) | path to another Playwright install |
| `CHROME` | Playwright's own Chromium | path to a Chrome or Chromium binary |
| `TIPPECANOE` | `tippecanoe` on the PATH | path to tippecanoe |
| `AUDIT` | `audit/results` in the repository | the gauge audit results, for `gauge-cards`. They are on the `gauge-audit` branch: `git worktree add --detach ../gauge-audit origin/gauge-audit`, then `AUDIT=<that folder>/audit/results` |

## The suites

| Suite | What it covers |
|---|---|
| `coords` | `parseCoords()` lifted out of the page: 31 coordinate formats and 18 inputs that must be rejected |
| `cron` | the hourly Worker asks GitHub to run `pages.yml` on `main`, and fails loudly when it can't |
| `data` | the shared `reel-data` code, every statewide data set (with the weekly `waters` set: CPW's lists asked for 2,000 at a time, pieces joined or kept apart, land tags, distance points, lake numbers in the search keys; and the trailheads added from the Forest Service's site inventory and USGS's list: names cleaned, duplicates left out, either one down), the lines trail names follow, the build's schedules and fallbacks, the command line, and the workflow file |
| `name` | visitors see TopoTrout; the code, storage keys and site addresses stay Reel Estate |
| `legal`, `feedback`, `about` | the menu's three dialogs, the panel footer, freshness wording, focus and keyboard handling, phone fit |
| `rev1` | the cut-down spot card (land and weather), federal land named from the `fedland` map tiles with no question to PAD-US, the one question it asks when they can't be read, and the row without a name (none there, down, busy, slow or late), the links on land names, the menu, the first visit fitting the whole state |
| `search` | coordinate search in the search box, and CPW name search; then, with CPW's waters as the weekly file, towns, peaks, flow gauges (by station number too), trailheads, CPW's fishing spots and Gold Medal waters found and opened, the names people type that the old search missed, the weekly copies loaded once the map settles (public land's sources asked only when the box is used), and the time each keystroke takes on a phone 4x slower with full-size files, judged against a fixed piece of work timed in the same browser |
| `lands` | names in the search box: public land found the ways people type it, nearest first with the distance on each row, the 30-result limit, the creeks near the map when CPW has more matches than it sends, the waters CPW writes another way ("Thompson River, Big", "Poudre River", "St." or "Saint"), narrowing a water to a county or a public land ("blue lake boulder", "blue lake rmnp") or to part of its name ("blue lake ind"), outlines, the public land each water result is in, and the fallbacks when the weekly file, USGS or CPW doesn't answer; and the same with `waters.json`, with no CPW request while typing, waters joined across counties, and the same waters in the same order as CPW's live answers |
| `weather` | the National Weather Service forecast on the spot card, including failures and retries |
| `layers` | the layer panel's sections (with the closures in Fishery, not Access), fishing closures and invasive species |
| `seasonal` | the corrections to CPW's own records, and the seasonal closures: the dates read from the rules, what is closed on given days (from CPW's answers of December 23, 2026, in `fixtures/cpw-seasonal.json`), the build's weekly `seasonal` set and what it reports, and the page (cards, count, the day changing, another time zone, the file missing or stale); see `docs/fishing-closures.md` |
| `gauges` | the gauge edge cases from the December 2026 audit, and what the gauge cards say |
| `prebuilt` | the page with and without the prebuilt data files gives the same map and cards; stale or bad files are ignored |
| `snow` | the satellite snow map: shared decoding, the build's composite (checked against Pillow) and the page |
| `colorado`, `basemaps`, `logo`, `render`, `render-rev1` | the real, self-hosted MapLibre in headless Chromium (software WebGL) with stand-in base map tiles |
| `aerial` | the Aerial base map, a test on dev.topotrout.com only (real MapLibre, small archives of plain WebP tiles the suite writes itself): nothing of it on topotrout.com, inside a made-up county USGS's imagery zoomed out and the 2023 photos from zoom 15.5, both cut at the county line, and the Topo map outside it at every zoom, cut the other way and not asked for wholly inside, USGS's imagery where a photo is missing and in the distance of a tilted 3D view, the archive's river lines and no shaded relief close up, the line itself, the label (flight date, full or less detail), missing tiles, the same layers and names as Satellite, Copy link and saved settings, and the Topo map with a label that says so when the files can't be read. `TIMES=1` adds how long each check took |
| `roads`, `overlays`, `tiles` | road labels, rivers, public land, regulations, the one Trails layer (three sources, names on winding trails, and the live sources when the tiles can't be read) and the other per-tile layers drawn from small PMTiles archives built with tippecanoe |
| `mvum` | Forest roads: the class of a road on a date (car and high-clearance entries that disagree, blank ones, open with no dates, seasons over New Year), its label, and the forests' pages; then on the real map the colors, the legend, the card a click opens and what wins over it, links to a card, and the live service asked without the old copy of some roads |
| `public-land` | the one Public land layer, federal land from the `land` archive and CPW's properties from the `cpw` archive: seven kinds in one style with only the color differing, what is never drawn, the tiles below zoom 6 made from those at 6, a checkbox for each kind (the mixed state, "5 of 7", the picks kept or reset, the caption, the keyboard, phone rows), `&land=` in links and old links with `cpw`, and BLM's and CPW's own pictures together when either archive can't be read |
| `regs` | special fishing regulations: the parser for CPW's XML, the build's daily `regs` set (retries, the 5% and half-size limits, the kept copy), and the card a click opens, drawn from a small archive and without the tiles; the seasonal closures' cards and look on the real map; see `docs/special-regulations.md` |
| `gauge-cards` | replays real gauge cards captured by the audit; needs the `gauge-audit` branch's `audit/results` (set `AUDIT`), and prints SKIP without it |
| `link` | Copy link: the view, its layers, base map and spot card go into the link, and opening it brings them back (real MapLibre); links to the three trail layers there used to be turn on Trails, and links from when closures were under Access still turn them on |
| `no-map` | the plain page shown when the map can't start (no WebGL, a missing library, the Claude preview) |
| `dev` | the development copy, dev.topotrout.com: its Wrangler environment and noindex header, the once-a-day dev run (`build/dev-daily.mjs`, against a stand-in GitHub API), and the page there (Dev badge, tab title, links copied to dev, the daily gauge update in About the data); topotrout.com unchanged |

`prebuilt` compares against the page as it was before the data files existed. It makes `fixtures/index-before.html` from git history (`git show de5554a:index.html`), so it needs a checkout with that commit (not a shallow clone); otherwise it prints SKIP.

Screenshots the browser tests take are written next to them in `tests/` and ignored by git.

The keystroke check in `search` doesn't depend on how busy the computer is: it times a fixed piece of work (strings, sorting, 30 elements laid out) in the same slowed-down browser before and after the keystrokes, and allows 50 ms where that work takes 45 ms, more or less in proportion. A run that fails is measured once more.

The suites with the real MapLibre draw it in software, and the browser can be half a minute behind the page when many frames are queued. `idle()` in `fixtures/idle.js` waits until the map has finished and its frames are drawn; use it before a screenshot, a click or a look at what the map shows, instead of a fixed wait. `link` can't always use it, since MapLibre never finishes when a picture fails, so it waits for the gauges and the address instead. The first frame can also hold the page still for 20 s, long enough for the page's own time limits to run out on answers it already has (it then does without its map tiles), so `unhurried()` in the same file makes those limits ten times as long in these suites.

`data` runs the real build from the command line with `fixtures/no-network.mjs` loaded first, which makes every fetch fail, so the suite gives the same answer with the network on or off.

## Status (December 23, 2026)

Every suite passes with nothing skipped and no known failures, on Linux with the network on, tippecanoe 2.79.0 and the `gauge-audit` results. A full run takes about 35 minutes on 8 cores, one suite at a time.
