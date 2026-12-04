# AI development and vibe coding

Material for a 35-minute high school workshop. One small app, Tap Rush, goes through the
work a developer does with AI: understand it, find a bug, fix it and prove the fix, open a
pull request, deploy, and watch the running app.

The point: the AI is the same in every step. What changes the result is the harness around
it. Rules tell it how the team works. Tests and checks prove what it did.

## Start here

`arcade/README.md` has the session, step by step, and what a first trial showed.

```sh
docker volume create prompt-canvas-home               # once
docker compose up -d --build
docker exec -it arcade-mission claude auth login      # once
```

| Address | What it is |
| --- | --- |
| http://127.0.0.1:4184 | Tap Rush, the app. It has a bug on its board |
| http://127.0.0.1:4185 | The canvas for Tap Rush, with the five steps across the top |
| http://127.0.0.1:4180 | The canvas, empty: type a prompt and watch a page build |

You need Docker, internet and a Claude login. The servers have no password, and they listen
on this computer only.

## What is in each folder

| Path | What it holds |
| --- | --- |
| `arcade/` | Tap Rush: the broken app (`seed/`), a correct one (`fixed/`), the deployed copy (`app/`), the scenario for the canvas (`lab/`), and the scripts that open the pull request and deploy (`scripts/`) |
| `prompt-canvas/` | The canvas: type a prompt, watch the AI work, switch the harness on and off, check requirements, run a program |
| `.github/` | The pipeline for a pull request: the tests, a check for secrets, then a triage agent that merges the small and safe and leaves the rest for a person (`merge-policy.json` has its rules) |
| `compose.yml` | Starts the three addresses above |
| `assets/fonts/` | The fonts the canvas uses, so nothing is downloaded |
| `slides.html` | The three opening slides: the title, vibe coding or AI-assisted development, and what we cover. Open it by double-click. Right or Space for the next step, `N` for notes, `F` for full screen |
| `assets/title-card/` | The title card for the deck: `title.html`, `title.png`, the photo and the two QR codes |
| `legacy/` | The earlier workshop: the first decks, the five prompt labs, the saved AI runs and their results. `legacy/README.md` explains it |

## Good to know

- Each trial in `arcade/README.md` was run once. That shows what happened here, not what
  would happen every time.
- The key `coach-reset-2026` in `arcade/seed/` is made up. It is the planted finding of the
  session and opens nothing real.
- The fonts in `assets/fonts/` (Inter, Space Grotesk and JetBrains Mono) are under the SIL
  Open Font License.
