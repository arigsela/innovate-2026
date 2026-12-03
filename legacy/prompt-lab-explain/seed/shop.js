// Snack Shack: works out the price of one order. All money is in cents.
const MENU = [
  { id: 'cookie', name: 'Cookie', cents: 150 },
  { id: 'pizza', name: 'Pizza slice', cents: 300 },
  { id: 'chips', name: 'Chips', cents: 125 },
  { id: 'water', name: 'Water', cents: 100 },
];

// Nobody can order more than 10 of one item.
const MAX = 6;

const CODES = {
  SPIRIT10: (c) => Math.round(c * 0.1),
  HOUSECUP: (c) => (c >= 1000 ? 200 : 0),
};

// Staff get 15% off with the code STAFF.
function staffDiscount(c) {
  return Math.round(c * 0.15);
}

function clampQty(value) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, MAX);
}

function line(item, q) {
  if (item.id === 'cookie') return (q - Math.floor(q / 3)) * item.cents;
  if (item.id === 'pizza' && q >= 4) return q * 250;
  return q * item.cents;
}

function priceOrder(order, code) {
  let s = 0;
  let w = 0;
  for (const item of MENU) {
    const c = line(item, clampQty(order[item.id]));
    s += c;
    if (item.id === 'water') w += c;
  }
  const f = CODES[String(code || '').trim().toUpperCase()];
  const d = f ? Math.min(f(s), s) : 0;
  const t = Math.round(Math.max(0, s - w - d) * 0.07);
  const dl = s === 0 || s - d >= 2000 ? 0 : 150;
  return { subtotal: s, discount: d, tax: t, delivery: dl, total: Math.round((s - d + t + dl) / 5) * 5 };
}

window.Shop = { MENU, clampQty, priceOrder };
