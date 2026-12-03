#!/usr/bin/env bash
# Puts the bug and the made-up key back, to run the session again: arcade/app becomes a copy
# of arcade/seed. It changes files on this computer only. To run the whole story again,
# commit and push the result, then run arcade/scripts/deploy.sh.
set -euo pipefail
cd "$(dirname "$0")/../.."
rm -rf arcade/app
cp -R arcade/seed arcade/app
echo "arcade/app is the broken app again."
git status --short -- arcade/app
