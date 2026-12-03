# Project rules

## What this project is

Invoice Builder makes invoices for Riverbend Bike Repair, a small bike shop. A mechanic
fills it in on the shop laptop while the customer waits at the counter.

## Our company (always use these)

- The company name is Riverbend Bike Repair. Show it at the top of every invoice.
- Every invoice has a number like INV-2026-0001: the letters INV, the year, and four
  digits. Show it near the top.

## Money rules (always apply them)

- Sales tax is 8.25%. It is charged on the subtotal after the discount.
- Round the tax to the nearest cent. Half a cent rounds up.
- A discount can be at most 20%. For a bigger number, show a friendly message on the page
  and use no discount.
- When the total is over $500.00, show the words Manager approval needed. Do not show
  them otherwise.

## How the page must behave

- Never use pop-up alerts or pop-up questions. Messages go on the page.
- Text is at least 16px.

## How we write code

- This project is looked after by beginner programmers. Keep code simple and readable.
- Use only plain HTML, CSS and JavaScript, no libraries.
- Do all money maths in whole cents, never in fractions of a dollar.
- Put the maths in small functions in invoice.js, one job each, with no access to the
  page. index.html loads invoice.js.
- Every function gets a one-line comment saying what it does.
- Always write tests in test_invoice.js, run with `node test_invoice.js`, that cover: a
  line total, the subtotal, the discount, the 20% limit, the tax and its rounding, the
  total, and the manager approval line.
- Run the tests before saying the work is done, and show the results.
