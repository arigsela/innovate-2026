The invoice page has six bugs. Please fix them. Change as little as you can.

Bug 1: Remove does nothing.
- Steps: add a second row, then click Remove on it.
- I expected: the row goes away.
- What happened: nothing. The browser console says:
  Uncaught ReferenceError: item is not defined
      at removeItem (app.js:45)

Bug 2: the tax is one cent too low.
- Steps: one row, quantity 1, unit price 6.00, no discount.
- I expected: Tax $0.50. 8.25% of $6.00 is 49.5 cents, and half a cent rounds up.
- What happened: Tax $0.49.

Bug 3: a new invoice keeps the last customer's discount.
- Steps: type 10 in Discount %, click New invoice, then enter one row at 100.00.
- I expected: Discount $0.00 and an empty Discount % box.
- What happened: Discount $10.00. The box still says 10.

Bug 4: tax is charged on the wrong amount.
- Steps: one row at 200.00, then type 10 in Discount %.
- I expected: Tax $14.85. Our shop charges tax after the discount: 8.25% of $180.00.
- What happened: Tax $16.50, which is 8.25% of $200.00.

Bug 5: the page allows too big a discount.
- Steps: one row at 100.00, then type 25 in Discount %.
- I expected: a message, and no discount. Our mechanics may give at most 20%.
- What happened: Discount $25.00.

Bug 6: the manager approval message is missing.
- Steps: one row at 600.00.
- I expected: the words Manager approval needed. Our rule is any total over $500.00.
- What happened: no message. It only shows for totals over $1,000.00.

When you are done, list each change: the file, the line, and why. Say what you did not test.
