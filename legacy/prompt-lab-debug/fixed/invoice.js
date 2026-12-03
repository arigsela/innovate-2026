// The maths for the invoice. Every amount is in whole cents, so $12.50 is 1250.
// These functions do not touch the page.

const TAX_RATE_PERCENT = 8.25;      // sales tax
const MAX_DISCOUNT_PERCENT = 20;    // the biggest discount a mechanic may give
const APPROVAL_OVER_CENTS = 50000;  // a manager must approve a bigger total

// Turns typed text such as "19.99" into cents. Gives null when it is not a price.
function priceToCents(text) {
  const value = Number(String(text).trim());
  if (String(text).trim() === '' || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

// Turns typed text into a quantity. Gives null unless it is a whole number, 1 or more.
function toQuantity(text) {
  const value = Number(String(text).trim());
  if (!Number.isInteger(value) || value < 1) return null;
  return value;
}

// The total for one row.
function lineTotalCents(quantity, priceCents) {
  return quantity * priceCents;
}

// The sum of all the row totals.
function subtotalCents(lineTotals) {
  let sum = 0;
  for (const cents of lineTotals) sum += cents;
  return sum;
}

// The discount: a percentage of the subtotal.
function discountCents(subtotal, percent) {
  return Math.round(subtotal * percent / 100);
}

// The sales tax on an amount, rounded to the nearest cent. Half a cent rounds up.
function taxCents(amount) {
  return Math.round(amount * TAX_RATE_PERCENT / 100);
}

// Everything the bottom of the invoice shows.
function invoiceTotals(lineTotals, discountPercent) {
  const subtotal = subtotalCents(lineTotals);
  const discount = discountCents(subtotal, discountPercent);
  // Tax is charged on what the customer pays after the discount.
  const tax = taxCents(subtotal - discount);
  const total = subtotal - discount + tax;
  return { subtotal, discount, tax, total, needsApproval: total > APPROVAL_OVER_CENTS };
}

// Shows cents as money, such as $12.50.
function formatMoney(cents) {
  return '$' + (cents / 100).toFixed(2);
}
