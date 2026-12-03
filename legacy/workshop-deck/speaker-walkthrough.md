# Speaker Walkthrough — AI Development & Vibe Coding

> Source document for a tech-infographic. Each `##` section is one panel.
> It walks the presenter through a 35-minute workshop where **the students write the prompts**.

---

## At a glance

- **Workshop:** AI Development & Vibe Coding (introductory)
- **Audience:** FCS Innovation Academy — high school students
- **Length:** 35 minutes
- **Presenter:** Ari Sela, Senior Platform Engineer
- **Goal:** Students leave able to say what they want, give the AI rules, and check its work — on their own spring projects.
- **Through-line (repeat it):** *The AI is not the hard part. Saying what you want is.*
- **The move:** Don't show finished apps. Pull the idea and the words out of the room, then refine vague → specific together and watch the result change.

---

## Goals for the Day (and where each is hit)

| Goal | Where it happens in this workshop |
| --- | --- |
| **Spark curiosity** by sharing passion for IT and real-world industry experiences | Open — a platform engineer whose code is mostly AI-typed; the "same prompt, different result" and the security demos surprise them |
| **Build skills** through engaging discussions and hands-on activities | Canvas — the room writes and refines the prompt; the requirements check; Debug — writing a real bug report |
| **Make connections** between classroom learning, tech careers, and industry practices | The harness = real team rules; code review and security review = real industry practice; the bug-report habit = how teams actually work |
| **Inspire continued innovation** — students build solutions for our school this spring | Close — the three habits aimed straight at their own spring projects; the prompt-idea bank is school tools they could build |

---

## Before you start (checklist)

- [ ] `claude auth login` is current (run it the night before).
- [ ] `docker compose up -d` — canvas, labs, and the Club Directory are running.
- [ ] Tabs open, in order: **Canvas** `127.0.0.1:4180` · **Debug lab** `127.0.0.1:4182` · **Explain lab** `127.0.0.1:4181` · **Club Directory** `127.0.0.1:4183` · the **offline deck** (`workshop.html`).
- [ ] Canvas: `New canvas`, `Harness: off`. Labs: press `Reset`.
- [ ] Do ONE full dry run before the room arrives — a live prompt can fail.
- [ ] Offline deck open in a back tab as the backup.

---

## Timeline (the spine)

| Time | Segment | Who drives |
| --- | --- | --- |
| 0:00 – 5:00 | Open + "what is vibe coding?" | Room answers |
| 5:00 – 19:00 | **Canvas — you write the prompt** | Room picks the build and the words |
| 19:00 – 25:00 | **Debug lab** | Room writes the bug report |
| 25:00 – 30:00 | **Explain lab** | Room decides what to ask |
| 30:00 – 34:00 | **Security — Club Directory** | Room spots the risky input |
| 34:00 – 35:00 | **Close** | Three habits for their own project |

*35 min is tight. If you run long, Security is the first beat to shorten to a one-minute mention.*

---

## Segment 1 — Open (0:00 – 5:00)

- **On screen:** Title → Vibe-coding definitions → Topics.
- **Say:** "I'm a platform engineer — I build the systems other engineers run their code on, and most of my code is now typed by an AI. This is a real job, and these are the real habits my team uses. Today you'll see how, and you'll drive it."
- **Participation:** Ask the room — *"Who's asked an AI to make something and gotten the wrong thing? Hands up."* Then *"Does anyone know what vibe coding is? What's different about AI-assisted development?"* Take answers, then reveal the two definitions.
- **Land it:** The difference is **whether a person checks the code.**

---

## Segment 2 — Canvas: You write the prompt (5:00 – 19:00) — THE CORE

Setup: `New canvas`, `Harness: off`. Run these five steps with the room.

1. **Get an idea.** *"Something for our school we could build in two minutes — shout it out."* If quiet, offer the prompt-idea bank below.
2. **Type their vague one-liner, exactly as said.** Send. **Narrate what the AI guessed** — the fields, the colors, the layout — *because they didn't say.*
3. **"What's missing? What did it get wrong?"** Take 2–3 additions from the room. Add them to the prompt, send again (same conversation). Watch it change. → **the vague-vs-specific lesson.**
4. **"How do we know it's good?"** Open `Requirements`, type what it must do (their words), `Check ▶`. Walk the ✓ / ✗. Press `Misses → prompt`, send, re-check.
5. **Harness on.** Send a similar prompt with `Harness: on`. Click `What is in it?` — the team's rules. Same kind of ask, safer and more consistent result.

- **Fallback:** `Ready-made prompts…` dropdown — pick one if the room stalls or a live prompt flops.
- **Land it:** A vague ask gets a guess. Detail and rules get what you meant.

---

## Prompt-idea bank (keep ready)

School tools the AI can build in one or two minutes:

1. Hall-pass log
2. Club sign-up sheet
3. Lunch / headcount counter
4. Study timer (Pomodoro)
5. Shout-out / kudos wall
6. Random group maker
7. Event countdown
8. Spirit-week schedule
9. Homework tracker
10. Locker-combo reminder

**Vague → specific (show the gap live):**

- *"make a club sign-up page"* → *"make a club sign-up page with a name field, a dropdown of five clubs, a note that it saves nothing, and a thank-you message. Dark theme."*
- *"a study timer"* → *"a 25-minute study timer with start, pause and reset, a big countdown, and a chime at zero."*
- *"a shout-out wall"* → *"a shout-out wall where I type a name and a message and it adds a card to the page. Show the text as plain text."*

---

## Segment 3 — Debug lab (19:00 – 25:00)

- **On screen:** Debug lab `127.0.0.1:4182`, the buggy invoice.
- **Participation:** *"This page has bugs. How would you report one so someone can fix it?"* Build a bug report with the room.
- **Do:** Run preset `1 · It's broken` → the AI guesses. Then `4 · A full bug report` → it fixes the real bug. Compare the two cards.
- **Land it:** A good bug report is a skill, not a trick — it helps a human teammate too.

---

## Segment 4 — Explain lab (25:00 – 30:00)

- **On screen:** Explain lab `127.0.0.1:4181`, the Snack Shack app.
- **Participation:** *"You'll read way more code than you write. What would you ask to understand this?"*
- **Do:** Run `1 · What does it do?` (skill off). Then the same question with `Explainer skill: on` — point to file and line as **proof**. Note it even flags a password left in the page.
- **Land it:** Always ask for proof.

---

## Segment 5 — Security: Club Directory (30:00 – 34:00)

- **On screen:** Club Directory `127.0.0.1:4183`.
- **Participation:** Search a name normally. Then *"What if I type something that isn't a name?"* — take a guess from the room.
- **Do:** In the address bar, `…/api/search?q=' OR '1'='1' -- ` → every record spills out. Then on the Canvas, run the `Security review · …` prompt, press `Run ▶` against `http://vuln-app:8080` → it reports **VULNERABLE · HIGH** and the fix.
- **Land it:** Claude as a reviewer — find it, prove it, fix it. The fix: keep typed text as data (a `?` parameter).
- **If short on time:** skip the Run ▶ and just show the address-bar injection + say "Claude can review and fix this."

---

## Segment 6 — Close (34:00 – 35:00)

Three habits — say them, then connect to their spring work:

1. **Say what you want** — exactly, not as a wish.
2. **Give it rules** — a harness your team writes once.
3. **Check the work** — the requirements check and the security review.

- **Land it:** *"Use these on your own project: write what it must do, give it your rules, then check it."*

---

## Have ready — quotes & numbers

- Karpathy, Feb 2025: *"…you fully give in to the vibes… and forget that the code even exists."* (named "vibe coding")
- Willison, Oct 2025: *"…LLMs actively reward existing top tier software engineering practices."*
- "Vibe coding" — Collins Dictionary Word of the Year 2025.
- In a trial: the profile-card attack took the page over **3 of 3** times with the harness off, **0 of 3** with it on.
- The security review rated the Club Directory **VULNERABLE · HIGH** and gave the one-line fix.

---

## If it breaks (safety net)

- **No internet / AI won't respond:** switch to the **offline deck** (`workshop.html` / `workshop.pdf`) and narrate from the screenshots.
- **A live prompt flops:** use the `Ready-made prompts…` dropdown, or just talk through the slide.
- **Run ▶ fails:** show the address-bar injection instead.
- **Labs look messy:** press `Reset`. Canvas: `New canvas`.
- **Running long:** shorten Security to one minute.

---

## The one thing to remember

**The AI is not the hard part. Saying what you want is.** Everything else — rules, checks — follows from that.
