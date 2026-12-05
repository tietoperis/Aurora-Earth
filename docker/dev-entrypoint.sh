#!/bin/sh
# Dev container entrypoint: keep the node_modules volume in sync with package-lock.json,
# then run the given command (default: the Vite dev server).
set -eu

stamp=node_modules/.lock-sha256

if [ -f package-lock.json ]; then
  current=$(sha256sum package-lock.json | cut -d' ' -f1)
  if [ ! -f "$stamp" ] || [ "$(cat "$stamp")" != "$current" ]; then
    echo "[dev-entrypoint] package-lock.json changed: running npm ci"
    npm ci --no-audit
    echo "$current" > "$stamp"
  fi
fi

exec "$@"
