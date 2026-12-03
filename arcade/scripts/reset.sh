#!/usr/bin/env bash
# Puts the bug and the made-up key back, to run the session again.
#
#   arcade/scripts/reset.sh           app/ becomes seed/ again, on main, on GitHub and in the container
#   arcade/scripts/reset.sh --local   only the files on this computer. No commit, no push, no deploy
#
# After a pull request is merged, arcade/app on main is the fixed app. This script gets the
# newest main, makes arcade/app a copy of arcade/seed again, commits that one change, pushes
# it, and deploys the broken app. It is a new commit on top of main: no history is rewritten,
# so no force push is needed. Other changes you have not committed are left alone.
set -euo pipefail
cd "$(dirname "$0")/../.."

copy_seed() { rm -rf arcade/app; cp -R arcade/seed arcade/app; }

if [ "${1:-}" = "--local" ]; then
  copy_seed
  echo "arcade/app is the broken app again, on this computer only."
  git status --short -- arcade/app
  exit 0
fi

if [ "$(git rev-parse --abbrev-ref HEAD)" != "main" ]; then
  echo "This is not the main branch. Switch to main first." >&2
  exit 1
fi
if [ "$(gh api user --jq .login 2>/dev/null)" != "arigsela" ]; then
  echo "gh is not logged in as arigsela. Run: gh auth switch --user arigsela" >&2
  exit 1
fi

# The newest main first, so the reset goes on top of the merged pull request.
git pull --rebase --autostash origin main

copy_seed
git add -A -- arcade/app
if git diff --cached --quiet -- arcade/app; then
  echo "arcade/app on main is already the broken app. Nothing to commit."
else
  git commit -q -m "Tap Rush: put the bug back for the next session" -- arcade/app
  echo "Committed: arcade/app is the broken app again."
fi

# The push uses the account gh is logged in as, checked above. The keychain may hold another one.
if [ -n "$(git log --oneline origin/main..HEAD)" ]; then
  git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main
fi

arcade/scripts/deploy.sh --no-pull
