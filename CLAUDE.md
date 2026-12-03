# Rules for coding agents in this repo

This repo is the material for a high school workshop. The session runs from `arcade/` (the
app, Tap Rush) and `prompt-canvas/` (the tool). Everything else is in `legacy/`: the earlier
decks (`legacy/slides.html`, `legacy/workshop-deck/`), the five prompt labs and the saved
output of AI runs. `README.md` explains the layout. The repo is public.

## Never change what a model produced

The value of this repo is the honest difference between the runs. These are records, not
code to improve:

- The `.md` files in `arcade/trials/pull-request/`, except its `README.md`.
- Everything inside an `attempt-N/` folder, in `legacy/runs/run1-one-line-prompt/`, `legacy/runs/run2-better-prompt/`,
  `legacy/runs/run3-better-harness/`, `legacy/runs/run2-haiku/`, `legacy/extra-small-model/` and `legacy/archive/`.
- In `legacy/prod-feature-example/`: the three `runN-.../` folders, `seed/`, `rules/`, `skill/` and
  `task.md`. Its `README.md` explains that experiment.
- `answer.md` and `fixed/index.html` in `legacy/mystery-button/`.
- The prompt files (`prompt-N.md`, `followups.md`, `rules-file.md`, `bug-report.md`).
  `prompt-2.md` and `prompt-3.md` must stay byte-identical.

If one of these looks wrong, say so and leave it. Do not fix a bug in a run's page.

## What you may change

`README.md`, this file, `compose.yml`, everything in `.github/`, `assets/title-card/`, and
everything in `prompt-canvas/` and `arcade/`.

In `legacy/`: `slides.html`, `demo.html`, `README.md`, `RESULTS.md`, `compose.yml`,
`workshop-deck/`, `vuln-app/`, `mystery-button/README.md`, the scripts in `_orchestrator/`,
everything in `prompt-lab/`, `prompt-lab-invoice/`, `prompt-lab-debug/`,
`prompt-lab-troubleshoot/` and `prompt-lab-explain/`, and in `prod-feature-example/` the
`slides.html`, the `README.md` and the `scorer/`.

- Numbers in `legacy/slides.html`, `legacy/demo.html` and `legacy/README.md` come from
  `legacy/RESULTS.md`. Numbers about Tap Rush come from the trial table in `arcade/README.md`.
  Do not state a result that is in neither.
- The audience is high school students. Use short sentences and plain words.
- All five labs share one engine: `legacy/prompt-lab/server.mjs` and
  `legacy/prompt-lab/public/index.html`. After a change there, start each lab once and check it.
- `prompt-canvas/` has its own small server and page. It does not use the labs' engine.
- In `legacy/prompt-lab-debug/` and `legacy/prompt-lab-troubleshoot/`, `seed/` is the broken project and
  `fixed/` is the correct one. Both were written by hand. If you change one, run
  `node checks.mjs seed` and `node checks.mjs fixed` and keep the README's scores true.
- In `arcade/`, `seed/` is the broken app and `fixed/` is the correct one. Both were written
  by hand. `app/` is the copy that is deployed, and a pull request changes it. If you change
  `seed/` or `fixed/`, run `node --test` in both and `node arcade/tools/secret-check.mjs` on
  both, and keep `arcade/README.md` true: 3 tests and 2 secrets in `seed/`, 6 tests and no
  secret in `fixed/`. `arcade/scripts/reset.sh` makes `app/` a copy of `seed/` again.
- `prompt-canvas/` can run a scenario (`LAB_SCENARIO`). `arcade/lab/` is one. After a change
  to the canvas, start it once with the scenario and once without.
- In `legacy/prompt-lab-explain/`, `seed/` is the app to explain. Its checks, its answer key
  (`guide.json`) and its README name line numbers in `seed/shop.js`. If you change that file,
  update them, then run `node checks.mjs samples/weak` and `node checks.mjs samples/full`:
  they must score 0 and 0, and 8 and 5.

## A deck (`legacy/slides.html`, and any new one)

- It must work offline when opened by double-click. No web fonts, no CDN, no build step,
  no libraries. Fonts are in `assets/fonts/`.
- A new deck goes at the top of the repo. `assets/title-card/title.html` is its first slide.
- Every slide is a `<section class="slide">` on a fixed 1920 x 1080 stage. Content must fit
  inside the 128px padding. A slide that overflows gets split, not shrunk.
- A click step is `class="fragment"`. Speaker notes are the `<aside>` at the end of a slide.
- A live page is `<div class="live" style="width:..;height:.." data-w=".." data-src="..">`.
  `data-src` is a path to a real page in this repo. Never copy a run's page into the slide.
- After a change, open it in Chrome and check every slide you touched.

## Privacy

- No secret, password, token or private hostname in any file. The key for the triage agent is
  a GitHub secret (`ANTHROPIC_API_KEY`). It is never in a file.
  One exception, made on purpose: the made-up key `coach-reset-2026` in `arcade/seed/`,
  `arcade/app/` and the prompts that name it. It is the planted finding of the session. It
  opens nothing real. Do not give it the format of a real provider's key.
- `.env` is ignored by git. It holds the coach key that `arcade/scripts/deploy.sh` makes.
- `.bridge-token` is ignored by git. It holds the token for `arcade/scripts/bridge.mjs`. Keep
  both ignored, and never print either value.
- No name of an employer or a client, and nothing copied from private work. The two "at my
  job" slides hold numbers only, and stay that way.
- `legacy/_orchestrator/isolation-check/clean-config/` is ignored by git. Keep it ignored.

## Git

- The remote is `arigsela/innovate-2026`. Push only when asked.
- Check `gh auth status` first. If the active account is not `arigsela`, stop and ask. Do not
  switch accounts yourself.

## Running the runs again

This file sits at the top of the repo, so an agent started in any subfolder reads it. A run
must not see it, and must not see the git repo either. `legacy/_orchestrator/clean-settings.json`
excludes this file for the `CLEAN_CLAUDE` command in `legacy/docs/instructions.md`. Make a new run
in an empty folder outside the repo, as run 1 was, and copy the result in.
