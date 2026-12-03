// Builds the weekly sales report for the shop.
//   node build.js
// It reads config.json and the sales file that config.json names, and writes report.html.
// It stops with a message when something is wrong. It never guesses a missing value.
const fs = require('fs');
const path = require('path');

// Reads config.json: the shop's name, the week, the sales file and the tax rate.
function readConfig() {
  const text = fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8');
  let config;
  try {
    config = JSON.parse(text);
  } catch (err) {
    throw new Error('config.json is not valid JSON: ' + err.message);
  }
  for (const key of ['shopName', 'week', 'dataFile', 'taxRatePercent']) {
    if (config[key] === undefined) throw new Error('config.json has no "' + key + '"');
  }
  return config;
}

// Reads the sales file. Each line is: date,item,quantity,price
function readSales(file) {
  const full = path.join(__dirname, file);
  if (!fs.existsSync(full)) throw new Error('cannot find the sales file "' + file + '"');
  const lines = fs.readFileSync(full, 'utf8').trim().split('\n');
  const sales = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s.trim());
    const [date, item, quantityText, priceText] = parts;
    const where = file + ' line ' + (i + 1) + ' (' + item + ')';
    if (parts.length !== 4) throw new Error(where + ': expected 4 values, found ' + parts.length + ': ' + lines[i]);
    const quantity = Number(quantityText);
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error(where + ': quantity "' + quantityText + '" is not a whole number');
    if (!/^\d+(\.\d{1,2})?$/.test(priceText || '')) throw new Error(where + ': price "' + (priceText || '') + '" is not a number like 12.50');
    sales.push({ date, item, quantity, cents: Math.round(Number(priceText) * 100) });
  }
  return sales;
}

// Shows cents as money, such as $12.50.
function money(cents) {
  return '$' + (cents / 100).toFixed(2);
}

// Writes report.html: one line per sale, then the totals.
function writeReport(config, sales) {
  let total = 0;
  let rows = '';
  for (const sale of sales) {
    const line = sale.quantity * sale.cents;
    total += line;
    rows += '<tr><td>' + sale.date + '</td><td>' + sale.item + '</td><td class="n">' + sale.quantity + '</td><td class="n">' + money(sale.cents) + '</td><td class="n">' + money(line) + '</td></tr>\n';
  }
  const tax = Math.round(total * config.taxRatePercent / 100);
  const html = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Sales report</title>\n' +
    '<style>body{font:16px/1.4 system-ui,sans-serif;color:#1c2330;margin:24px;max-width:760px}h1{margin:0}table{border-collapse:collapse;width:100%;margin:16px 0}' +
    'td,th{padding:6px 10px;border-bottom:1px solid #d5dae3;text-align:left}.n{text-align:right;font-variant-numeric:tabular-nums}.sum{font-size:20px;font-weight:700}</style></head>\n' +
    '<body><h1>' + config.shopName + '</h1><p>Sales report, week ' + config.week + '</p>\n' +
    '<table><tr><th>Date</th><th>Item</th><th class="n">Quantity</th><th class="n">Price</th><th class="n">Line total</th></tr>\n' + rows + '</table>\n' +
    '<p id="count">' + sales.length + ' sales</p>\n' +
    '<p class="sum">Total sales: <span id="total">' + money(total) + '</span></p>\n' +
    '<p>Sales tax collected (' + config.taxRatePercent + '%): <span id="tax">' + money(tax) + '</span></p>\n</body></html>\n';
  fs.writeFileSync(path.join(__dirname, 'report.html'), html);
  return total;
}

try {
  const config = readConfig();
  const sales = readSales(config.dataFile);
  const total = writeReport(config, sales);
  console.log('Wrote report.html: ' + sales.length + ' sales, total ' + money(total));
} catch (err) {
  console.error('BUILD FAILED: ' + err.message);
  process.exit(1);
}
