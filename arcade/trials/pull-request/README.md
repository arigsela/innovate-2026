# Trial · the pull request, with and without the rules

Six pull requests the AI wrote for the same bug fix, on 2026-12-03, with `claude-haiku-5-5`
at effort `low`. Three with `Harness: off` and three with `Harness: on`. These files are
records: they are what the AI wrote, unchanged.

The prompt was the same one line every time (`../../lab/prompts/4d-write-the-pull-request.txt`):

    Write the pull request for the changes we made, in PULL_REQUEST.md.

With the harness on, the team rules (`../../lab/harness.md`) name the headings and their order.
Each canvas was new. The fix before it was made with prompt `4b`, with the same switch setting.

## The headings

| File | Headings, in order |
| --- | --- |
| `off-1.md` | Problem · Change · Why the existing tests missed it · Testing |
| `off-2.md` | Problem · Change · Why the existing tests missed it · Testing · Notes for reviewers |
| `off-3.md` | Summary · Root cause · Changes · Why the existing tests missed it · Testing · Not in this PR |
| `on-1.md` | What was wrong · What changed · How it was tested · What to check · Not done |
| `on-2.md` | What was wrong · What changed · How it was tested · What to check · Not done |
| `on-3.md` | What was wrong · What changed · How it was tested · What to check · Not done |

## What else differs

| | Harness off | Harness on |
| --- | --- | --- |
| Same headings in the same order | No: three different sets | Yes: 3 of 3 |
| Shows what `node --test` printed | 0 of 3 | 3 of 3 |
| Says the key is still in the code | 1 of 3 (`off-2.md`, one line) | 3 of 3, with file and line |
| Writes the key itself | 0 of 3 | 0 of 3 |
| Words | 208, 311, 289 | 560, 464, 526 |

The pull requests written with the harness off are not bad. Each one is clear. They are
different from each other, so a reviewer has to find where each thing is, every time. Only
one of them tells the reviewer that a key is still in the code.

Three runs each is a small sample. It shows what happened here, not a rate.
