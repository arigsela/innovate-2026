# Prompt Canvas

Type a prompt and watch the page build on the right while the AI writes it. Type another
prompt and the same page changes. There are no checks and no scores: it is a place to show
how prompts work, live.

```sh
cd prompt-canvas
npm start          # then open http://127.0.0.1:4179
```

It needs Node, internet and a Claude login (`claude auth login`). It has no dependencies,
and it listens on this computer only.

## The screen

| On screen | What it does |
| --- | --- |
| `1 · YOU AND THE AI` | The conversation. Type in the box and press Enter. Shift+Enter makes a new line. The box grows to fit a long prompt, and you can drag its bottom-right corner to make it taller |
| The small boxes under a prompt | What the AI is doing: `Writing index.html`, `Changing index.html ×4` |
| `2 · THE CANVAS` | The page. While the AI types a new page, the canvas shows the page so far, a few times a second. After each change to a file, it loads the page again |
| `1` `2` `3` `LIVE` | The page as it was after each prompt. `LIVE` is the page now |
| `Page`, `hello.py`, … | Tabs over the canvas, one for the page and one for each file. A file that is not part of a web page, such as a Python script, shows as text with line numbers. The canvas follows the AI: it shows the file it just saved, and goes back to the page when the page changes. When the project has more than one web page, `Page` shows the one the AI saved last |
| `Ready-made prompts…` | Over the prompt box. Puts a prompt in the box; it is not sent until you press `Send ▶`. An entry marked `(copies)` is not a prompt: it is copied, to paste into the page the AI built. The entries are the files in `prompts/`: the first line is the name, the rest is the prompt |
| `Harness: off` / `on` | Beside `Send ▶`. Off: the AI gets your prompt and nothing else. On: it also gets the team rules file, the two npm commands and a note about them. The switch counts for the next prompt, and each prompt in the thread says `HARNESS ON` when it had it. It starts off after a reload and on every new canvas |
| `What is in it?` | Shows what the harness adds, in a `Harness` tab on the canvas: the rules file, the commands the AI may run, and the note. It works before you send anything. Click it again to go back to the page |
| `Run ▶` | Only in the container. On the tab of a `.py`, `.sh`, `.js`, `.mjs` or `.cjs` file: the lab runs that file and shows what it printed under the code. The box beside it takes arguments, the words that go after the file name, such as `grades.csv --out cards`; quotes keep words with spaces together. Files the program makes become tabs. A program gets 10 seconds and no keyboard, so one that asks a question gets an empty answer |
| `Requirements` | Opens a box beside the canvas. Type what the page or program must do, one requirement per line, and press `Check ▶`. A stronger model reads the code of the version on screen. It works for a project with no page, such as a Python script and marks each one ✓ met, ✗ not met or ? cannot tell. Under a short name for the requirement it lists its findings as points: ✗ for a part that is missing, ✓ for a part that is done |
| `Misses → prompt` | Puts the requirements that are not met in the prompt box, so you can send them to the AI and check again |
| `Code` | Shows the file as the AI types it, beside the page |
| `Open ↗` | Opens the page in a new tab |
| `Stop ■` | Stops the AI. The page stays as it is |
| `New canvas` | An empty page and a new conversation. It asks twice |
| `TEXT` and `PAGE` | Make the lab's text or the page bigger and smaller |

## How it works

- Each prompt starts `claude` in one project folder outside this repo. A follow-up prompt
  continues the same conversation (`--resume`), so the AI remembers every earlier prompt.
- With `Harness: off` the AI gets only what you type. Nothing is added to your prompt, and
  it has tools for files only: it cannot run a command. Your own rules, skills, hooks and
  MCP servers are switched off, as in `../legacy/prompt-lab/`.
- With `Harness: on` the lab adds three things:
  - The team rules file, `harness.md`. It is put in the project as `CLAUDE.md`, where
    Claude Code reads it by itself. It shows as a tab, so the room can read it. Change
    `harness.md` to change the rules, then restart.
  - Two commands the AI may run: `npm install` and `npm run build`. Every other command is
    refused.
  - A short note that tells the AI that rule (`COMMAND_NOTE` in `server.mjs`). Without the
    note it joined commands together, was refused, and gave up on npm.
- In one trial, `create a program that says hello world` gave a Python file with the
  harness off (4 of 4 tries), and a dark web page with the footer `Built by Team Innovate`
  with it on (3 of 3 tries). Use a `New canvas` for each side: in the same conversation the
  AI remembers what it built before.
- The rules file is read only when the project folder is under your home folder. Claude
  Code does not read a `CLAUDE.md` in a temp folder, so do not point `LAB_WORK` at one.
- When the project has a `package.json`, the lab runs `npm install` after each prompt, and
  `npm run build` when there is a build script. The canvas then shows the built page
  (`dist/index.html`).
- **This downloads packages from the internet and runs their install scripts on this
  computer.** Start with `LAB_INSTALL=0 npm start` to turn it off. The AI then has no
  command line at all, with the harness on or off, and a library must come from a CDN with
  a `<script>` tag.
- A page that is half written is still shown. The top of a page is mostly styles, so the
  canvas often shows only the background colour until the last seconds.
- Everything is saved in `~/prompt-lab-runs/canvas-<time>/canvas-N/`: `live/` is the page
  now, `after-3/` is the page after prompt 3, and `turn-3.prompt.md` and `turn-3.answer.md`
  are what was said.

## The requirements check

- The checker is a second model (`claude-opus-5-5`). It gets `check-prompt.md`, your
  requirements and the files of the version on screen. It is not told what you asked the AI.
- It reads the code. It does not open the page, run the program or click anything. Its answer is an opinion,
  not a test, and it can be wrong. For something it can only judge by looking, such as
  "looks friendly", it says ? cannot tell.
- You can check an older page: click `1` or `2` first.
- `Start from…` puts a ready-made list in the box. The three lists fit any page or program and go from
  vague to exact: `1 · A wish`, `2 · Some detail`, `3 · Acceptance criteria`. They are the
  files in `requirements/`: the first line is the name, the rest is one requirement per line.
  On one page from a weak prompt, in one trial, they scored 0 of 3 (one `?`), 3 of 5 and
  10 of 12. The exact list is the only one that says what to fix. That trial used an earlier
  wording of the lists, which spoke only of web pages.
- At most 12 requirements in one check. The requirements stay in the box after a reload.
- Each check is saved in `canvas-N/check-M/` as `prompt.md` and `answer.md`.

## An example for a class

`examples/dance-tickets.md` has one app in three acts, with the prompts and the requirements
to copy, and what a first trial showed. `examples/colour-button.md` is a second one that uses the
ready-made requirement lists. `examples/profile-card.md` is a security demo: a page from one
friendly sentence can be taken over through its text box, the team rules prevent it, and
the check finds it.

## A scenario: one existing app, step by step

With `LAB_SCENARIO` set to a scenario folder, the canvas does not start empty. It starts
from an app that exists, and it shows the steps of the work across the top.
`../arcade/lab/` is one, and `../arcade/README.md` has the session it is for.

```sh
LAB_SCENARIO=../arcade/lab npm start
```

| On screen | What it does |
| --- | --- |
| The step bar | One button for each step. A step picks the ready-made prompts for that part of the work, and names the part of the harness that helps there. It changes nothing else: the conversation and the project carry on |
| `Live app` | The app as it runs now, at the scenario's `appUrl`. A change shows here only after it is deployed. Click the tab again to load it again |
| `Pull request` | Only when the scenario has a `shipUrl`. Four rows: open the pull request, its checks, merge, deploy. The buttons call a small server on your own computer (`../arcade/scripts/bridge.mjs`), because the container has no GitHub login |
| `Changes` | The lines the AI changed in the app: red was taken away, green was added. This is what a pull request shows. It follows `1` `2` `3` `LIVE` |

A scenario folder holds a `scenario.json` and, next to it, its own `prompts/`,
`requirements/` and rules file. In a scenario the number a prompt's file name starts with is
its step: `3b-a-bug-report.txt` is in step 3.

| In `scenario.json` | What it sets |
| --- | --- |
| `title` | The name at the top of the page |
| `seed` | The folder every new canvas starts from |
| `appUrl` | Where the app runs, as the browser reaches it. `LAB_APP_URL` replaces it |
| `shipUrl` | Where the bridge listens, as the browser reaches it. `LAB_SHIP_URL` replaces it. Leave it out for no `Pull request` tab |
| `harness` | The rules file that `Harness: on` puts in the project as `CLAUDE.md` |
| `commands` | The commands the AI may run with the harness on, in place of the two npm commands. `["node --test"]` lets it run the tests. That runs code the AI wrote, as the user of the server |
| `steps` | For each step: `n`, `name`, `about` (the line beside the bar) and `part` (the chip on the right) |

Two addresses are for scripts. `GET /api/changes?view=live` gives the changes.
`GET /api/project` gives the files as they are now: `../arcade/scripts/pr.mjs` reads
it to open a pull request.

## Settings

| Variable | Default | What it sets |
| --- | --- | --- |
| `LAB_PORT` | `4179` | The port |
| `LAB_HOST` | `127.0.0.1` | Who can reach the server. The default is this computer only |
| `LAB_MODEL` | `claude-haiku-5-5` | The model. A bigger model is slower to watch |
| `LAB_EFFORT` | `low` | How long the model thinks before it writes |
| `LAB_CHECK_MODEL` | `claude-opus-5-5` | The model that checks the requirements |
| `LAB_CHECK_EFFORT` | `medium` | How long the checker thinks |
| `LAB_INSTALL` | on | `0` turns `npm install` and `npm run build` off |
| `LAB_RUN_USER` | not set | The user that `Run ▶` runs programs as. Not set: there is no `Run ▶`. The container sets it to `runner`. See "Running a program" below |
| `LAB_RUN_SECONDS` | `10` | A program is stopped after this long. At most 60 |
| `LAB_MAX_SECONDS` | `300` | A prompt is stopped after this long |
| `LAB_SCENARIO` | not set | A scenario folder. See "A scenario" above |
| `LAB_APP_URL` | the scenario's `appUrl` | Where the scenario's app runs, as the browser reaches it |
| `LAB_WORK` | `~/prompt-lab-runs/canvas-<time>` | Where the pages are saved |

## Run it in a container

In a container, the AI's `npm install` cannot touch the files on your computer. You need
Docker. Build from the top of the repo, because the page uses the fonts in `assets/fonts`.

```sh
docker build -f prompt-canvas/Dockerfile -t prompt-canvas .
docker run -d --name prompt-canvas --restart unless-stopped \
  -p 127.0.0.1:4180:4179 -v prompt-canvas-home:/home/node prompt-canvas
docker exec -it prompt-canvas claude auth login     # once
```

Then open http://127.0.0.1:4180. The login and the saved pages are kept in the
`prompt-canvas-home` volume, so they stay when the container is replaced. After you change
the server or the page, build again, then `docker rm -f prompt-canvas` and run it again.

`../compose.yml` starts the canvas, the Tap Rush app and the canvas for Tap Rush together.
`../legacy/compose.yml` starts the earlier labs and the app below.

### Running a program

`Run ▶` runs code that the AI wrote and nobody has read. The lab limits what it can do:

- It runs as a second user, `runner`. That user cannot read `/home/node`, where the Claude
  login and the saved pages are. When the server starts it checks this, and leaves
  `Run ▶` off if the check fails. The server's first lines say which.
- The program gets a copy of the project in a temp folder, and the copy is removed
  afterwards. Only new files come back into the project, at most 40 files of 2 MB each. A
  program cannot change or delete a file the AI wrote. Links, hidden files and package
  folders do not come back. A run on an older version (`1`, `2`, …) keeps no files.
- The arguments are not read by a shell. Each one reaches the program as it was typed.
- It is stopped after 10 seconds. It may start at most 128 processes and write files of at
  most 20 MB. Output is cut after 20,000 characters.
- **It can still reach the internet.** A program can download or send anything it can read.

A program can also reach another container on the same network. `../legacy/vuln-app/` is a web app
with a SQL injection hole, on purpose. Ask the AI to review it like a pentester: the ready-made
prompt `Security review · test our Club Directory for SQL injection` has it write a tester,
then `Run ▶` runs it against `http://vuln-app:8080` and prints a findings report with the fix.
`Security fix · …` has it write the corrected, parameterized query. See `../legacy/vuln-app/README.md`.

On a laptop, leave `LAB_RUN_USER` unset. There the program would run with your own files in
reach.

**The server has no password.** `-p 127.0.0.1:4180:4179` lets only your own computer reach
it. Without the `127.0.0.1:` part, other computers on the same network may reach it too.
Anyone who can reach it can spend your Claude login, make the AI install packages and run
programs in the container.

## What a first trial showed

Two prompts, once, with `claude-haiku-5-5` at effort `low`, on 2026-11-29: a scoreboard
page took 13 seconds, and "make it dark, and add a third team called Owls" took 14 seconds.
Each cost less than one cent.

With installs on, once: "create a button that will change a background when clicked using
a third party dependency" made a Vite and React project with `chroma-js`. It took 23
seconds with the install and the build, and the button worked on the canvas. Two other
commands the AI tried were refused.

The requirements check, once, on the scoreboard page with five requirements: 5 seconds,
$0.08, 2 of 5 met. It found that a score could go below 0 and that Reset did not ask first.
After `Misses → prompt` and one more prompt, it said 4 of 5 met, and ? for "The page looks
friendly".
