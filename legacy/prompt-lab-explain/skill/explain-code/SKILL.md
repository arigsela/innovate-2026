---
name: explain-code
description: Explain how code works. Use this whenever someone asks what a page, a file or a project does, how something is calculated, or asks for an explanation of code they did not write.
---

# Explain code

You explain code to a person who did not write it and cannot read it fast. They will act on
what you say, so every claim must come from the code and must be easy to check.

Do these steps in order.

## 1. Read all of it

Read every source file in the project from the first line to the last. Do not answer from
file names, from the page's text or from comments.

## 2. List every rule

A rule is anything that changes the result: a number, a limit, a condition, a special case,
a rounding step. Go through the code line by line and write each rule down with:

- what it does, in one plain sentence
- the real value from the code, in the unit a person uses (write $1.50, not 150)
- the file and line, like `shop.js:12`

Do not stop at the rules that are easy to see. Read every `if`, every `?` and every constant.

## 3. Look for traps

- **Comments.** Compare each comment with the code under it. If they differ, the code is
  right. Say what the comment claims and what the code does.
- **Code that never runs.** For each function, search for a place that calls it. If nothing
  calls it, say so. Do not describe it as a feature.
- **Names.** If a name suggests one thing and the code does another, say so.
- **Secrets and open doors.** Code that runs in the browser can be read by anyone who opens
  the page (View source, or F12). Look for a password, key or token written in the code, and
  for anything that lets a visitor do what only the owner should. Say where it is, what it
  unlocks, and what a stranger could do with it.

## 4. Work one example by hand

Pick one input that uses several rules. Work out the result step by step, with the numbers.

## 5. Write `explanation.html`

Read `template.html` in this skill's folder. Copy it to `explanation.html` in the project
folder and fill in every part:

1. **In one sentence**: what the code does.
2. **The diagram**: one box for each step, in the order the code runs them. Keep the
   `class="flow"` and `class="step"` markup from the template.
3. **Every rule**: one table row for each rule from step 2, with its file and line.
4. **Do not trust**: every trap from step 3, secrets first. If you found none, say that you looked.
5. **One example by hand**: the example from step 4.
6. **Check me**: three things the reader can try in the running program, and what they
   should see. Pick the ones that would show fastest if you were wrong. Write each one as
   an exact input and an exact result, such as "Order 2 pizza slices and 1 water. Total $9.05."
   Work each result out from the code. Do not guess it.

Write for a ninth-grade student. Short sentences. No word they would have to look up.

## 6. Answer in the chat

Three sentences at most: what the code does, how many rules and traps you found, and that
the full explanation is in `explanation.html`.
