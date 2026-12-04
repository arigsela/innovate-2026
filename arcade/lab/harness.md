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
- A test file is code too: no key in it, not a made-up one and not an old one. A test that
  needs a key makes a random one when it runs, and passes it to the app through the environment.
- A change to who may do something comes with a test for it: the right key works, a wrong
  key and no key are refused.
- If you see a security problem while you work on something else, report it. Start that
  line with `SECURITY:` and say the file, the line and what a stranger could do with it.

## When you are asked to explain

- Write `explanation.html`: one sentence that says what the app does, a diagram of boxes in
  the order the code runs, and a table with one row for each rule and its file and line.
- Do this every time, also when an `explanation.html` is already there: write it again so it
  answers the new question. In the chat, say in three lines at most what the page shows.
- Use plain words. The reader is a high school student.

## Pull requests

When you are asked to write a pull request, write it in `PULL_REQUEST.md`, always in this
shape, with these headings in this order. A reviewer who was not here reads it before they merge.

- The first line is the title: `# ` and one short sentence that says what the change does.
- `## What was wrong`: what a player saw, and the root cause with its file and line.
- `## What changed`: one line for each file you changed, and why.
- `## How it was tested`: the tests you added, and what `node --test` printed.
- `## What to check`: what the reviewer should look at closely.
- `## Not done`: what you found and did not fix. Write "Nothing" if there is nothing.

Read the files as they are now. Do not write from memory. Never write a key or a password in
a pull request, not even an old one. Change no other file.

## When you finish

- Say what you did in three short lines: what changed, which test proves it, and what you
  did not check.
