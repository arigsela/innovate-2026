# Loaner API: the same task with and without project documents

A workshop for a technical high school audience. Open `slides.html` in Chrome by
double-click: it needs no internet. An AI agent gets one task in an existing project, three
times. The project's code is the same each time. What changes is
what the project tells the agent.

The task, word for word (`task.md`):

> Add a PDF export of the overdue loans list, so the front office can print it.

## The three runs

All three used `claude-haiku-5-5` in Claude Code, one message, no follow-ups, one try each.

| Run | What the project holds | Task checks, of 4 | Project checks, of 10 | Tests it wrote | Seconds |
| --- | --- | --- | --- | --- | --- |
| 1 · No documents (`run1-no-docs/`) | The code, a short `README.md` | 4 | 4 | 0 | 138 |
| 2 · Documents (`run2-docs/`) | Run 1 plus `CLAUDE.md`, a full `README.md` and `docs/` | 4 | 10 | 5 | 164 |
| 3 · Documents and a skill (`run3-docs-and-skill/`) | Run 2 plus the `build-feature` skill | 4 | 10 | 14 | 167 |

Run 3 also wrote a spec (`project/docs/specs/overdue-pdf.md`) before it wrote code. Only
the skill asks for one.

## What run 1 got wrong, and why

Run 1's PDF works. It failed six checks that only the project's documents describe:

| Check | Run 1 | The document that says so |
| --- | --- | --- |
| Package version | `pdfkit` 0.21.0, the newest. The approved version is 0.20.2 | `docs/approved-packages.md` |
| Privacy | The PDF prints each borrower's email address | `docs/requirements.md`, `CLAUDE.md` |
| Page | US Letter, no school name | `docs/requirements.md` |
| File name and caching | `overdue-loans-DATE.pdf`, no `Cache-Control` | `docs/requirements.md` |
| Tests | None. It checked its work with scripts it then deleted | `CLAUDE.md` |
| Documents | `README.md` untouched, version not raised | `CLAUDE.md` |

Run 1 got four project checks right with no documents: an exact version with a matching
lock file, the log line, the most overdue loan first, and a line for an empty list. The
first three copy what the code already does.

## What is in this folder

| Path | What it holds |
| --- | --- |
| `seed/` | The project before the task. Every run starts from a copy |
| `rules/` | The documents added for runs 2 and 3 |
| `skill/` | The skill added for run 3 |
| `task.md` | The task |
| `runN-.../project/` | The project after the run |
| `runN-.../changes.diff` | What the agent changed, without the lock file |
| `runN-.../transcript.md` | What the agent said and which tools it used |
| `runN-.../score.md` | The 15 checks for that run, with what the scorer saw |
| `runN-.../overdue-sample.pdf` | The PDF that run's code makes from the same six made-up loans, and a picture of it |
| `make-samples.mjs` | Makes those sample PDFs again |
| `slides.html` | The slide deck. Its scorecard and file viewer hold copies of the scores and files in this folder |
| `scorer/` | `score.mjs`, and the 8 tests the project had, kept out of the runs |

Score a run again:

```sh
cd scorer && npm ci
cd ../run1-no-docs/project && npm ci
node ../../scorer/score.mjs .
```

## How the runs were made

- Each run started from a copy of `seed/` in a folder outside this repo, as its own git
  repo, with `npm ci` already done.
- The command is `CLEAN_CLAUDE` from `docs/instructions.md` with the model changed to
  `claude-haiku-5-5`. It removes the presenter's own rules, skills, hooks and MCP servers.
- The agent could edit files and run `npm install`, `npm ci`, `npm test`, `npm run`,
  `npm audit`, `npm view` and `node`. Package install scripts were switched off.
- The seed has no tests on purpose. That is the project run 1 describes: code, and
  nothing that says how the team works.

## What is uncertain

- One try per run. This shows what happened once.
- The approved version (0.20.2, one release behind) and the school's rules were written
  for this experiment. Run 1 could not have known them. That is the point being tested,
  not a mistake by the model.
- Run 3 did not call the skill through the Skill tool. It read `SKILL.md` as a file and
  followed its steps.
- A first attempt put the run folders in a temp directory. There, Claude Code did not
  load `CLAUDE.md`, so the runs were moved to a folder under the home directory. A probe
  confirmed the file was loaded there.
- Two earlier pilots on the same model are not in the table. With a tidy project that had
  tests, the agent wrote tests without being asked. It copies what it can see.
