#!/usr/bin/env bash
# Starts everything for the session: the containers, then the bridge that the canvas's
# Pull request tab needs. It opens the canvas in the browser. Leave it running: Ctrl+C stops
# the bridge. The containers keep running.
#
#   arcade/scripts/start.sh
#
# The containers are built again, so both canvases start empty.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [ "$(gh api user --jq .login 2>/dev/null)" != "arigsela" ]; then
  echo "gh is not logged in as arigsela. Run: gh auth switch --user arigsela" >&2
  exit 1
fi
docker compose up -d --build
exec node arcade/scripts/bridge.mjs --open
