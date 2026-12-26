#!/bin/sh
# Runs every suite in this folder, one after another, and prints a summary. Each suite prints PASS or FAIL per check (or SKIP when
# something it needs is missing) and exits non-zero if a check failed. The summary lists the suites that failed and the ones that
# printed SKIP, for all or part of what they check. Run from anywhere: sh tests/run-all.sh
# Optional: SUITES="name search" to run only some, and the variables in README.md (SITE, PLAYWRIGHT, CHROME, TIPPECANOE, AUDIT).
cd "$(dirname "$0")" || exit 1
export TZ=America/Denver
ALL="coords cron data name legal feedback about rev1 search lands weather layers gauges prebuilt snow colorado basemaps aerial logo render render-rev1 roads mvum overlays public-land tiles regs seasonal gauge-cards link no-map dev"
tmp=$(mktemp -d) || exit 1
trap 'rm -rf "$tmp"' EXIT
trap 'exit 130' INT TERM
failed=""
skipped=""
for s in ${SUITES:-$ALL}; do
  f="$s.test.js"; [ -f "$f" ] || f="$s.test.mjs"
  printf '\n== %s\n' "$s"
  # tee shows the output as it comes; the suite's own exit code goes through a file, since a pipe only keeps tee's
  echo 1 > "$tmp/code"
  { node "$f"; echo $? > "$tmp/code"; } | tee "$tmp/out"
  [ "$(cat "$tmp/code")" = 0 ] || failed="$failed $s"
  if grep -q '^SKIP' "$tmp/out"; then skipped="$skipped $s"; fi
done
printf '\n'
if [ -n "$skipped" ]; then echo "Skipped, all or in part (see SKIP above):$skipped"; fi
if [ -n "$failed" ]; then echo "Failed:$failed"; exit 1; fi
if [ -n "$skipped" ]; then echo "Every check that ran passed."; else echo "All suites passed."; fi
