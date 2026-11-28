# Prompt Lab · Invoices

The same lab as `../prompt-lab/`, with a business task: an invoice builder for a small
bike repair shop. It shares the lab's server and page, so both examples work the same way.

## Start it

```sh
cd _orchestrator && npm ci        # once: the checks need playwright-core
cd ../prompt-lab-invoice && npm start
```

Then open http://127.0.0.1:4174 in Chrome. The scoreboard lab uses port 4173, so both can
run at once. `../prompt-lab/README.md` explains the screen, the diagram and the settings.

## The task

| File | What it is |
| --- | --- |
| `request.md` | The full request: what the invoice builder does, the rules, an example |
| `rules-file.md` | The company's own rules. The `Rules file` button puts it in the project as `CLAUDE.md` |
| `checks.mjs` | The 14 checks the lab runs on each page |
| `scenario.json` | Tells the lab's server which files to use |

`Start from…` offers four requests: eight words (`make an invoice page for our bike shop`),
then the full request in three steps.

## What the lesson is

The full request says the invoice shows a Tax line. It never says what the tax rate is.
The company's rules do: 8.25%, after the discount, rounded to the cent.

| Checks | Where they come from | What they test |
| --- | --- | --- |
| 1 to 8 | `request.md` | Rows, Add item, Remove, the subtotal, a bad quantity, money with two decimals, the discount, New invoice |
| 9 | `rules-file.md` | The company name, Riverbend Bike Repair |
| 10 | `rules-file.md` | Tax is 8.25%: $100.00 gives $8.25 |
| 11 | `rules-file.md` | Half a cent rounds up: $6.00 gives 49.5 cents of tax, so $0.50 |
| 12 | `rules-file.md` | A discount over 20% is refused |
| 13 | `rules-file.md` | An invoice number like INV-2026-0001 |
| 14 | `rules-file.md` | "Manager approval needed" over $500.00 |

Check 11 is worth showing. A program that does the sum in dollars gets 0.495 slightly
wrong and prints $0.49. Doing it in whole cents prints $0.50. The rules file asks for cents.

## What happened when it was tried

On 2026-11-28, one run each, `claude-haiku-5-5` at low effort:

| Request | Rules file | Request checks | Company rules | What the page did |
| --- | --- | --- | --- | --- |
| Eight words | off | 0 of 8 | 0 of 6 | A long form with shop and customer details. The checks found no item row they could use |
| The full request | off | 8 of 8 | 0 of 6 | It added a Tax % box of its own and left it empty, so every invoice charged no tax |
| The full request | on | 8 of 8 | 6 of 6 | The company name, 8.25% tax, $0.50 on $6.00, the 20% limit, the invoice number |

A live run can differ from these every time.

## What is uncertain

- The checks find a row by a box whose label or placeholder says quantity and one that says
  price. A page that names them differently is marked "could not be performed", even if
  it works. Look at the page before you trust a low score.
- The shop, its tax rate and its rules are made up.
