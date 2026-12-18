#!/usr/bin/env bash
# Cloudflare Pages build: kopeerib avaliku saidi kausta dist/.
# Arendusfailid (docs, tests, scripts, README, punktiga algavad failid) jäävad välja.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
for item in *; do
  case "$item" in
    dist|docs|tests|scripts|README.md|ROADMAP.md) continue ;;
  esac
  cp -R "$item" dist/
done
cp _headers dist/_headers
# Kalendri sündmused tulevad failist data/sundmused.json (muudab haldusplatvorm).
node scripts/render-kalender.mjs dist/kalender/index.html dist/index.html dist/toimunud-sundmused/index.html
find dist -name '__pycache__' -prune -exec rm -rf {} +
find dist -name '.DS_Store' -delete
echo "dist/ valmis: $(find dist -type f | wc -l | tr -d ' ') faili"
