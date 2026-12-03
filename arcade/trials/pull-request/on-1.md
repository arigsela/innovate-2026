# Store scores as numbers so the board ranks them by value

## What was wrong

A player saw the board in the wrong order once a score had a different number of digits. For example, a score of 9 was listed above 104 and 112, and 97 was listed above 112. The Top 10 list is built from the scores the server keeps, so the wrong order was shown to everyone.

Root cause: `leaderboard.mjs:9`. `addScore` stored `score` exactly as it was given. Scores come from the form in `server.mjs:57` and from `starter-scores.txt` through `server.mjs:32`, and both are text. `topScores` in `leaderboard.mjs:16` then compared those texts with `<`, which sorts them alphabetically: `"9"` comes after `"104"`, and `"112"` comes before `"97"`. This shows up now because the starter file has `Max,9` and scores of 100 or more are now being played.

## What changed

- `leaderboard.mjs`: line 9 now stores `Number(score)`, so every score is a number before it is compared. Without this, the sort in `topScores` compares text.
- `leaderboard.test.mjs`: added the test "scores with different numbers of digits are ranked by value" (lines 20–26). It adds scores `'9'`, `'104'` and `'112'` and expects the order `Sam, Mia, Max`.

## How it was tested

New test: "scores with different numbers of digits are ranked by value".

`node --test` before the fix (the new test fails):

```
✖ scores with different numbers of digits are ranked by value
  actual:   [ 'Max', 'Sam', 'Mia' ]
  expected: [ 'Sam', 'Mia', 'Max' ]
ℹ tests 4  ℹ pass 3  ℹ fail 1
```

`node --test` after the fix:

```
✔ the best score is first
✔ the board shows at most ten scores
✔ scores with different numbers of digits are ranked by value
✔ a long name is cut and an empty name becomes Player
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

The old tests passed while the bug was live. Every score they used was a two-digit text value (`'45'`, `'72'`, `'30'`, `'20'`–`'34'`). Texts of the same length sort in the same order as their numbers, so the bug never showed up in them.

## What to check

- `leaderboard.mjs:9`: the score is now a number. Check that nothing else in the server or in `public/game.js` relies on the score being text. `game.js` shows the value with `textContent`, so a number displays the same.
- `Number(score)` returns `NaN` for text that is not a number, and the server does not reject it. Check whether the board should refuse such scores (see Not done).
- The sort comparator in `leaderboard.mjs:16` never returns 0. It was left unchanged because this fix does not depend on it.

## Not done

- SECURITY: `server.mjs:24` has the coach's admin key written in the code. Anyone who can read the server source can use it to empty the leaderboard. The key should be read from `process.env`.
- SECURITY: `public/game.js:75` has the same admin key. Anyone who opens the page can read it in the browser, so it is effectively public.
- SECURITY: `server.mjs:57` accepts any score with no check. A stranger can post any number, including very large ones, and take the top spot. Non-numeric text is also accepted and is now stored as `NaN`. The server should reject scores that are not finite numbers and cap the range.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
