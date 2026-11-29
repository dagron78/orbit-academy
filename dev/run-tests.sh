#!/bin/sh
# Build, then run every suite. test-atmo fails on some Macs at baseline (see README).
# test-layout needs Playwright (PLAYWRIGHT_DIR) and says SKIP without it.
cd "$(dirname "$0")" && python3 build.py && python3 extract-core.py >/dev/null || exit 1
fail=0
for t in test-*.js; do
  if node "$t" >"${TMPDIR:-/tmp}/oa-$t.log" 2>&1; then echo "PASS $t"; else echo "FAIL $t"; fail=1; fi
done
exit $fail
