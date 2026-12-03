# Fix leaderboard ranking when scores have different digit counts

## Summary

The leaderboard ranked scores as text instead of as numbers. Scores arrive from the
game's form as strings, and `addScore` stored them unchanged. `topScores` then compared
them with `<`, which orders strings alphabetically. So `'9'` ranked above `'45'`, and
`'100'` ranked below `'45'`.

This PR converts the score to a number in `addScore`, before it is stored.

## Root cause

- `server.mjs` reads the score with `form.get('score')`, which always returns a string.
- `leaderboard.mjs` `addScore` stored `score` as given.
- `topScores` sorts with `a.score < b.score`. For strings, that is alphabetical comparison.

## Changes

- `leaderboard.mjs`: `addScore` stores `score: Number(score)`.
- `leaderboard.test.mjs`: new test, "scores with different digit counts are ranked by
  number, not by text". It adds `'9'`, `'45'`, and `'100'` and expects the order Cy, Ben, Ana.

## Why the existing tests missed it

Every score in the existing tests has the same number of digits (`'45'`, `'72'`, `'30'`,
and `20` through `34`). For strings of equal length, alphabetical order matches numeric
order, so the bug never showed. The name-handling test does not involve scoring.

## Testing

- The new test is expected to fail before this change: the text comparison puts `'9'`
  above `'45'`.
- The new test is expected to pass after this change, and all existing tests should still pass.
- **Not yet run.** The author could not run `node --test` in this environment. Run
  `node --test` from the `live` directory before merging and confirm all four tests pass.

## Not in this PR

- The comparator in `topScores` returns `-1` for tied scores. That is inconsistent, but
  it does not cause this bug, so it is left for a separate change.
