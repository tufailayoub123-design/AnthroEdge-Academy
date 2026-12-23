#!/bin/sh
set -eu
if [ "${CI:-}" != "true" ]; then echo 'Run only in a fresh isolated CI checkout.' >&2; exit 1; fi
if [ -e .dev.vars ]; then echo 'Refusing to overwrite local configuration.' >&2; exit 1; fi
mkdir -p test-artifacts
printf 'ACADEMY_OWNER_EMAIL=seedy@sites.test\n' > .dev.vars
PID=''
cleanup() { if [ -n "$PID" ]; then kill "$PID" 2>/dev/null || true; fi; rm -f .dev.vars; }
trap cleanup EXIT INT TERM
# Phase 1 must work without activating later CMS migrations.
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_academy.sql
BROWSER_DIR="${RUNNER_TEMP:-/tmp}/academy-owner-browser"
npm install --prefix "$BROWSER_DIR" --ignore-scripts --no-audit --no-fund playwright@1.57.0
node "$BROWSER_DIR/node_modules/playwright/cli.js" install --with-deps chromium
node scripts/run-framework.mjs dev > test-artifacts/owner-dev-server.log 2>&1 &
PID=$!
node --input-type=module -e 'for(let i=0;i<90;i++){try{const r=await fetch("http://127.0.0.1:5173/");if(r.ok)process.exit(0);}catch{}await new Promise(r=>setTimeout(r,1000));}process.exit(1)'
PLAYWRIGHT_PACKAGE="$BROWSER_DIR/package.json" node tests/owner-browser.mjs
