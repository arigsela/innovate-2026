# Project rules

## What this project is

Invoice Builder makes invoices for Riverbend Bike Repair, a small bike shop. A mechanic
fills it in on the shop laptop while the customer waits at the counter.

## Money rules (the page must follow them)

- Sales tax is 8.25%. It is charged on the subtotal after the discount.
- Round the tax to the nearest cent. Half a cent rounds up.
- A discount can be at most 20%. For a bigger number, show a message on the page and use
  no discount.
- A discount belongs to one invoice. A new invoice starts with no discount.
- When the total is over $500.00, show the words Manager approval needed.

## How we fix bugs

- Find the cause before you change anything. Say what the cause is.
- Change as little as you can. Do not rewrite code that works.
- Do not change how the page looks.
- Check the code against the money rules above, not only against the bug you were told about.
- When you are done, list each change: the file, the line, and why.
- Say plainly what you did not test. You cannot open a browser here.
