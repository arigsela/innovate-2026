# Cheat sheet · 35 minutes with Tap Rush

For rehearsal. Left column is the clock. The AI times are from one run each, so allow a few
seconds more. Keep talking while the AI works: its steps show under your prompt.

## Before the room fills (10 minutes)

```sh
cd ~/git/ai-innovate-2026
gh auth status                       # the active account must be arigsela
arcade/scripts/reset.sh              # puts the bug back on main and deploys it. Run it after every rehearsal
arcade/scripts/start.sh              # the containers and the bridge. It opens the canvas. Leave it running
```

- [ ] http://127.0.0.1:4184 shows Leo 97 first and Max 9 second. If the board is right, the fix
      is still deployed: run `arcade/scripts/reset.sh`.
- [ ] http://127.0.0.1:4185 open, full screen. Click `New canvas` twice. `Harness: off`. Step `1`.
- [ ] The `Pull request` tab on the canvas shows four rows and no red line. A red line means the
      bridge is not running, or the page has no token: open the address `start.sh` printed.
- [ ] A terminal at the top of the repo, as the fallback.
- [ ] https://github.com/arigsela/innovate-2026/pulls open in a second tab.
- [ ] `slides.html` open in a third tab, on slide 1, full screen (`F`).
- [ ] One pull request from last night, open and green. It is the backup.

## The one idea

The AI is the same in every step. The harness around it changes the result.
A harness has two parts. **Guides** tell the AI how we work. **Sensors** check what it did.

## What the harness does in each step

The `Harness` switch adds the team rules file and lets the AI run `node --test`.

| Step | Harness off | Harness on |
| --- | --- | --- |
| 2 · Understand | A chat answer, a wall of text | `explanation.html`: a diagram and a table of rules, with file and line |
| 3 · Find the cause | Finds the cause from reading | The same, plus `SECURITY:` lines about the key that nobody asked for |
| 4 · Fix and prove | Fixes it. Cannot run the tests. Leaves the key in the code | Test first, runs it, fixes, runs it again |
| 4 · The pull request | A clear write-up, in a different shape every time | The team's five headings, in order, every time (3 of 3) |
| 4 · The triage agent | Never merges it: the rules fail before the AI is asked | The rules pass, and the AI reviewer judges the risk |
| 5 · Deploy and watch | Writes the smoke test | The same. The switch adds little here |

Three sensors are not on the switch. They check the work however it was prompted: the
`Requirements` check, the two GitHub checks, and `Run ▶` on the smoke test.

The AI finds the bug with the switch off too. The harness does not make it smarter. It
makes the answer checkable, lets the AI prove its fix, and catches what got through.

## The clock

### 0:00 · Open (2 minutes) · `slides.html`

| Do | Say or ask |
| --- | --- |
| Slide 1, the title | Who you are, in two sentences. **"Who has asked an AI to write code? Did you read what it wrote?"** |
| Slide 2. First only the question. Then three clicks | "Asking and not reading has a name: vibe coding. It is fine for a toy. Today we do what a team does when other people use the app. Same AI. We add a harness." |
| Slide 3. One click for the last line | Read the five step names aloud. "A harness has two parts. Guides tell the AI how we work. Sensors check what it did." Then switch to the canvas |

### 2:00 · Step 1 · Meet the app (3 minutes)

| Do | Say or ask |
| --- | --- |
| Click step `1`. The `Live app` tab is Tap Rush | "This app is live. Students play it today." |
| A volunteer plays one round and saves a score | |
| Point at `TOP 10` | **"Who should be number one? Who is?"** |
| | Wait for it: Sam has 112. Leo is first with 97. Max is second with 9. |
| | **"Nobody here wrote this code. What do we do first?"** Answer: read it. |

### 5:00 · Step 2 · Understand (6 minutes)

| Do | Say or ask |
| --- | --- |
| Step `2`. `Harness: off`. Pick `2a · Four words`. Send. About 10 s | "Four words. Let us see what we get." |
| Scroll the answer | **"Could you fix the app from this answer?"** It is fair. It is a wall of text. |
| Click `What is in it?` | "This is our team's rules file. It is a guide. Read the part on explaining." |
| `Harness: on`. Pick `2b · A real question`. Send. About 40 s | While it works: **"What did I add to the question?"** A reader, one score to follow, file and line. |
| The `Page` tab opens with a diagram | "Same AI. A better question and our rules. Now I can check each claim." |

If you are late: skip `2a`. Send only `2b` with the harness on.

### 11:00 · Step 3 · Find the cause (5 minutes)

| Do | Say or ask |
| --- | --- |
| Step `3`. Pick `3b · A real bug report`. Show it before you send | **"What are the four parts?"** What I did, what I saw, what I expected, when it started. |
| Send. About 20 s | "I ask for the cause. I say: do not change any file yet." |
| Read the first line of the answer. Open the `leaderboard.mjs` tab at that line | **"Why is 9 above 88?"** The scores are text. Text sorts like words: "9" comes after "8". |
| | **"The app has tests and they pass. Why did they miss it?"** Every test score has two digits. |
| Point at the lines that start with `SECURITY:` | "I did not ask for this. The rules file told it to report what it sees. Hold that thought." |

### 16:00 · Step 4 · Fix and prove (9 minutes)

| Do | Say or ask |
| --- | --- |
| Step `4`. Pick `4b · Fix it and prove it`. Send. About 12 s | "A fix with no test is a guess. The harness lets the AI run the tests." |
| The `Changes` tab opens. Red lines out, green lines in | **"How many lines fixed the bug?"** One. "This is what a reviewer reads in a pull request." |
| `Requirements`, `Start from…`, `Ready to merge?`, `Check ▶`. About 12 s | "A second, stronger model reads the code. It is a sensor. It does not take the AI's word." |
| It says 2 of 5 met | **"The bug is fixed. Can we ship?"** No: the key is still in the code. |
| Open `public/game.js`, find `COACH_KEY` | **"Who can read this file?"** Anyone who opens the page. Optional: click `Coach: reset the board` in the live app. |
| Pick `4c · Review it before the pull request`. Send. About 26 s | "Now we ask for the review." |
| Pick `4d · Write the pull request`. Show it first: one line. Send. The `PULL_REQUEST.md` tab opens | **"I asked in one line. Where do these five headings come from?"** The rules file. Click `What is in it?` and show `Pull requests`. |
| Open `arcade/trials/pull-request/off-1.md`, `off-2.md`, `off-3.md` side by side (GitHub or the editor) | "Same one line, no rules, three times: three different shapes. With the rules: the same five headings, 3 of 3. And only 1 of these 3 says the key is still in the code." |
| | **"Can the AI open the pull request itself?"** No. It cannot push to our repo, on purpose. |
| Click the `Pull request` tab, then `Open pull request ▶` | "A person opens it. Title and description come from that file." |
| Row 2 fills with the checks. Click the link to show the pull request on GitHub | "Two more sensors, and these run on GitHub, not on my laptop: the tests, and a check for secrets. Then a third job: an AI agent in the pipeline." |

Do not wait for the checks. Go to step 5 while they run.

If you are late: skip the `Requirements` check. Say what it would show.

### 25:00 · Step 5 · Deploy and watch (7 minutes)

| Do | Say or ask |
| --- | --- |
| Click `Live app` | **"We fixed it. Is the board right now?"** No. Leo is still first. "The fix is not live until we deploy." |
| Step `5`. Pick `5a · Write a smoke test for the live app`. Send. About 14 s | "One more sensor. This one asks the running app, from the outside." |
| Pick `5b` (it copies). Open the `smoke.mjs` tab, paste in the arguments box, `Run ▶` | 1 passed, 3 failed. "Good. The test can fail. A test that cannot fail tells us nothing." |
| `Pull request` tab: the checks are ✓. Row 3 says what the triage agent decided. Open its comment on GitHub | **"The agent may merge by itself. Did it?"** Expect: no. It read the diff and says a person must read it, because the fix changes who may reset the board. "It merges the small and safe. It sends the rest to you." |
| Click `Merge ▶` | "Green, and I read the agent's reasons. A person presses merge. That person is you." |
| Click `Deploy ▶` | Read the last line of the log aloud: the new version. |
| `Run ▶` again | 4 passed. |
| Click `Live app` again | Sam 112 is first. The version at the bottom of the page changed. |

If the agent did merge it: good, row 3 says so. Go straight to `Deploy ▶`.

If GitHub is slow: row 1 offers the backup pull request that is already open. Click `use it`, then merge and deploy that one.

### 32:00 · Close (3 minutes)

Ask: **"The AI found the bug with the harness off too. So what did the harness do?"**

Collect answers. Then the three:

1. **It ran the tests.** With the harness off it said "I could not run them".
2. **It reported the key** when nobody asked.
3. **The checks caught what a prompt missed.** `fix it` left the key in the code.

Last line: "Vibe coding is asking. AI development is asking, then proving. For your spring
projects: write the rules down, and never ship what nothing checked."

## If something breaks

| What | Do |
| --- | --- |
| The AI gives a different answer than in rehearsal | Say so. "It is not the same every time. That is why we check." |
| A prompt hangs past 60 s | `Stop ■`, send it again |
| The `Pull request` tab says the bridge is not running | Run `node arcade/scripts/bridge.mjs --open` in the terminal |
| It says the token is missing or wrong | Open the address the bridge printed |
| The log says "nothing to send" | The canvas has no changes. Send `4b` first |
| The log says gh is logged in as someone else | `gh auth switch --user arigsela`, then click again |
| The buttons do not work at all | Terminal: `node arcade/scripts/pr.mjs`, then the lines it prints |
| The checks are red after `4c` | Good teaching. Open the failed check, read the line it names, ask the AI to fix it. Close that pull request on GitHub, then open a new one |
| No internet | Show the backup pull request page from last night, and `legacy/workshop-deck/workshop.html` |
| You want to start over | `New canvas` twice. The canvas always starts from the broken app |

## After the session, and after every rehearsal

```sh
arcade/scripts/reset.sh      # the bug is back on main, on GitHub and in the container
```
