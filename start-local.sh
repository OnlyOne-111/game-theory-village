#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
printf '%s\n' 'Open http://127.0.0.1:8080/ after the server starts.'
if command -v node >/dev/null 2>&1; then
  PORT=8080 exec node scripts/serve.mjs
elif command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
else
  printf '%s\n' 'Install Node.js 18+ or Python 3, then run this script again.'
  exit 1
fi
