---
name: build-feature
description: Use when asked to add or change a feature in this repo. Plans the feature in a short written spec, writes the tests first, builds it, then checks the result against the project's rules.
---

# Build a feature

Work through these steps in order. Do not skip one.

## 1. Understand

Read `CLAUDE.md`, `README.md` and every file in `docs/`. Read the code the feature touches.
List what the request leaves open. For each open point, look for the answer in the
documents. If the documents do not answer it, choose the safest option and write it down
as an assumption.

## 2. Write the spec

Create `docs/specs/<feature-name>.md` with these parts:

- **Goal:** one or two sentences. Who uses it and why.
- **Behaviour:** numbered. The route, who may call it, what it returns.
- **Edge cases:** at least five. Think about: nothing to show, a lot to show, very long
  text, odd characters, bad input, and a caller who is not allowed.
- **Acceptance checks:** numbered, one per behaviour and one per edge case. Each is a
  thing a test can prove.
- **Assumptions:** what you decided because nobody said.

## 3. Write the tests first

Write one test for each acceptance check. Run them. They must fail, because the feature
does not exist yet.

## 4. Build

Write the smallest code that makes the tests pass. Follow the patterns already in `src/`.

## 5. Check

Run `npm test`. Fix what fails. Then go through every rule in `CLAUDE.md`, one at a time,
and check the change against it. Fix what does not follow a rule.

## 6. Report

Say what you built, show the test result, list your assumptions, and list any rule you
could not follow and why.
