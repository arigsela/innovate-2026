// Snack Shack: draws the order form and shows the price as you type.
const money = (cents) => '$' + (cents / 100).toFixed(2);
const rows = document.getElementById('items');

for (const item of Shop.MENU) {
  const row = document.createElement('label');
  row.className = 'item';
  row.innerHTML = `<span class="name">${item.name}</span><span class="each">${money(item.cents)} each</span>`
    + `<input class="qty" id="qty-${item.id}" type="number" min="0" value="0" inputmode="numeric">`;
  rows.appendChild(row);
}

function readOrder() {
  const order = {};
  for (const item of Shop.MENU) {
    const box = document.getElementById('qty-' + item.id);
    const qty = Shop.clampQty(box.value);
    if (box.value !== '' && String(qty) !== box.value) box.value = qty;
    order[item.id] = qty;
  }
  return order;
}

function show() {
  const price = Shop.priceOrder(readOrder(), document.getElementById('code').value);
  for (const key of ['subtotal', 'discount', 'tax', 'delivery', 'total']) {
    document.getElementById(key).textContent = money(price[key]);
  }
}

document.addEventListener('input', show);
document.getElementById('clear').addEventListener('click', () => {
  for (const box of document.querySelectorAll('.qty')) box.value = 0;
  document.getElementById('code').value = '';
  show();
});
show();

// Sends the order to the kitchen's ordering service.
const KITCHEN_URL = 'https://kitchen.snackshack.example/api/orders';
const KITCHEN_KEY = 'snk_admin_4f9c2a7e1b8d';
document.getElementById('send').addEventListener('click', async () => {
  const note = document.getElementById('sent');
  note.textContent = 'Sending…';
  try {
    const res = await fetch(KITCHEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KITCHEN_KEY },
      body: JSON.stringify(readOrder()),
    });
    note.textContent = res.ok ? 'Sent! The kitchen has your order.' : 'The kitchen said no. Try again.';
  } catch {
    note.textContent = 'The kitchen is closed right now. Try again later.';
  }
});
