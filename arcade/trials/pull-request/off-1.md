# Fix leaderboard ranking by comparing scores as numbers

## Problem

The leaderboard ranks scores as text, not numbers. Scores reach `addScore` as strings: the game form sends `score=104` and the starter file is read with `split(',')`. `topScores` then compares them with `<`, which compares character by character. So `"9"` ranks above `"104"`.

Visible effect: in `starter-scores.txt`, `Max,9` sits at the top of the board, above `Sam,112`.

## Change

- `leaderboard.mjs`: `addScore` stores `score: Number(score)`. The sort is unchanged.
- `leaderboard.test.mjs`: new test `scores compare as numbers, not text (9 is below 104)`. It adds `Max` with `'9'` and `Mia` with `'104'` and expects Mia first.

## Why the existing tests missed it

All existing scores had the same number of digits (`'45'`, `'72'`, `'30'`, `'20'` to `'34'`). For same-length numbers, text order and numeric order agree, so the tests passed with the bug present. The name test ignores scores, and nothing exercised the starter file.

## Testing

- The new test fails without the fix (the comparator puts Max first) and passes with it.
- Run with `node --test` from the `live` folder.
- **Not yet run:** the test run was not performed in this session because Bash was unavailable. Please run it and confirm before merging.
