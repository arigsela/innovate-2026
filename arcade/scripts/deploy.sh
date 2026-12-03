#!/usr/bin/env bash
# Deploys Tap Rush: builds the container again from arcade/app and starts it.
#
#   arcade/scripts/deploy.sh             pulls main first, then deploys
#   arcade/scripts/deploy.sh --no-pull   deploys the files as they are on this computer
#
# The version the app reports is the git commit it was built from. The page shows it at the
# bottom, and /api/health reports it, so the room can see that the new code is live.
set -euo pipefail
cd "$(dirname "$0")/../.."

if [ "${1:-}" != "--no-pull" ]; then
  git pull --ff-only origin main
fi

# The coach's key lives in .env, which git ignores. One is made the first time.
touch .env
if ! grep -q '^ARCADE_ADMIN_KEY=.' .env; then
  echo "ARCADE_ADMIN_KEY=$(openssl rand -hex 12)" >> .env
  echo "Made a coach key in .env. It is not in the code and not in git."
fi

ARCADE_VERSION="$(git rev-parse --short HEAD)"
if ! git diff --quiet HEAD -- arcade/app; then ARCADE_VERSION="$ARCADE_VERSION+local"; fi
export ARCADE_VERSION
echo "Deploying Tap Rush, version ${ARCADE_VERSION}…"
docker compose up -d --build arcade

# The deploy is done when the running app says it is the new version.
for _ in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:4184/api/health 2>/dev/null | grep -q "\"version\":\"$ARCADE_VERSION\""; then
    echo "Live: $(curl -fsS http://127.0.0.1:4184/api/health)"
    exit 0
  fi
  sleep 1
done
echo "The app did not report version $ARCADE_VERSION within 30 seconds. Look at: docker logs arcade" >&2
exit 1
