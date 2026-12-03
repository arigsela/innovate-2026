# Prompt Lab

A small tool for teaching prompting live. Type a request, press Run, and a real Claude
Code session builds the page while the room watches. Change the request, run again, and
compare the versions side by side.

## Start it

```sh
cd _orchestrator && npm ci     # once: the checks need playwright-core
cd ../prompt-lab && npm start
```

Then open http://127.0.0.1:4173 in Chrome. It needs:

- Node 22 or newer, and Google Chrome (the checks drive it).
- Claude Code, logged in: run `claude` once in a terminal to check. The lab needs internet.

The lab itself has no dependencies.

## The screen

| Part | What it shows |
| --- | --- |
| 1 · The request | The box you type in. Under it, what changed since the last version. `Start from…` puts a ready-made request in the box. `School rules file` puts the school's rules in the project folder as `CLAUDE.md` |
| 2 · The AI, live | A diagram of the loop that lights up as it happens, then the agent's answer. Hover a box to see what it did in that run, such as which tools ran |
| 3 · The page it built | The real page. `Checks` lists the 14 checks for the version on screen |
| The strip at the bottom | One card per run. Green squares: the 8 checks from the full request. Orange squares: the school's 6 rules |

- **Run:** the button, or Cmd/Ctrl+Enter. Up to four runs can go at once, so two students'
  requests can race.
- **Show a version:** click its card. **Compare two:** Shift-click a second card.
- **Go back:** click a version card and its request goes back in the box, with the rules
  switch as that run had it. Words you typed and did not send are kept in a `Not sent yet`
  card at the end of the row. `edit this request` does the same and puts the cursor in the box.
- **Watch checks:** with this on, the checks run in a Chrome window you can see, slowed
  down, with the name of each check at the bottom of the page. Only a task whose checks
  support it does this; today that is the invoice task.
- **Claude tests it:** a second Claude session opens the version on screen in its own
  Chrome window, does the checks by clicking and typing, and says what it saw. Its verdicts
  appear beside the script's, and a yellow one means the two disagree. See "Two ways to
  check a page" below.
- **Code:** over the page. It shows the files of the project beside the page, as text with
  line numbers: the files of the version on screen, or of the project as given before any
  run. Click a file name at the top of the code to switch files. A task can name the file
  to open first with `codeFile` in the `labels` of its `scenario.json`; the Explaining lab
  opens `shop.js` and the Debugging lab `invoice.js`.
- **Reset:** at the top. It removes every version from the screen and stops a run that is
  going, so the next group starts from nothing. It asks twice. The files of the old versions
  stay on disk: the next versions are saved in `round-2/`, `round-3/`, … of the same folder.
- **Sizes:** `TEXT − +` at the top changes the size of everything in the lab. `PAGE − +`
  zooms the built page in or out. Both are remembered in the browser.

## The diagram

It shows who talks to whom during a run, and lights up the part that is busy:

1. Your request goes to Claude Code, the program on this laptop. With the rules file on,
   Claude Code reads that too.
2. Claude Code sends everything to the model, which runs far away.
3. The model replies with words, or asks to use a tool: write a file, read a file, run a
   command.
4. Claude Code runs the tool, or refuses if it is not allowed, and tells the model what
   happened. Steps 2 to 4 repeat. Each time round is a turn.
5. When the model is done, the page opens and the checks run.

Under the diagram: lines of code written so far, and at the end the tokens the model wrote
and what the run cost. Each step stays on screen for about half a second, so a fast run
can look slightly behind.

## What a run is

Each run starts `claude` in a new empty folder under `~/prompt-lab-runs/`, with the
presenter's own rules, skills, hooks and MCP servers switched off. This is the
`CLEAN_CLAUDE` command from `../docs/instructions.md`, with the model set to
`claude-haiku-5-5` and effort `low`. The agent may write files in its folder. It may run
one command, `node test_scoreboard.js`, and only when the rules file is on.

When a run ends, the lab runs `../_orchestrator/run_tests.mjs --fast` on the page: the same
14 checks as the recorded runs. They are written for the House Cup scoreboard. For any
other kind of page they mean nothing.

Every request, answer and page is kept in that folder until you delete it.

## Two ways to check a page

**The script.** Every run is checked by the task's own script. Its verdicts are exact: it
types known numbers and compares what the page shows. Results appear one at a time.

For a task with a map prompt, a second Claude session first reads the page's files and
says where its rows, boxes, buttons and amounts are. The script uses that map, so a page
that names things in its own way can still be tested. This session has no tools; it only
answers with a list of CSS selectors. The map is saved beside the run as `vN.map.json`.

**Claude tests it.** This starts Claude Code with one extra tool, Playwright's browser
server (`@playwright/mcp`, version fixed in `server.mjs`), fetched with `npx` the first
time. Claude opens the page at `http://127.0.0.1:<port>/runs/N/…`, works through the list in
`checks.json`, and writes one `RESULT` line per check. It can use any page, however odd,
and the class can watch it work. But its verdicts are an opinion: it can misread a number
or call a near miss a pass. Treat a disagreement with the script as a question to look
into, not as an answer. It has not been timed.

## Other tasks

Two more labs use the same server: `../prompt-lab-debug/` and `../prompt-lab-troubleshoot/`.
Their runs do not start from an empty folder. A `scenario.json` can also hold:

| Key | What it does |
| --- | --- |
| `seed` | A project folder. Every run starts from a copy of it. The lab then shows `Before`, `Changes` and the `Continue from` button |
| `build` | A command, such as `["node", "build.js"]`. The lab runs it after each run and shows what it printed |
| `ignore` | Files the build writes, left out of `Changes` |
| `presets` | The ready-made requests for `Start from…`, as `{ name, file }` |
| `labels` | Words on the screen that the task replaces |
| `skill` | A folder with a `SKILL.md`. When the switch is on, the lab copies it into the run's folder as `.claude/skills/<name>` |
| `skillCommand` | `true`: with the switch on, the lab types `/<name>` before the request, which loads the skill |
| `answerPage` | For a task where the result is an explanation: the page the AI may write, such as `explanation.html`. Without it the lab shows the chat answer as a page |

The server reads its task from a `scenario.json`: the request, the rules file, the checks
and the port. This folder holds the House Cup scoreboard. `../prompt-lab-invoice/` holds an
invoice builder, and starts this same server with `LAB_SCENARIO` pointing at its folder.
A request file needs the headings `What it does:`, `Rules:` and a line starting `Example:`,
because `Start from…` builds its steps from them.

## Settings

| Variable | Default | What it sets |
| --- | --- | --- |
| `LAB_MODEL` | `claude-haiku-5-5` | The model |
| `LAB_EFFORT` | `low` | Effort. `medium` took about twice as long in one test |
| `LAB_COMPARE_MODEL` | `claude-opus-5-5` | The model for `Compare ▶`, in a task that has an `answerPage` |
| `LAB_COMPARE_EFFORT` | `medium` | Its effort |
| `LAB_PORT` | `4173` | The port |
| `LAB_HOST` | `127.0.0.1` | Who can reach the server. The default is this computer only |
| `LAB_SCENARIO` | this folder | The folder of the task to run, such as `../prompt-lab-debug` |
| `LAB_WATCH` | on | `0` hides `Watch checks`, for a computer with no screen |
| `LAB_CHROME` | not set | A browser program for the Debugging lab's checks, such as `/usr/bin/chromium`. Not set: the installed Google Chrome |
| `LAB_MAX_SECONDS` | `300` | A run is stopped after this long |
| `LAB_WORK` | `~/prompt-lab-runs/<start time>` | Where runs are kept. Not a temp folder: Claude Code does not load a `CLAUDE.md` from one |

## Run the Explaining and Debugging labs in containers

One image holds both labs. You need Docker. Build from the top of the repo.

```sh
docker build -f prompt-lab/Dockerfile -t prompt-lab .
docker run -d --name prompt-lab-explain --restart unless-stopped \
  -p 127.0.0.1:4181:4173 -v prompt-canvas-home:/home/node \
  -e LAB_SCENARIO=/app/prompt-lab-explain prompt-lab
docker run -d --name prompt-lab-debug --restart unless-stopped \
  -p 127.0.0.1:4182:4173 -v prompt-canvas-home:/home/node \
  -e LAB_SCENARIO=/app/prompt-lab-debug prompt-lab
```

Then open http://127.0.0.1:4181 (Explaining) and http://127.0.0.1:4182 (Debugging).

- `compose.yml` at the top of the repo starts these two and the Prompt Canvas together:
  `docker compose up -d --build`. If containers with these names already run, remove them
  first with `docker rm -f prompt-canvas prompt-lab-explain prompt-lab-debug`.
- The labs use the same volume as the Prompt Canvas, so one Claude login covers all three:
  `docker exec -it prompt-lab-explain claude auth login`, once.
- The checks use Chromium, with no window. `Watch checks` is hidden.
- A container that starts again has no versions. `Reset` does the same without a restart.
- After you change the server, the page or a lab's files, build again, then remove the
  containers and run them again.

**The server has no password.** `-p 127.0.0.1:4181:4173` lets only your own computer reach
it. Without the `127.0.0.1:` part, other computers on the same network may reach it too,
and anyone who can reach it can spend your Claude login.

Tried once on 2026-11-30: the Debugging lab's full bug report took 23 seconds and scored
6 of 6 and 9 of 9. An Explaining lab question took 9 seconds. `Reset` in the middle of a
run left no version and no process behind.

## How fast it was

Measured on 2026-11-27, one run each:

| Request | Rules file | Seconds | Checks from the request | School rules |
| --- | --- | --- | --- | --- |
| Eight words | off | 18 | 0 of 8 | 1 of 6 |
| What it does + rules | off | 17 | 8 of 8 | 1 of 6 |
| What it does + rules | on | 61 | 8 of 8 | 6 of 6 |

The checks add about 16 seconds after each run. A live run can differ from these every
time: that is what the lab is for.

## Before a session

- Run `claude auth login` if the login is close to its end date. A run fails without it.
- Do one run before the class arrives, to see that everything is connected.
- The server listens on this computer only. Other devices cannot reach it.
- Anything typed into the box is sent to the model, and the agent can write files in its
  run folder. Do not type anything private.
