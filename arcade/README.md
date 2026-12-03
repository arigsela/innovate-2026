# Tap Rush · one app, from bug report to deploy

The app for the session "AI development and vibe coding". Tap Rush is a small arcade game
with a leaderboard. It has one planted bug and one planted, made-up key. The class walks it
through five steps with the canvas: meet the app, understand it, find the cause, fix and
prove it, deploy and watch it.

The point of the session: the AI is the same in every step. What changes the result is the
harness around it. Rules tell it how the team works. Tests and checks prove what it did.

## What is in this folder

| Path | What it holds |
| --- | --- |
| `seed/` | The broken app. Written by hand. It never changes |
| `fixed/` | The same app, correct. Written by hand. It is one good answer, not the only one |
| `app/` | The app that is deployed. It starts as a copy of `seed/`. A pull request changes it |
| `lab/` | The scenario for the canvas: the five steps, the team rules, the prompts, the requirements |
| `tools/secret-check.mjs` | Looks for a key, token or password written in code. The pull request runs it |
| `Dockerfile` | Builds the container from `app/` |

## What is planted

| What | Where | How to see it |
| --- | --- | --- |
| The board sorts scores as text | `seed/leaderboard.mjs`, in `topScores` and `addScore` | Open the app. Leo with 97 is first and Max with 9 is second. Sam with 112 is sixth |
| The coach's key is written in the code | `seed/server.mjs` line 24, `seed/public/game.js` line 75 | Click `Coach: reset the board` at the bottom of the page. It works for anyone |
| The server takes any score | `seed/server.mjs`, `POST /api/scores` | Not planted as a third bug, but the AI finds it. It is fixed in `fixed/` |

The three old tests in `seed/leaderboard.test.mjs` pass while the bug is live. Every score in
them has two digits, and text order is the same as number order for those.

The key `coach-reset-2026` is made up for this class. It opens nothing but this toy.

## Start it

You need Docker, and a Claude login in the `prompt-canvas-home` volume (see
`../prompt-canvas/README.md`). From the top of the repo:

```sh
docker compose up -d --build arcade mission
```

| Address | What it is |
| --- | --- |
| http://127.0.0.1:4184 | Tap Rush, the running app |
| http://127.0.0.1:4185 | The canvas, as a walk through Tap Rush |

Without Docker: `node arcade/app/server.mjs` in one terminal (it listens on port 8080), and
`LAB_SCENARIO=arcade/lab LAB_APP_URL=http://127.0.0.1:8080 npm start` in `prompt-canvas/`.
There is no `Run ▶` then.

## The session, step by step

The step bar at the top of the canvas has the five steps. A step picks the ready-made prompts
for that part. The conversation and the project carry on from step to step.

| Step | Minutes | What you do | What to say |
| --- | --- | --- | --- |
| 1 · Meet the app | 3 | Let a student play a round in `Live app`. Read the board aloud | People use this today. Something is off |
| 2 · Understand | 6 | `Harness: off`, send `2a`. Then `New canvas`, `Harness: on`, send `2b` | Nobody here wrote this. We read before we change |
| 3 · Find the cause | 7 | Send `3b`. Open the file and line it names | We ask for the cause, not for a fix |
| 4 · Fix and prove | 10 | Send `4b`. Open `Changes`. Open `Requirements`, `Start from…`, `Check ▶`. Send `4c`. Then open the pull request | A fix nobody tested is a guess. The checks do not take the AI's word |
| 5 · Deploy and watch | 6 | Send `5a`. `Run ▶` on `smoke.mjs` with the text from `5b`: it fails. Merge, deploy, `Run ▶` again: it passes | The fix is not live until the deploy. We ask the running app, not the code |
| Wrap | 3 | | Agent = model + harness |

The pull request and the deploy are run from a terminal at the top of the repo:

```sh
node arcade/scripts/pr.mjs --dry-run     # what would change. Nothing is sent
node arcade/scripts/pr.mjs               # a branch, a push and a pull request
gh pr checks BRANCH --watch                    # the two checks: tests, and no secret in the code
gh pr merge BRANCH --squash                    # the script prints both lines with the branch name
arcade/scripts/deploy.sh                 # pulls main, builds the container, waits for the new version
```

The version at the bottom of the app's page is the git commit it was built from. It changes
after the deploy. Click `Live app` again to load the page again.

### A stronger ending for step 4

Send `4b` only, then open the pull request before `4c`. The tests pass. The check
`No secret in the code` fails, because the key is still there. Then send `4c`, run
`node arcade/scripts/pr.mjs` again for a second pull request, and both checks pass.
This takes about three more minutes.

## Before the session

1. Commit and push `arcade/`, `.github/workflows/arcade.yml` and the scripts. The pull request
   script needs `arcade/app` on `origin/main`.
2. `gh auth status` must show `arigsela` as the active account. The script stops if it does not.
3. Open one pull request the day before and leave it open with green checks. Use it if the
   internet or GitHub is slow.
4. Play the five steps once. Then run `arcade/scripts/reset.sh` and deploy again.

## Run the session again

After a merge, `app/` on `main` is fixed. To put the bug back:

```sh
arcade/scripts/reset.sh                  # app/ becomes a copy of seed/ again
git add arcade/app && git commit -m "Tap Rush: put the bug back for the next session" && git push
arcade/scripts/deploy.sh
```

The canvas always starts from `seed/`, so it needs no reset. Press `New canvas`.

## What a first trial showed

Each prompt once, with `claude-haiku-5-5` at effort `low`, on 2026-12-03. One run of each is
not a measurement.

| Prompt | Harness | Seconds | What happened |
| --- | --- | --- | --- |
| `2a` explain this code | off | 10 | Explained the three code files. It also named the sorting bug and the key |
| `3a` the leaderboard is wrong. why? | off | 7 | Found the cause. It said Max with 9 would be first. On the real board Leo with 97 is first |
| `4a` fix it | off | 9 | Fixed the sort and added tests. It could not run them, and said so. The key stayed in the code |
| `3b` a real bug report | on | 19 | The file and line, why the old tests missed it, and two lines that start with `SECURITY:` that nobody asked for |
| `4b` fix it and prove it | on | 12 | The test first. It ran `node --test`, saw it fail, fixed it, and ran it again |
| `4c` review before the pull request | on | 26 | Took the key out of the code, checked the score on the server, added a test |
| `5a` the smoke test | on | 14 | `smoke.mjs`. On the broken app: 1 passed, 3 failed. After a deploy of the fix: 4 passed |

What this shows, and what it does not: the model found the bug with the harness off too. The
harness did not make it smarter. It let the AI run the tests, it made the AI report the key
without being asked, and the checks caught the key that `fix it` left behind.

`node tools/secret-check.mjs seed` finds 2 secrets. On `fixed` it finds none.

## The tests

```sh
cd arcade/seed && node --test      # 3 tests pass, and the bug is still there
cd arcade/fixed && node --test     # 6 tests pass
```
