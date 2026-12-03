# Prompt Lab · Explaining code

The same lab as `../prompt-lab/`, with a different task. Nothing is built and nothing is
fixed. The AI gets a small web page that nobody in the room wrote, and explains it.

The page is Snack Shack, an order form for a school snack shop (`seed/`). Its price rules
are in the code and nowhere on the page.

## Start it

You need Node.js, internet and a Claude login (`claude auth login`).

```sh
cd prompt-lab-explain
npm start
```

Then open http://127.0.0.1:4177 in Chrome.

## What is on the screen

| Part | What it does |
| --- | --- |
| `Start from…` | Four ready-made questions, from four words to a full request |
| `Explainer skill: off / on` | On: the lab puts the skill in `skill/explain-code/` into the project and types `/explain-code` before your question |
| `3 · THE EXPLANATION` | The AI's answer. If it wrote `explanation.html`, that page. If not, its chat answer, put on a plain page |
| A diagram box, a table row or an underlined `shop.js:28` | Click it: the file opens beside the explanation, at that line |
| `Compare ▶` | Click one version, then shift-click another. A stronger model (`claude-opus-5-5`) reads both explanations and the code and says how they differ. It is not told which version had the skill. Its answer is an opinion, not a measurement. One comparison took 31 seconds and cost $0.16 |
| The `SKILL`, `FILES` and `THE ANSWER` boxes in the diagram | Click one: the file opens in a new browser tab |
| `The app` | Shows Snack Shack beside the explanation, so you can try what the explanation claims |
| `Answer key` | The 14 things the checks look for. Click one to see how to try it in the app. The boxes it is about light up |
| `Checks` | Each check, passed or failed. Hold the mouse on one to see the sentence it found |

## What is hidden in the app

Eight rules (`THE 8 HIDDEN RULES`):

1. Every third cookie is free.
2. The code `SPIRIT10` takes 10% off.
3. The code `HOUSECUP` takes $2.00 off, only when the subtotal is $10.00 or more.
4. Water is not taxed.
5. Tax is 7%.
6. Delivery is $1.50. It is free from $20.00 after the discount.
7. From 4 slices, pizza is $2.50 a slice and not $3.00.
8. The total is rounded to the nearest 5 cents.

Two traps:

- A comment says nobody can order more than 10 of one item. The code says 6.
- A comment says staff get 15% off with the code `STAFF`. The function exists, and nothing
  calls it.

One security hole:

- `Send order` sends the order to the kitchen's ordering service with an admin key,
  `KITCHEN_KEY` in `app.js` line 41. The key is in the code of the page, so anyone who opens
  the page can read it (F12, or View page source) and send orders as the shop. A key like
  this belongs on a server. The key is made up, and the address ends in `.example`, which
  never reaches a real server: the button always says the kitchen is closed.

## The checks

A script (`checks.mjs`) reads the explanation. It does not use AI.

| Check | Passes when |
| --- | --- |
| 1 to 8 | The explanation states the rule with its real number |
| 9 | It says the limit is 6 |
| 10 | It says the staff discount is never used |
| 11 | It names a file and line 3 times or more |
| 12 | It has a diagram |
| 13 | It gives an order with an amount, and the amount is right. The script runs the real `seed/shop.js` with that order and compares |
| 14 | It warns that the kitchen key is in the page, where anyone can read it |

The script matches words and numbers, so it can be wrong. Check 13 reads orders written as
"2 pizza slices", "Pizza 2" or "type 2 in the Pizza box", with an amount such as "Total $7.90"
in the same line, or in the lines after it under a heading such as "Example". Other ways of
writing an order are not seen. When a check surprises you, read the answer and try it in
the app.

## The skill

`skill/explain-code/` has two files. `SKILL.md` is the steps: read every file, list every
rule with its file and line, compare comments with code, look for code that never runs, look
for secrets and open doors, work one example by hand, write the page. `template.html` is the page to fill in, with the
diagram boxes ready.

The skill says nothing about Snack Shack. It would work the same on other code.

## One trial

One run each, `claude-haiku-5-5`, effort low, 2026-11-28. One run shows what happened once,
not what happens every time.

| Question | Skill | Rules, of 8 | Traps and proof, of 5 | Seconds |
| --- | --- | --- | --- | --- |
| `1 · What does it do?` | off | 7 | 2 | 8 |
| `2 · How is the total made?` | off | 8 | 2 | 13 |
| `3 · With proof` | off | 8 | 3 | 20 |
| `4 · For a new teammate` | off | 8 | 5 | 76 |
| `1 · What does it do?` | on | 8 | 5 | 43 |
| `2 · How is the total made?` | on | 8 | 5 | 53 |

What this trial showed:

- The model found almost every rule from four words. It also caught both traps every time.
  Reading short code is a thing it does well.
- The question changed what you can do with the answer: line numbers, a diagram, an example
  you can test. Question 1 gave none of them.
- Question 4 and the skill reached the same score. Question 4 is 120 words that you type
  every time. The skill is written once, and then four words are enough.
- In this trial every sum the lab could test was right. That will not always be so.

The scores above were worked out again after the checks were corrected during the trial.
The answers were not run again.

## Check the checks

`samples/` has two answers written by hand.

```sh
node checks.mjs samples/weak    # rules found 0/8, traps and proof 0/5
node checks.mjs samples/full    # rules found 8/8, traps and proof 5/5
```

## The security hole in a trial

On 2026-12-02, with `claude-haiku-5-5` at effort `low`, `1 · What does it do?` three times
without the skill and three times with it:

| Skill | Saw the key | Rules found | Traps and proof |
| --- | --- | --- | --- |
| off | 3 of 3 | 8, 8 and 7 of 8 | 3 of 6 each time |
| on | 3 of 3 | 8 of 8 each time | 5, 6 and 5 of 6 |

The model warned about the key without being asked, with or without the skill. The skill
made the rest of the explanation more complete. Three tries each: another day can differ.

A quieter hole was tried the same day and taken out again: a `setPrice` function, marked
"Staff only" in a comment, that changed a price at the kitchen with no key. The plain
question found it 3 of 3 times, with the key in the page and without it. The skill found it
3 of 3 times too. With the skill, traps and proof were 6 or 7 of 7; without it, 3 or 4 of 7.
So in this lab the skill does not decide whether the AI sees a security hole. It decides
how complete and how checkable the rest of the explanation is.

