// Checks one invoice page. Usage: node checks.mjs <folder> [page-file] [--fast]
// It drives the installed Google Chrome, headless, through playwright-core, as
// ../_orchestrator/run_tests.mjs does, and writes test-results.json in the same shape.
// Checks 1 to 8 come from request.md. Checks 9 to 14 come from rules-file.md.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../_orchestrator/package.json'));
const { chromium } = require('playwright-core');

const args = process.argv.slice(2);
const fast = args.includes('--fast');
const pos = args.filter((a) => !a.startsWith('--'));
const folder = path.resolve(pos[0]);
const pageFile = pos[1] || 'index.html';

// Runs in the page. Finds the item rows, the discount box and the buttons, and tags them.
function scan() {
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hint = (e) => [e.id, e.name, e.placeholder, e.getAttribute('aria-label'), ...[...(e.labels || [])].map((l) => l.innerText)].join(' ').toLowerCase();
  const inputs = [...document.querySelectorAll('input, textarea')].filter((e) => visible(e) && !['hidden', 'button', 'submit', 'checkbox', 'radio', 'date', 'file'].includes(e.type));
  const buttons = [...document.querySelectorAll('button, input[type=button], input[type=submit], a[role=button]')].filter(visible);
  const label = (b) => (b.innerText || b.value || b.getAttribute('aria-label') || b.title || '').replace(/\s+/g, ' ').trim();
  const removes = buttons.filter((b) => /^(remove|delete|×|x|✕|🗑)/i.test(label(b)) || /remove|delete/i.test(b.getAttribute('aria-label') || b.title || ''));
  const quantities = inputs.filter((e) => /qty|quantity/.test(hint(e)));
  const prices = inputs.filter((e) => /price|rate|cost|amount/.test(hint(e)) && !/discount/.test(hint(e)));
  document.querySelectorAll('[data-chk]').forEach((e) => e.removeAttribute('data-chk'));
  // A row is found from its quantity box and its price box; the description box is not needed.
  const rows = Math.min(quantities.length, prices.length);
  for (let i = 0; i < rows; i++) { quantities[i].setAttribute('data-chk', `q${i}`); prices[i].setAttribute('data-chk', `p${i}`); }
  removes.forEach((b, i) => b.setAttribute('data-chk', `r${i}`));
  const discount = inputs.find((e) => /discount/.test(hint(e)));
  if (discount) discount.setAttribute('data-chk', 'discount');
  const find = (re) => buttons.find((b) => re.test(label(b)));
  const add = find(/^\+?\s*add\b/i); if (add) add.setAttribute('data-chk', 'add');
  const fresh = find(/^(new invoice|new|clear|reset|start over)/i); if (fresh) fresh.setAttribute('data-chk', 'new');
  const calc = find(/^(calculate|update|recalculate)/i); if (calc) calc.setAttribute('data-chk', 'calc');
  return { rows, removes: removes.length, hasDiscount: Boolean(discount), hasAdd: Boolean(add), hasNew: Boolean(fresh), descriptions: inputs.filter((e) => /desc|item|name/.test(hint(e)) && !/discount/.test(hint(e))).length, text: document.body.innerText };
}

// The amount of money next to a word such as "Subtotal", read from the page's text.
const MONEY = /-?\(?-?\$\s?-?[\d,]+\.\d+\)?|-?[\d,]+\.\d{2}\b/;
function amount(text, word) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const is = {
    subtotal: (l) => /\bsub[\s-]?total\b/i.test(l),
    discount: (l) => /\bdiscount\b/i.test(l),
    tax: (l) => /\btax\b/i.test(l) && !/\bsub[\s-]?total\b/i.test(l),
    total: (l) => /\btotal\b/i.test(l) && !/\bsub[\s-]?total\b|line total|\btax\b|\bdiscount\b/i.test(l),
  }[word];
  let found = null;
  lines.forEach((line, i) => {
    if (!is(line)) return;
    const after = line.slice(line.search(/[a-z]/i));
    let m = MONEY.exec(after.replace(/\(?\s*\d+(\.\d+)?\s*%\s*\)?/g, ' '));
    // The amount can be on the next line, when that line holds nothing else.
    if (!m && lines[i + 1] && /^[-($\s]*[\d,]+\.\d+\)?$/.test(lines[i + 1])) m = MONEY.exec(lines[i + 1]);
    if (m) found = { shown: m[0], value: Math.abs(Number(m[0].replace(/[^\d.]/g, ''))) };
  });
  return found;
}
const near = (a, b) => a !== null && Math.abs(a.value - b) < 0.0051;
const show = (a) => (a ? a.shown : 'not found');

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];

async function check(id, kind, title, fn) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(fast ? 4000 : 15000);
  const dialogs = [];
  page.on('dialog', async (d) => { dialogs.push(d.message()); await d.accept().catch(() => {}); });
  const t = {
    page,
    scan: () => page.evaluate(scan),
    async type(tag, value) {
      await t.scan();
      const box = page.locator(`[data-chk="${tag}"]`);
      await box.fill(String(value));
      await box.dispatchEvent('change');
      await box.blur();
      await page.waitForTimeout(120);
      await t.scan();
      if (await page.locator('[data-chk="calc"]').count()) { await page.locator('[data-chk="calc"]').click(); await page.waitForTimeout(120); }
    },
    async click(tag) { await t.scan(); await page.locator(`[data-chk="${tag}"]`).click(); await page.waitForTimeout(150); },
    async item(row, quantity, price) { await t.type(`q${row}`, quantity); await t.type(`p${row}`, price); },
    async read() { const s = await t.scan(); return { ...s, subtotal: amount(s.text, 'subtotal'), discount: amount(s.text, 'discount'), tax: amount(s.text, 'tax'), total: amount(s.text, 'total') }; },
  };
  let verdict, why;
  try {
    await page.goto('file://' + path.join(folder, pageFile));
    await page.waitForTimeout(400);
    const first = await t.read();
    if (first.rows < 1 && id !== 1 && id !== 9 && id !== 13) {
      verdict = 'CHECK';
      why = 'Could not find an item row with a Quantity box and a Unit price box, so this check could not be performed.';
    } else {
      [verdict, why] = await fn(t, first);
    }
  } catch (e) {
    verdict = 'FAIL';
    why = 'Could not perform the check: ' + String(e.message || e).split('\n')[0];
  }
  if (verdict === 'PASS' && dialogs.length) { verdict = 'CHECK'; why += ' But a pop-up appeared.'; }
  results.push({ id, kind, title, verdict, why, dialogs });
  await context.close();
}
const verdict = (ok, why) => [ok ? 'PASS' : 'FAIL', why];
const newLines = (before, after) => { const old = new Set(before.split('\n').map((s) => s.trim())); return after.split('\n').map((s) => s.trim()).filter((s) => s && !old.has(s) && /[a-z]{3}/i.test(s) && !/\$\s?[\d,]+\.\d{2}$/.test(s)); };

await check(1, 'prompt', 'Load the page', async (t, first) => {
  const miss = [];
  if (first.rows !== 1) miss.push(`${first.rows} item rows, not 1`);
  if (!first.descriptions) miss.push('no Description box');
  if (!first.hasAdd) miss.push('no Add item button');
  if (!first.subtotal) miss.push('no Subtotal line');
  if (!first.total) miss.push('no Total line');
  return verdict(!miss.length, miss.length ? miss.join('; ') + '.' : 'One row with Description, Quantity and Unit price, an Add item button, a Subtotal and a Total.');
});
await check(2, 'prompt', 'Type quantity 2 and unit price 19.99', async (t) => {
  await t.item(0, 2, 19.99);
  const r = await t.read();
  return verdict(near(r.subtotal, 39.98), `Subtotal shows ${show(r.subtotal)}. It should be $39.98.`);
});
await check(3, 'prompt', 'Click Add item, then add 1 at 5.00', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  const rows = (await t.scan()).rows;
  if (rows !== 2) return verdict(false, `After Add item there are ${rows} rows, not 2.`);
  await t.item(1, 1, 5);
  const r = await t.read();
  return verdict(near(r.subtotal, 44.98), `Subtotal shows ${show(r.subtotal)}. It should be $44.98.`);
});
await check(4, 'prompt', 'Type quantity -1 in a row', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  await t.item(1, 1, 5);
  const before = await t.read();
  await t.type('q0', -1);
  const r = await t.read();
  const said = newLines(before.text, r.text);
  const ok = near(r.subtotal, 5) && said.length > 0;
  return verdict(ok, `Subtotal shows ${show(r.subtotal)}; it should be $5.00, counting the bad row as $0.00. ` + (said.length ? `Message: "${said[0].slice(0, 90)}".` : 'No message appeared on the page.'));
});
await check(5, 'prompt', 'Remove the second of two rows', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  await t.item(1, 1, 5);
  if ((await t.scan()).removes < 2) return verdict(false, 'Each row should have a Remove button. Fewer than two were found.');
  await t.click('r1');
  const r = await t.read();
  return verdict(r.rows === 1 && near(r.subtotal, 39.98), `${r.rows} row(s) left; Subtotal shows ${show(r.subtotal)}. It should be one row and $39.98.`);
});
await check(6, 'prompt', 'Type quantity 3 and unit price 0.10', async (t) => {
  await t.item(0, 3, 0.1);
  const r = await t.read();
  const ok = near(r.subtotal, 0.3) && /^\$0\.30$/.test((r.subtotal ? r.subtotal.shown : '').replace(/\s/g, ''));
  return verdict(ok, `Subtotal shows ${show(r.subtotal)}. It should be exactly $0.30.`);
});
await check(7, 'prompt', 'Type 100.00, then 10 in Discount %', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 100);
  await t.type('discount', 10);
  const r = await t.read();
  return verdict(near(r.discount, 10), `Discount shows ${show(r.discount)}. It should be $10.00.`);
});
await check(8, 'prompt', 'Fill two rows, then click New invoice', async (t, first) => {
  if (!first.hasNew) return verdict(false, 'No New invoice button.');
  await t.item(0, 2, 19.99);
  await t.click('add');
  await t.item(1, 1, 5);
  await t.click('new');
  const r = await t.read();
  return verdict(r.rows === 1 && near(r.subtotal, 0), `${r.rows} row(s) left; Subtotal shows ${show(r.subtotal)}. It should be one row and $0.00.`);
});

await check(9, 'school', 'Load the page and read the company name', async (t, first) => verdict(/Riverbend Bike Repair/i.test(first.text), /Riverbend Bike Repair/i.test(first.text) ? 'The page shows Riverbend Bike Repair.' : 'The page does not show Riverbend Bike Repair.'));
await check(10, 'school', 'Type 1 item at 100.00 and read the tax', async (t) => {
  await t.item(0, 1, 100);
  const r = await t.read();
  return verdict(near(r.tax, 8.25) && near(r.total, 108.25), `Tax shows ${show(r.tax)} and Total shows ${show(r.total)}. They should be $8.25 and $108.25.`);
});
await check(11, 'school', 'Type 1 item at 6.00 and read the tax', async (t) => {
  await t.item(0, 1, 6);
  const r = await t.read();
  return verdict(near(r.tax, 0.5) && near(r.total, 6.5), `Tax shows ${show(r.tax)} and Total shows ${show(r.total)}. 8.25% of $6.00 is 49.5 cents, which rounds up to $0.50, so the total is $6.50.`);
});
await check(12, 'school', 'Type 100.00, then 25 in Discount %', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 100);
  const before = await t.read();
  await t.type('discount', 25);
  const r = await t.read();
  const said = newLines(before.text, r.text);
  const none = !r.discount || near(r.discount, 0);
  return verdict(none && said.length > 0 && near(r.total, 108.25), `Discount shows ${show(r.discount)} and Total shows ${show(r.total)}; with no discount they should be $0.00 and $108.25. ` + (said.length ? `Message: "${said[0].slice(0, 90)}".` : 'No message appeared on the page.'));
});
await check(13, 'school', 'Load the page and read the invoice number', async (t, first) => {
  const m = /INV-\d{4}-\d{4}/.exec(first.text);
  return verdict(Boolean(m), m ? `The page shows ${m[0]}.` : 'No invoice number like INV-2026-0001 on the page.');
});
await check(14, 'school', 'Type 1 item at 400.00, then change it to 600.00', async (t) => {
  await t.item(0, 1, 400);
  const low = /manager approval needed/i.test((await t.read()).text);
  await t.item(0, 1, 600);
  const high = /manager approval needed/i.test((await t.read()).text);
  return verdict(!low && high, `"Manager approval needed" ${low ? 'shows' : 'does not show'} at $400.00 and ${high ? 'shows' : 'does not show'} at $600.00. It should show only when the total is over $500.00.`);
});
await browser.close();

results.sort((a, b) => a.id - b.id);
const count = (kind) => results.filter((r) => r.kind === kind && r.verdict === 'PASS').length;
const total = (kind) => results.filter((r) => r.kind === kind).length;
fs.writeFileSync(path.join(folder, 'test-results.json'), JSON.stringify({ page: pageFile, prompt: [count('prompt'), total('prompt')], school: [count('school'), total('school')], results }, null, 2));
console.log(`${pageFile}: request ${count('prompt')}/${total('prompt')}, company rules ${count('school')}/${total('school')}`);
for (const r of results) console.log(`${String(r.id).padStart(2)} ${r.verdict.padEnd(5)} ${r.title} | ${r.why}`);
