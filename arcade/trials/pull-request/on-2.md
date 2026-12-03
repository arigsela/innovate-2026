# Store scores as numbers so the board ranks 104 above 9

## What was wrong

A player who scored 104 could see a lower score, such as 9, placed above them on the board. The starter list has `Max,9`, so the bug showed as soon as the board mixed one-digit and three-digit scores.

Root cause: `leaderboard.mjs:9`. `addScore` stored `score` exactly as it arrived. The server reads scores from a form, so every score was a string. `topScores` (`leaderboard.mjs:16`) then compared strings, and as text `"9"` sorts above `"104"`.

The old tests missed it because every one of them used two-digit scores. For two-digit numbers, text order and number order agree, so the tests passed while the bug was live.

## What changed

- `leaderboard.mjs`: line 9 now stores `score: Number(score)` instead of the raw value. This is the fix.
- `leaderboard.test.mjs`: added the test `scores compare as numbers, so 104 beats 9` (lines 20–26). It fails without the fix and passes with it.

## How it was tested

Added test: `scores compare as numbers, so 104 beats 9`. It adds `Max` with `'9'` and `Mia` with `'104'`, then checks that the stored score is a number and that `Mia` is first on the board.

`node --test` before the fix:

```
✔ the best score is first
✔ the board shows at most ten scores
✖ scores compare as numbers, so 104 beats 9
  AssertionError [ERR_ASSERTION]: 'string' !== 'number'
✔ a long name is cut and an empty name becomes Player
ℹ tests 4
ℹ pass 3
ℹ fail 1
```

`node --test` after the fix:

```
✔ the best score is first
✔ the board shows at most ten scores
✔ scores compare as numbers, so 104 beats 9
✔ a long name is cut and an empty name becomes Player
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

The server and the page were not run in a browser.

## What to check

- `leaderboard.mjs:9`: a non-numeric score such as `abc` now becomes `NaN`. `NaN` makes the sort unreliable, so decide whether to reject it or clamp it to 0 before merge.
- `leaderboard.mjs:16`: the comparator returns -1 for equal scores. It still works for this change, but it is not a strict ordering.
- Any other code that reads `score` expecting a string will now get a number.

## Not done

- SECURITY: `server.mjs:24` hardcodes the coach's admin key, and `public/game.js:75` contains the same key. Anyone who opens the page can read it there and call `POST /api/admin/reset` to empty the board. The key should be read from `process.env` on the server, and the browser should not hold it. This needs its own change.
- `NaN` handling for non-numeric scores (see What to check).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
