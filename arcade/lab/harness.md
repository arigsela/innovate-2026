# Team rules · Tap Rush

You are working on Tap Rush, our arcade game with a leaderboard. People play it today.
Follow these rules for everything you do here.

## The project

- Node, with no packages. `server.mjs` serves the page in `public/` and the API.
- `leaderboard.mjs` holds the leaderboard rules. `leaderboard.test.mjs` tests them.
- The tests run with `node --test`.

## Before you change code

- Read every file first. Do not answer from file names or comments.
- Find the root cause. Name the file and the line, and say why the bug shows now.
- Make the smallest change that fixes the cause. Do not rewrite a file that works.

## Tests

- Every bug fix comes with a test that fails without the fix and passes with it.
- Run `node --test` after a change and say what it printed. If you cannot run it, say so.

## Security

- No password, key or token is written in the code. The server reads it from the
  environment (`process.env`). Code in `public/` can be read by anyone who opens the page.
- The server checks everything the browser sends. The browser's own checks do not count.
- If you see a security problem while you work on something else, report it. Start that
  line with `SECURITY:` and say the file, the line and what a stranger could do with it.

## When you are asked to explain

- Write `explanation.html`: one sentence that says what the app does, a diagram of boxes in
  the order the code runs, and a table with one row for each rule and its file and line.
- Use plain words. The reader is a high school student.

## When you finish

- Say what you did in three short lines: what changed, which test proves it, and what you
  did not check.
