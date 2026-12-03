> This folder was `assets/title-card/`. The title card itself (`title.html`, `title.png`, the
> photo and the two QR codes) is still there, for the next deck. `title.png` here is a copy.

# The workshop deck (fully offline)

Two offline decks are here. Both need no internet, no server and no Claude.

- **`workshop.html`** — the richer single-file deck (made with the frontend-slides skill):
  distinctive type (Clash Display + General Sans), a dark-tech theme, reveal animations,
  nav dots and a progress bar. Everything — fonts and screenshots — is embedded in the one
  file. Open it by double-click. `↑`/`↓` (or `←`/`→`) and the dots move between slides,
  `F` is full screen. PDF: `workshop.pdf`.
- **`index.html`** — the earlier click-through deck (separate PNG slides). The vibe-coding
  slide builds in click steps here. PDF: `workshop-deck.pdf`.

The revised workshop has 11 slides. It opens with the class wheel, compares two debug reports, and closes with the Snack Shack mystery and a question about students’ spring projects. The earlier deck has ten slides.


A self-contained slide deck for the "AI Development and Vibe Coding" workshop. It needs no
internet, no server and no Claude: open it by double-click and present. Use it as the backup
if the live canvas and labs cannot run on the day.

## Present it

- **Click-through:** open `index.html` in Chrome (double-click, or `open index.html`).
  `→` / click = next, `←` = back, `F` = full screen. One slide builds in steps (the vibe
  coding definitions): each `→` reveals the next part.
- **PDF:** `workshop-deck.pdf` is the same 10 slides, one per page. Open or print it anywhere,
  even with no browser set up. The definitions slide shows its finished state.

## The earlier click-through slides

1. Title card (name, QR codes).
2. Vibe coding vs AI-assisted development (builds in steps: question, then each box).
3. What we cover today.
4. Build — one sentence becomes an app (the wheel).
5. The harness — the team rules change the result.
6. Safe or not — the same attack text, typed in (the wheel is safe).
7. Debug — describe the bug, get the fix (the invoice).
8. Explain — explain code nobody here wrote (Snack Shack).
9. Security — Claude as a security reviewer (Club Directory).
10. Three habits to take with you.

Slides 4–9 use real screenshots of the apps, captured from the running containers.

## Change or rebuild it

- `title.html`, `definitions.html`, `topics.html` are the live slides; edit the HTML and
  re-render them (see how each was made below).
- The demo slides (4–10) are built by `build-demos.mjs` from the screenshots in `shots/`.
  Edit the text or bullets in that file, then from this folder run `node build-demos.mjs`.
- The screenshots in `shots/` were captured from the running apps. To refresh them, start the
  apps (`docker compose up -d`) and re-run the capture (the `shots/` images at 4181/4182/4183).
- After changing any slide PNG, rebuild the PDF: the deck is just `index.html` plus the PNGs
  and the fonts in `fonts/`.

Everything here is local: the fonts are `fonts/*.woff2`, and the deck makes no network request.
