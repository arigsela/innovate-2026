Build a web page called index.html: an invoice builder for our bike repair shop.

What it does:
- Shows a list of items. Each item is one row with three boxes: Description, Quantity and Unit price. The row also shows its line total.
- The page starts with one empty row. A button labelled Add item adds another row. Each row has a button labelled Remove that takes that row away.
- A box labelled Discount % takes a number from 0 to 100.
- Under the items it shows four lines, in this order: Subtotal, Discount, Tax and Total.
- Subtotal is the sum of the line totals. Discount is that percentage of the subtotal. Total is the subtotal, less the discount, plus the tax.
- The four lines update as I type.
- A button labelled New invoice clears everything and leaves one empty row.

Rules:
- Use only plain HTML, CSS and JavaScript, no libraries. The page must work when I double-click the file, with no internet.
- Show every amount of money with a dollar sign and two decimals, like $12.50.
- Quantity must be a whole number, 1 or more. Unit price must be 0 or more. For a bad value, show a friendly message on the page and count that row as $0.00.
- Add a short comment above each section of the code explaining what it does.

Example: one row with quantity 2 and unit price 19.99 shows a line total of $39.98 and a subtotal of $39.98.

Before writing code, list the steps you will take.
