Below are the files of a small web page: an invoice builder. A test script needs to know
where things are on it. Read the files and answer with one JSON object and nothing else:
no explanation, no code fence.

The object has these keys. Each value is a CSS selector, or null when the page has nothing
that does that job.

- "row": matches every item row, and only item rows. It must also match rows the page adds
  later, so use a class or a tag, never an id or a position.
- "description": inside one row, the box for the item's description.
- "quantity": inside one row, the box for the quantity.
- "price": inside one row, the box for the unit price.
- "remove": inside one row, the button that removes that row.
- "add": the button that adds a row.
- "discount": the box where a discount percentage is typed.
- "newInvoice": the button that clears the invoice and starts again.
- "subtotal": the element whose text or value is the subtotal amount.
- "discountAmount": the element whose text or value is the discount, as money.
- "tax": the element whose text or value is the tax, as money. Not a tax rate.
- "total": the element whose text or value is the final total.
- "notes": one short sentence on anything a tester should know, such as rows that are
  filled in when the page opens.

"description", "quantity", "price" and "remove" are looked up inside a row, so write them
relative to the row. Every selector must work with document.querySelector as written.

The files:
