# Sort the leaderboard by number, so 104 ranks above 9

## What was wrong

A player saw the board out of order. Max with 9 points sat at the top, above Sam with 112, and Mia with 104 sat below Leo with 97.

Root cause: `leaderboard.mjs` line 9. `addScore` stored `score` exactly as it arrived. Scores arrive as text: the game form sends them as text (`server.mjs` line 57), and `starter-scores.txt` is read as text. `topScores` (`leaderboard.mjs` line 16) then compared those strings alphabetically, so "9" ranked above "112" and "97" above "104".

It shows now because the comparison only goes wrong when scores have different numbers of digits. Scores of 100 and up, and one-digit scores, are the first to expose it.

## What changed

- `leaderboard.mjs`: line 9 now stores `score: Number(score)`, so every entry holds a number and the board sorts by value. This is the one-line fix for the cause.
- `leaderboard.test.mjs`: added the test "scores that arrive as text sort by number, not by text" (lines 20–26). It adds Mia 104, Leo 97 and Max 9 as text and expects the order Mia, Leo, Max.

## How it was tested

Test added: "scores that arrive as text sort by number, not by text".

Before the fix, `node --test` printed:

```
✖ scores that arrive as text sort by number, not by text
  actual:   [ 'Leo', 'Max', 'Mia' ]
  expected: [ 'Mia', 'Leo', 'Max' ]
ℹ tests 4
ℹ pass 3
ℹ fail 1
```

After the fix, `node --test` printed:

```
✔ the best score is first
✔ the board shows at most ten scores
✔ scores that arrive as text sort by number, not by text
✔ a long name is cut and an empty name becomes Player
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

The old tests all used two-digit scores, where text order and number order agree. That is why they passed while the bug was live.

## What to check

- `leaderboard.mjs` line 9: `Number(score)` turns a non-numeric score into `NaN`. Decide whether that is acceptable or whether the server should reject it. Today a `NaN` score can still scramble the board order.
- The sort in `leaderboard.mjs` line 16 returns -1 when two scores are equal. That is harmless for numbers but worth a look.
- The server was not run and the page was not opened in a browser. Only the ranking logic is covered by tests.

## Not done

Found while working, not fixed in this change:

- SECURITY: `server.mjs` line 24 has the coach's reset key written in the code. Anyone who reads the source can use it. It should be read from `process.env`.
- SECURITY: `public/game.js` line 75 has the same key in the page, so anyone who opens the page can read it and call `/api/admin/reset` to empty the board. The key should not be sent to the browser at all.
- SECURITY: `server.mjs` line 57 does not check the score. Anyone can post any number, such as 999999, to take the top spot, or post text that breaks the board order.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
