#!/usr/bin/env bash
# Range requests against GitHub Pages, as a PMTiles reader makes them: the headers that come back and how many bytes.
# One-off, for the PMTiles scoping (see scope/measure.mjs).
SITE=https://greg-koch1.github.io/Reel-Estate
SNOW=$(curl -s "$SITE/data/snow.json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])' 2>/dev/null)
for u in "$SITE/vendor/glyphs/Open%20Sans%20Semibold/0-255.pbf" "$SITE/data/snow/$SNOW/8/52/96.png" "$SITE/vendor/maplibre-gl/5.24.1/maplibre-gl.js" \
  "$SITE/data/burns.json" "https://protomaps.github.io/PMTiles/protomaps(vector)ODbL_firenze.pmtiles" "https://protomaps.github.io/PMTiles/stamen_toner(raster)CC-BY+ODbL_z3.pmtiles"; do
  echo "=== $u"
  echo "--- no range"
  curl -sS --globoff -o /tmp/body -D - -H 'Accept-Encoding: gzip, deflate, br' "$u" | grep -iE '^(HTTP|content-type|content-length|content-encoding|accept-ranges|etag|cache-control|access-control|age|x-cache|vary)'
  echo "body bytes: $(wc -c < /tmp/body)"
  for r in 0-15 100-199 -100; do
    echo "--- Range: bytes=$r (from another origin, with compression offered)"
    curl -sS --globoff -o /tmp/body -D - -H "Range: bytes=$r" -H 'Accept-Encoding: gzip, deflate, br' -H 'Origin: https://example.com' "$u" \
      | grep -iE '^(HTTP|content-type|content-length|content-range|content-encoding|accept-ranges|etag|access-control|age|x-cache)'
    echo "body bytes: $(wc -c < /tmp/body)"
  done
done
