# Example: the colour button, with the ready-made requirement lists

One small app that uses a third-party package, so the lists about dependencies and
security have something to check. The requirements come from `Start from…` in the
`Requirements` box.

## Part 1 · A weak prompt, three lists

```text
make a page with a text box and a button. the button sets the background to the colour in the text box. use a third party dependency.
```

Check the page three times, with `1 · A wish`, then `2 · Some detail`, then
`3 · Acceptance criteria`. The page does not change. Ask the class which answer they could
act on.

Then press `Misses → prompt` and `Send ▶`, and check with list 3 again.

## Part 2 · A full prompt

Press `New canvas`, send this, and check with `3 · Acceptance criteria`:

```text
Build a page with a text box and a button. The button sets the page background to the colour typed in the text box.

How to build it
- Use the npm package tinycolor2 to read the colour. Build with Vite.
- Keep the script in its own .js file and the styles in their own .css file.

Rules
- The text box and the button each have a visible label.
- An empty box or a wrong colour shows a message on the page, and the background stays as it was. Never use alert(), confirm() or prompt().
- Put text on the page with textContent, never innerHTML. No eval() and no new Function().
- In package.json every version is exact, with no ^ and no ~.
- Load nothing from another website. No CDN.
- index.html has a Content-Security-Policy meta tag that does not allow 'unsafe-inline' scripts or 'unsafe-eval'.
- index.html has a title, and lang on the html tag.
- Leave no console.log() in the code. Put no password, token or key in the code.

Examples
- "tomato" gives a tomato red background.
- "#ff8800" gives an orange background.
- "banana!!" shows a message, and the background does not change.
```

Then try it by hand: type `tomato`, then `banana!!`.

## What a first trial showed

The trial ran before the `Harness` switch existed. The AI had the two npm commands and the
note about them, and no rules file. Neither setting of the switch is
exactly that: `off` has no npm commands and no note, and `on` adds the team rules. Not
tried again since.

One run of each on `claude-haiku-5-5`, effort low, checked by `claude-opus-5-5`, on
2026-11-29. A different try can score differently. The lists were reworded on 2026-11-30 so
that they also fit a program with no page; these runs used the earlier wording.

| Prompt | List | Met | What the checker said |
| --- | --- | --- | --- |
| weak | 1 · A wish | 0 of 3 | `?` on all three: "Requirement never says what safe means" |
| weak | 2 · Some detail | 2 of 5 | `?` on three: "Best practices is too vague to check exactly" |
| weak | 3 · Acceptance criteria | 9 of 12 | Three named misses: no label on the text box, `^` versions in `package.json`, no Content-Security-Policy |
| weak, after one `Misses → prompt` | 3 · Acceptance criteria | 12 of 12 | |
| full | 3 · Acceptance criteria | 12 of 12 | |

- Both prompts took 14 to 22 seconds, with `npm install` and the build, and cost less
  than one cent. Each check cost about $0.12.
- The vague lists did not fail the page. They could not judge it.
- The checker reads the code. Nobody clicked these pages in the trial.
