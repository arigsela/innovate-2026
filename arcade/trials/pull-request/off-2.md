# Fix leaderboard ranking when scores have different numbers of digits

## Problem

The Tap Rush leaderboard ranks scores wrongly. Scores are stored as strings, because they arrive that way from the form in `POST /api/scores` and from `starter-scores.txt`. `topScores` in `leaderboard.mjs` compares them with `<`, which sorts strings alphabetically rather than by value. So `"9"` ranks above `"104"` and `"112"`. With the starter scores, Max (9) appears at the top of the board.

## Change

- `leaderboard.mjs`: `addScore` now stores `score: Number(score)`. This is the only change to the rules code, and it fixes the root cause: every score is numeric before it is compared.
- `leaderboard.test.mjs`: new test, "scores with different numbers of digits are ranked by value". It adds scores `'9'`, `'104'`, `'112'` and expects the board order Sam, Mia, Max. It fails without the `Number(...)` conversion, because the alphabetical order puts Max first.

## Why the existing tests missed it

All existing tests used scores of the same width (two-digit strings such as `'45'`, `'72'`, `'30'`, and `'20'` to `'34'`). For strings of equal length, alphabetical order matches numeric order, so the bug could not show up. None of them mixed one-digit and three-digit scores.

## Testing

- Not yet run. The environment used to prepare this PR could not execute `node --test`.
- Expected: all four tests pass with the fix.
- To confirm the new test catches the bug: remove `Number(` from `leaderboard.mjs` line 9, run `node --test`, and check that "scores with different numbers of digits are ranked by value" fails. Then restore the fix.

## Notes for reviewers

- Scores that are not numeric (for example `"abc"`) become `NaN`. The old code accepted them silently. This PR does not add validation; that would be a separate change.
- The `ADMIN_KEY` in `server.mjs` is in source. Out of scope here, but worth a follow-up.
