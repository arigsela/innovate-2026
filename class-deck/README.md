# Classroom deck: AI Development and Vibe Coding (introductory)

Open `index.html` in Chrome by double-click. It needs no internet and no server.

The session's goals: explore AI as a coding assistant for explaining code, refining
prompts and debugging, with hands-on exercises that help students see what AI-generated
code is good for, where it falls short, and how to judge it.

## How the session runs

The room votes by raising hands. The presenter clicks what the room chose, and the deck
shows what a real AI really did. Nothing is generated live: every page and every answer
was recorded beforehand, so it can be checked.

The room is split into four houses. A good answer or a good reason earns a house 10
points on the scoreboard at the top.

| Round | Goal it serves | What the room does |
| --- | --- | --- |
| 1 · Prompt it | Refining prompts | Predicts what eight words produce, then builds a better request piece by piece and sees the real page each version made |
| 2 · Trust it? | Limits of AI code | Votes on shipping a page that passes every check, then finds what the AI made up |
| 3 · Explain it | Explaining code | Judges six claims two AIs made about one page, and checks each one live |
| 4 · Fix it | Debugging | Writes a bug report together, then finds the broken line before seeing the AI's answer |
| Final | Judging output | Votes on shipping a real result from `../prod-feature-example/` |

## Keys

| Key | What it does |
| --- | --- |
| Right or Space, Left | Next step, back |
| `1` to `4` | 10 points to a house. With Shift: take 10 away. Clicking a house does the same |
| `A` to `D` | Mark the option the room chose |
| `N`, `F` | Speaker notes, full screen |

House scores stay in the browser. The `scores` button at the bottom right sets them to 0;
click it twice.

## What was recorded for this deck

All of it on 2026-11-27, one try each.

**Round 1, `ladder/`.** Five more versions of the scoreboard request, on the same model
and command as runs 1 and 2 (`claude-fable-5-2`, `CLEAN_CLAUDE -p`). Each folder has the
request (`prompt.md`), the page, the answer (`response.txt`) and the test results.

| Folder | The request | Checks passed, of 8 | Seconds |
| --- | --- | --- | --- |
| `../run1-one-line-prompt/` | Eight words | 0 | 159 |
| `ladder/vague/` | Eight words, plus "make it really good and professional looking" | 0 | 486 |
| `ladder/rules/` | Eight words, plus the rules | 0 | 142 |
| `ladder/does/` | What it does | 7 | 300 |
| `ladder/does-example/` | What it does, plus the example | 7 | 261 |
| `ladder/does-rules/` | What it does, plus the rules | 8 | 139 |
| `../run2-better-prompt/` | The full request | 8 | 171 |

Two of these scores were corrected by hand. For `does/` and `does-example/` the test
script reported 5 and 6. Both pages have a hidden text box for renaming a house, and the
script typed into that box instead of the number box, so check 4 failed without being
tried. A separate probe that typed into the visible box showed check 4 passes on both:
the house shows 25. The script also failed check 2 on `does/`, although its own output
shows the house at 20. Check 5 is a real failure on both pages: typing -5 takes 5 points
away. So both score 7. The files in each folder still hold the script's original output.

**Round 3, `explain-small-model/`.** The question from `../mystery-button/explains/explain/`
put to `llama3.2:1b` with `ollama run`. That model cannot open files, so the page's code
was pasted under the question (`prompt.txt`). Its answer (`answer.md`) has 210 numbered
items, 185 of them starting "Button click event (last time)". Terminal control characters
were removed from the saved answer; nothing else was changed. The six claims in the deck
are quoted from this answer and from the large model's answer, and each was checked
against the page's code.

## What is uncertain

- Every result was made once. A second try can differ.
- The six claims were chosen to show both kinds of answer. They are not a fair sample of
  either model.
- The house names come from the made-up school in `../run3-better-harness/rules-file.md`.
