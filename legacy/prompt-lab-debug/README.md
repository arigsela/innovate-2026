# Prompt Lab · Debugging

The same lab as `../prompt-lab/`, with a debugging task. The AI does not build a page. It
gets a finished invoice page with six planted bugs, and a bug report that you type. You
refine the bug report in front of the class and watch what gets fixed.

```sh
cd prompt-lab-debug
npm start          # then open http://127.0.0.1:4175
```

It needs what `../prompt-lab/` needs: Node, Google Chrome, internet and a Claude login.
`../prompt-lab/README.md` explains the screen. Every run starts from a fresh copy of the
buggy page, so each version tests one bug report alone. Three things are new here:

| On screen | What it does |
| --- | --- |
| `What to fix` | One small button for each bug. Click one to show how to see that bug on the page and what should happen. The boxes and buttons that bug is about get an orange outline on the page. Click it again to hide it. After a run each button shows ✓ or ✗ |
| `Before` | Shows the buggy page beside the version, so you can click through both |
| `Changes` | The lines the AI changed: red lines were taken away, green lines were added |

## The six bugs

`seed/` is the buggy project. `fixed/` is the same project before the bugs were planted.
Both were written by hand for this lab. They are not the output of a run.

| Bug | What is wrong | Can the AI see it in the code? |
| --- | --- | --- |
| 1 | Remove does nothing. The console shows an error | Yes: a misspelt name |
| 2 | The tax is rounded down, so it is sometimes one cent low | Yes, if it reads closely |
| 3 | New invoice keeps the last customer's discount | It can guess |
| 4 | Tax is charged before the discount, not after | It can guess |
| 5 | The page allows a 25% discount. The shop's limit is 20% | No. Only the shop knows its limit |
| 6 | Manager approval shows over $1,000.00. The shop's rule is $500.00 | No. Only the shop knows |

## The bug reports

`Start from…` puts one of four reports in the box (`reports/`).

1. `It's broken`: nine words.
2. `What I saw`: one line for each symptom, with no numbers.
3. `With the error message`: the same, plus the error from the browser console.
4. `A full bug report`: for each bug, the steps, what you expected and what happened.

`Team rules file` puts `rules-file.md` in the project as `CLAUDE.md`. It holds the shop's
money rules and how the team fixes bugs.

## The checks

`checks.mjs` drives the installed Google Chrome. Checks 1 to 6 ask if each bug is gone.
Checks 7 to 15 ask if the rest of the page still works, because a fix can break something
else. `seed/` scores 0 of 6 and 9 of 9. `fixed/` scores 6 of 6 and 9 of 9.

```sh
node checks.mjs seed
node checks.mjs fixed
```

## What a first trial showed

One run of each on `claude-haiku-5-5`, effort low, on 2026-11-28.

| Bug report | Team rules file | Seconds | Bugs fixed, of 6 | Still works, of 9 | Lines changed |
| --- | --- | --- | --- | --- | --- |
| 1 · It's broken | off | 23 | 3 | 9 | +5 −4 |
| 2 · What I saw | off | 30 | 4 | 9 | +10 −5 |
| 3 · With the error message | off | 38 | 4 | 9 | +6 −5 |
| 4 · A full bug report | off | 25 | 6 | 9 | +6 −5 |
| 1 · It's broken | on | 39 | 6 | 9 | +7 −6 |

What it shows, on one try each:

- The AI found bugs it could see or guess from nine words. No report was needed for those.
- Bugs 5 and 6 were fixed only when someone told it the shop's rule, in the report or in
  the rules file. Saying "the discount limit is wrong" without the number was not enough.
- The error message added nothing here. The AI had already found that bug by reading.
- No run broke anything else, and every run changed only a few lines.
- The AI could not open the page, and its tries to run code were refused in every run. Its
  fixes were checked by reading only. The checks are what showed that they work.

An earlier trial had only bugs 1 to 4. The AI fixed all four from `It's broken`, so bugs 5
and 6 were added. A different try can score differently.
