#!/bin/sh
# Runs every suite in this folder, one after another, and prints a summary. Each suite prints PASS or FAIL per check (or SKIP when
# something it needs is missing) and exits non-zero if a check failed. Run from anywhere: sh tests/run-all.sh
# Optional: SUITES="name search" to run only some, and the variables in README.md (SITE, PLAYWRIGHT, CHROME, TIPPECANOE, AUDIT).
cd "$(dirname "$0")" || exit 1
export TZ=America/Denver
ALL="coords cron data name legal feedback about rev1 search lands weather layers gauges prebuilt snow colorado basemaps logo render render-rev1 roads overlays tiles regs gauge-cards link no-map dev"
failed=""
for s in ${SUITES:-$ALL}; do
  f="$s.test.js"; [ -f "$f" ] || f="$s.test.mjs"
  printf '\n== %s\n' "$s"
  if ! node "$f"; then failed="$failed $s"; fi
done
printf '\n'
if [ -n "$failed" ]; then echo "Failed:$failed"; exit 1; fi
echo "All suites passed."
