# Example: tickets for the school dance

One app, three acts. Each act changes one thing: first the requirements, then the prompt.
Copy the boxes into the canvas.

## Act 1 · Vague requirements, weak prompt

Prompt:

```text
make a page to sell tickets for the school dance
```

Open `Requirements`, paste these and press `Check ▶`:

```text
You can choose tickets for the school dance
It shows the total price
```

The check passes. Now ask the class what the price of a ticket is, and who decided it.
Click around the page and look for things nobody asked for.

## Act 2 · Real requirements, the same weak prompt

Keep the page. Replace the requirements with what the dance committee wants, and press
`Check ▶` again:

```text
A ticket costs $12.00. In an order of 4 or more tickets, each ticket costs $10.00
One order is 1 to 6 tickets, whole numbers only. 0, -3, 2.5 and 7 show an error and sell nothing
The buyer types a student ID of exactly 6 digits. Any other ID shows an error and sells nothing
The dance starts with 20 tickets. The page shows how many are left, and the number goes down after each sale
An order for more tickets than are left is refused with a message, and sells nothing
When 0 tickets are left, the page says SOLD OUT and the buy button is switched off
One student ID can buy only once. A second order with the same ID is refused
Money always shows a dollar sign and two decimals, like $48.00
After a sale, a confirmation shows the student ID, the number of tickets and the total
Errors show on the page next to the form, never in a pop-up alert
```

Most of them fail. The page did not change: only our idea of "done" did. Press
`Misses → prompt`, then `Send ▶`, and check again.

## Act 3 · Real requirements, a full prompt

Press `New canvas`. Keep the requirements. Send this prompt, then press `Check ▶`:

```text
Build a ticket desk page for our school dance. A student volunteer uses it at a table to sell tickets. One file, index.html, no libraries.

What is on the page
- A heading, and a line that shows how many tickets are left.
- A box for the student ID, a box for the number of tickets, and a Buy button.
- The price of the order, updated as the volunteer types.
- A list of the sales made so far.

The rules
- A ticket costs $12.00. In an order of 4 or more tickets, each ticket costs $10.00.
- One order is 1 to 6 tickets, whole numbers only. 0, -3, 2.5 and 7 are errors.
- The student ID is exactly 6 digits. Anything else is an error.
- The dance starts with 20 tickets. Each sale lowers the number left.
- An order for more tickets than are left is refused with a message.
- When 0 are left, the page says SOLD OUT and the Buy button is switched off.
- One student ID can buy only once. A second order with the same ID is refused.
- Money always shows a dollar sign and two decimals, like $48.00.
- An error sells nothing and changes nothing. Show it on the page next to the form. Never use a pop-up alert.
- After a sale, show a confirmation with the student ID, the number of tickets and the total. Then clear the two boxes.

Examples
- ID 123456 buys 3 tickets: total $36.00, 17 left.
- ID 222222 buys 4 tickets: total $40.00, 13 left.
- ID 123456 tries again: refused, still 13 left.
- With 2 left, an order of 3 is refused.
```

Then try it by hand: sell 6, 6 and 6 tickets to three IDs, and try to sell 3 more.

## What a first trial showed

The trial ran before the `Harness` switch existed. The AI had the two npm commands and the
note about them, and no rules file. Neither setting of the switch is
exactly that: `off` has no npm commands and no note, and `on` adds the team rules. Not
tried again since.

One run of each on `claude-haiku-5-5`, effort low, checked by `claude-opus-5-5`, on
2026-11-29. A different try can score differently.

| Act | Prompt | Requirements | Met | Seconds to build |
| --- | --- | --- | --- | --- |
| 1 | weak | vague, 2 | 2 of 2 | 21 |
| 2 | weak, the same page | real, 10 | 2 of 10 | |
| 2 | after one `Misses → prompt` | real, 10 | 10 of 10 | 22 |
| 3 | full | real, 10 | 10 of 10 | 23 |

- In act 1 the AI made up what nobody told it: a $10.00 student ticket, a $15.00 guest
  ticket, a limit of 5, and boxes for name and email. Its message said "Confirmation sent
  to" an email address, and the page sends no email.
- The page never ran out of tickets, because nobody said how many there were.
- A third vague requirement, "There is a button to buy", failed: the checker said that
  nothing is really bought. Leave it out if you want act 1 to pass.
- The checker reads the code. Nobody clicked these pages in the trial, so a ✓ here is an
  opinion. Clicking the act 3 page in class is the real test.
- Each check cost about $0.10 to $0.13. Each prompt cost less than one cent.
