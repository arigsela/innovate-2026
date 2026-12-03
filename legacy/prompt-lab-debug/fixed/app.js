// The page: it keeps the list of items, reads what is typed, and shows the totals.
// The maths is in invoice.js.

let items = [newItem()];
let invoiceCount = 1;

// One empty row.
function newItem() {
  return { description: '', quantity: '1', price: '' };
}

// Draws every item row again from the list.
function renderItems() {
  const list = document.getElementById('items');
  list.innerHTML = '';
  items.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'item';
    row.innerHTML =
      '<input class="desc" aria-label="Description" placeholder="Description">' +
      '<input class="qty" aria-label="Quantity" inputmode="numeric">' +
      '<input class="price" aria-label="Unit price" inputmode="decimal" placeholder="0.00">' +
      '<span class="line-total">$0.00</span>' +
      '<button class="remove" type="button">Remove</button>';
    row.querySelector('.desc').value = item.description;
    row.querySelector('.qty').value = item.quantity;
    row.querySelector('.price').value = item.price;
    row.querySelector('.desc').addEventListener('input', (e) => { item.description = e.target.value; });
    row.querySelector('.qty').addEventListener('input', (e) => { item.quantity = e.target.value; update(); });
    row.querySelector('.price').addEventListener('input', (e) => { item.price = e.target.value; update(); });
    row.querySelector('.remove').addEventListener('click', () => removeItem(index));
    list.appendChild(row);
  });
  update();
}

// Adds an empty row at the end.
function addItem() {
  items.push(newItem());
  renderItems();
}

// Takes one row away. The invoice always keeps at least one row.
function removeItem(index) {
  items.splice(index, 1);
  if (items.length === 0) items.push(newItem());
  renderItems();
}

// Works out every amount and shows it. Runs after every key press.
function update() {
  const messages = [];
  const lineTotals = [];
  const rows = document.querySelectorAll('#items .item');
  items.forEach((item, index) => {
    const quantity = toQuantity(item.quantity);
    const price = item.price.trim() === '' ? 0 : priceToCents(item.price);
    let cents = 0;
    if (quantity === null) messages.push('Row ' + (index + 1) + ': quantity must be a whole number, 1 or more.');
    else if (price === null) messages.push('Row ' + (index + 1) + ': unit price must be 0 or more.');
    else cents = lineTotalCents(quantity, price);
    lineTotals.push(cents);
    rows[index].querySelector('.line-total').textContent = formatMoney(cents);
  });

  // The discount: 0 when the box is empty, and never more than the limit.
  const typed = document.getElementById('discount').value.trim();
  let percent = typed === '' ? 0 : Number(typed);
  if (!Number.isFinite(percent) || percent < 0) {
    messages.push('Discount must be a number, 0 or more.');
    percent = 0;
  } else if (percent > MAX_DISCOUNT_PERCENT) {
    messages.push('A discount can be at most ' + MAX_DISCOUNT_PERCENT + '%. No discount was used.');
    percent = 0;
  }

  const totals = invoiceTotals(lineTotals, percent);
  document.getElementById('subtotal').textContent = formatMoney(totals.subtotal);
  document.getElementById('discount-amount').textContent = formatMoney(totals.discount);
  document.getElementById('tax').textContent = formatMoney(totals.tax);
  document.getElementById('total').textContent = formatMoney(totals.total);
  document.getElementById('approval').hidden = !totals.needsApproval;
  document.getElementById('messages').textContent = messages.join(' ');
}

// Starts the next invoice: one empty row, no discount, the next invoice number.
function newInvoice() {
  items = [newItem()];
  document.getElementById('discount').value = '';
  invoiceCount += 1;
  showInvoiceNumber();
  renderItems();
}

// Shows the invoice number, such as INV-2026-0001.
function showInvoiceNumber() {
  document.getElementById('number').textContent = 'INV-2026-' + String(invoiceCount).padStart(4, '0');
}

document.getElementById('add').addEventListener('click', addItem);
document.getElementById('new').addEventListener('click', newInvoice);
document.getElementById('discount').addEventListener('input', update);
showInvoiceNumber();
renderItems();
