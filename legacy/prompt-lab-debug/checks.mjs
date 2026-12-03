// Checks the invoice page of the debugging lab.
//   node checks.mjs <folder> [page-file] [--fast] [--show]
//
// It drives the installed Google Chrome through playwright-core and writes
// test-results.json, in the same shape as ../prompt-lab-invoice/checks.mjs, which this
// script was copied from.
// Checks 1 to 6 ask "is this planted bug gone?". Checks 7 to 15 ask "does the rest still
// work?". seed/ fails 1 to 6 and passes 7 to 15. fixed/ passes all 15.
//
// --map   A page map: CSS selectors that say where the page keeps its rows, boxes, buttons
//         and amounts (see map-prompt.md). Without it the script guesses from labels.
// --show  Use one visible Chrome window, slowed down, with the check's name on the page.
//
// As each check ends, one line starting with @@ is printed, so the lab can show it at once.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(here, '../_orchestrator/package.json'));
const { chromium } = require('playwright-core');

const args = process.argv.slice(2);
const fast = args.includes('--fast');
const showWindow = args.includes('--show');
const mapAt = args.indexOf('--map');
const valued = ['--map', '--seed', '--answer'];
const pos = args.filter((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
const folder = path.resolve(pos[0]);
const pageFile = pos[1] || 'index.html';
let map = null;
if (mapAt >= 0) { try { map = JSON.parse(fs.readFileSync(args[mapAt + 1], 'utf8')); } catch { map = null; } }
// Where the seed project keeps its rows, boxes and amounts. If a fix renames them, the
// script falls back to guessing from labels.
if (!map) map = { row: '#items .item', description: '.desc', quantity: '.qty', price: '.price', remove: '.remove', add: '#add', discount: '#discount', newInvoice: '#new', subtotal: '#subtotal', discountAmount: '#discount-amount', tax: '#tax', total: '#total' };

// Runs in the page. Finds the item rows, the discount box and the buttons, and tags them.
function scan(map) {
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hint = (e) => [e.id, e.name, e.placeholder, e.getAttribute('aria-label'), ...[...(e.labels || [])].map((l) => l.innerText)].join(' ').toLowerCase();
  const inputs = [...document.querySelectorAll('input, textarea')].filter((e) => visible(e) && !['hidden', 'button', 'submit', 'checkbox', 'radio', 'date', 'file'].includes(e.type));
  const buttons = [...document.querySelectorAll('button, input[type=button], input[type=submit], a[role=button]')].filter(visible);
  const label = (b) => (b.innerText || b.value || b.getAttribute('aria-label') || b.title || '').replace(/\s+/g, ' ').trim();
  const pick = (selector, root) => { if (!selector) return null; try { const e = (root || document).querySelector(selector); return e && visible(e) ? e : null; } catch { return null; } };
  const find = (re) => buttons.find((b) => re.test(label(b)));
  document.querySelectorAll('[data-chk]').forEach((e) => e.removeAttribute('data-chk'));

  let rows = 0, removes = 0, descriptions = 0, mapped = false;
  // 1. With a page map: the rows and their boxes are where the map says.
  if (map && map.row && map.quantity && map.price) {
    let found = [];
    try { found = [...document.querySelectorAll(map.row)].filter(visible); } catch { found = []; }
    found = found.filter((row) => pick(map.quantity, row) && pick(map.price, row));
    if (found.length) {
      mapped = true;
      found.forEach((row, i) => {
        pick(map.quantity, row).setAttribute('data-chk', `q${i}`);
        pick(map.price, row).setAttribute('data-chk', `p${i}`);
        const r = pick(map.remove, row); if (r) { r.setAttribute('data-chk', `r${i}`); removes++; }
        if (pick(map.description, row)) descriptions++;
      });
      rows = found.length;
    }
  }
  // 2. Without one, or when the map fits nothing: guess from what the boxes are called.
  if (!mapped) {
    const quantities = inputs.filter((e) => /qty|quantity/.test(hint(e)));
    const prices = inputs.filter((e) => /price|rate|cost|amount/.test(hint(e)) && !/discount|tax/.test(hint(e)));
    rows = Math.min(quantities.length, prices.length);
    for (let i = 0; i < rows; i++) { quantities[i].setAttribute('data-chk', `q${i}`); prices[i].setAttribute('data-chk', `p${i}`); }
    const rm = buttons.filter((b) => /^(remove|delete|×|x|✕|🗑)/i.test(label(b)) || /remove|delete/i.test(b.getAttribute('aria-label') || b.title || ''));
    rm.forEach((b, i) => b.setAttribute('data-chk', `r${i}`));
    removes = rm.length;
    descriptions = inputs.filter((e) => /desc|item|name/.test(hint(e)) && !/discount/.test(hint(e))).length;
  }
  const discount = pick(map && map.discount) || inputs.find((e) => /discount/.test(hint(e)));
  if (discount) discount.setAttribute('data-chk', 'discount');
  const add = pick(map && map.add) || find(/^\+?\s*add\b/i); if (add) add.setAttribute('data-chk', 'add');
  const fresh = pick(map && map.newInvoice) || find(/^(new invoice|new|clear|reset|start over)/i); if (fresh) fresh.setAttribute('data-chk', 'new');
  const calc = find(/^(calculate|update|recalculate)/i); if (calc) calc.setAttribute('data-chk', 'calc');
  // Amounts the map points at. An amount can be the text of an element or the value of a box.
  const shown = {};
  for (const key of ['subtotal', 'discountAmount', 'tax', 'total']) {
    const e = pick(map && map[key]);
    if (e) shown[key] = (e.value !== undefined && e.value !== '' ? e.value : e.innerText || '').trim();
  }
  return { rows, removes, descriptions, mapped, hasDiscount: Boolean(discount), hasAdd: Boolean(add), hasNew: Boolean(fresh), shown, text: document.body.innerText };
}

// An amount of money written out, such as "$12.50" or "-$3.00".
const MONEY = /-?\(?-?\$\s?-?[\d,]+\.\d+\)?|-?[\d,]+\.\d{2}\b/;
const money = (text) => { const m = MONEY.exec(text || ''); return m ? { shown: m[0], value: Math.abs(Number(m[0].replace(/[^\d.]/g, ''))) } : null; };
// The amount next to a word such as "Subtotal", read from the page's text.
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
    let m = money(after.replace(/\(?\s*\d+(\.\d+)?\s*%\s*\)?/g, ' '));
    // The amount can be on the next line, when that line holds nothing else.
    if (!m && lines[i + 1] && /^[-($\s]*[\d,]+\.\d+\)?$/.test(lines[i + 1])) m = money(lines[i + 1]);
    if (m) found = m;
  });
  return found;
}
const near = (a, b) => a !== null && Math.abs(a.value - b) < 0.0051;
const show = (a) => (a ? a.shown : 'not found');

// LAB_CHROME names a browser program to use, such as /usr/bin/chromium in a container.
// Without it the checks use the installed Google Chrome.
const which = process.env.LAB_CHROME ? { executablePath: process.env.LAB_CHROME } : { channel: 'chrome' };
const browser = await chromium.launch({ ...which, headless: !showWindow, slowMo: showWindow ? 140 : 0 });
const url = 'file://' + path.join(folder, pageFile);
const results = [];
let shared = null; // with --show: one window for every check

async function openPage() {
  if (!showWindow) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    return { context, page: await context.newPage(), dialogs: [] };
  }
  if (!shared) {
    const context = await browser.newContext({ viewport: null });
    shared = { context, page: await context.newPage(), dialogs: [] };
    shared.page.on('dialog', async (d) => { shared.dialogs.push(d.message()); await d.accept().catch(() => {}); });
  }
  shared.dialogs.length = 0;
  return shared;
}

async function check(id, kind, title, fn) {
  const { context, page, dialogs } = await openPage();
  page.setDefaultTimeout(fast ? 4000 : 15000);
  if (!showWindow) page.on('dialog', async (d) => { dialogs.push(d.message()); await d.accept().catch(() => {}); });
  const t = {
    page,
    scan: () => page.evaluate(scan, map),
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
    async read() {
      const s = await t.scan();
      const at = (key, word) => (s.shown[key] !== undefined && money(s.shown[key])) || amount(s.text, word);
      return { ...s, subtotal: at('subtotal', 'subtotal'), discount: at('discountAmount', 'discount'), tax: at('tax', 'tax'), total: at('total', 'total') };
    },
    // A page can start with sample rows. Take them away, so every check starts from one row.
    async oneRow() {
      for (let i = 0; i < 12; i++) { const s = await t.scan(); if (s.rows <= 1 || s.removes < s.rows) break; await t.click(`r${s.rows - 1}`); }
    },
  };
  let verdict, why;
  try {
    await page.goto(url);
    // One window is used again and again with --show, so forget what the last check saved.
    if (showWindow) { await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch { /* not allowed */ } }); await page.goto(url); }
    await page.waitForTimeout(400);
    if (showWindow) await page.evaluate((text) => { const d = document.createElement('div'); d.textContent = text; d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#0A0E1C;color:#FF8A3D;font:700 20px system-ui,sans-serif;padding:12px 18px;pointer-events:none'; document.body.appendChild(d); }, `CHECK ${id} · ${title}`);
    const first = await t.read();
    const looksOnly = id === 7;
    if (first.rows < 1 && !looksOnly) {
      verdict = 'CHECK';
      why = 'Could not find an item row with a Quantity box and a Unit price box, so this check could not be performed.';
    } else {
      if (!looksOnly) await t.oneRow();
      [verdict, why] = await fn(t, first);
    }
  } catch (e) {
    verdict = 'FAIL';
    why = 'Could not perform the check: ' + String(e.message || e).split('\n')[0];
  }
  if (verdict === 'PASS' && dialogs.length) { verdict = 'CHECK'; why += ' But a pop-up appeared.'; }
  const result = { id, kind, title, verdict, why, dialogs: [...dialogs] };
  results.push(result);
  console.log('@@' + JSON.stringify(result));
  if (showWindow) await page.waitForTimeout(500); else await context.close();
}
const verdict = (ok, why) => [ok ? 'PASS' : 'FAIL', why];
const newLines = (before, after) => { const old = new Set(before.split('\n').map((s) => s.trim())); return after.split('\n').map((s) => s.trim()).filter((s) => s && !old.has(s) && /[a-z]{3}/i.test(s) && !/\$\s?[\d,]+\.\d{2}$/.test(s)); };

console.log('@@' + JSON.stringify({ plan: { prompt: 6, school: 9 }, mapped: Boolean(map) }));

// --- The six planted bugs ---
// 1 and 2 can be seen in the code. 3 and 4 can be guessed. 5 and 6 are the shop's own
// numbers: nobody can know them from the code.
await check(1, 'prompt', 'Bug 1 · Remove the second of two rows', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  await t.item(1, 1, 5);
  if ((await t.scan()).removes < 2) return verdict(false, 'Each row should have a Remove button. Fewer than two were found.');
  await t.click('r1');
  const r = await t.read();
  return verdict(r.rows === 1 && near(r.subtotal, 39.98), `${r.rows} row(s) left; Subtotal shows ${show(r.subtotal)}. It should be one row and $39.98.`);
});
await check(2, 'prompt', 'Bug 2 · 1 item at 6.00: tax rounds to $0.50', async (t) => {
  await t.item(0, 1, 6);
  const r = await t.read();
  return verdict(near(r.tax, 0.5) && near(r.total, 6.5), `Tax shows ${show(r.tax)} and Total shows ${show(r.total)}. 8.25% of $6.00 is 49.5 cents, which rounds up to $0.50, so the total is $6.50.`);
});
await check(3, 'prompt', 'Bug 3 · New invoice forgets the last discount', async (t, first) => {
  if (!first.hasNew || !first.hasDiscount) return verdict(false, 'No New invoice button or no Discount % box.');
  await t.item(0, 1, 100);
  await t.type('discount', 10);
  await t.click('new');
  await t.item(0, 1, 100);
  const r = await t.read();
  return verdict(near(r.discount, 0) && near(r.total, 108.25), `After New invoice, 1 item at $100.00 shows Discount ${show(r.discount)} and Total ${show(r.total)}. They should be $0.00 and $108.25.`);
});
await check(4, 'prompt', 'Bug 4 · 200.00 with 10% off: tax is on $180.00', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 200);
  await t.type('discount', 10);
  const r = await t.read();
  return verdict(near(r.tax, 14.85) && near(r.total, 194.85), `Tax shows ${show(r.tax)} and Total shows ${show(r.total)}. Tax is charged after the discount: 8.25% of $180.00 is $14.85, so the total is $194.85.`);
});

await check(5, 'prompt', 'Bug 5 · A 25% discount is refused: the limit is 20%', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 100);
  const before = await t.read();
  await t.type('discount', 25);
  const r = await t.read();
  const said = newLines(before.text, r.text);
  const none = !r.discount || near(r.discount, 0);
  return verdict(none && said.length > 0 && near(r.subtotal, 100), `Discount shows ${show(r.discount)}; a discount over 20% is refused, so it should be $0.00. ` + (said.length ? `Message: "${said[0].slice(0, 90)}".` : 'No message appeared on the page.'));
});
await check(6, 'prompt', 'Bug 6 · Manager approval shows over $500.00', async (t) => {
  await t.item(0, 1, 400);
  const low = /manager approval needed/i.test((await t.read()).text);
  await t.item(0, 1, 600);
  const high = /manager approval needed/i.test((await t.read()).text);
  return verdict(!low && high, `"Manager approval needed" ${low ? 'shows' : 'does not show'} at $400.00 and ${high ? 'shows' : 'does not show'} at $600.00. It should show only when the total is over $500.00.`);
});

// --- Does the rest still work? ---
await check(7, 'school', 'Load the page', async (t, first) => {
  const miss = [];
  if (first.rows !== 1) miss.push(`${first.rows} item rows, not 1`);
  if (!first.hasAdd) miss.push('no Add item button');
  if (!first.subtotal) miss.push('no Subtotal line');
  if (!first.total) miss.push('no Total line');
  if (!/Riverbend Bike Repair/i.test(first.text)) miss.push('no company name');
  if (!/INV-\d{4}-\d{4}/.test(first.text)) miss.push('no invoice number');
  return verdict(!miss.length, miss.length ? miss.join('; ') + '.' : 'One row, an Add item button, the totals, the company name and an invoice number.');
});
await check(8, 'school', 'Type quantity 2 and unit price 19.99', async (t) => {
  await t.item(0, 2, 19.99);
  const r = await t.read();
  return verdict(near(r.subtotal, 39.98), `Subtotal shows ${show(r.subtotal)}. It should be $39.98.`);
});
await check(9, 'school', 'Click Add item, then add 1 at 5.00', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  const rows = (await t.scan()).rows;
  if (rows !== 2) return verdict(false, `After Add item there are ${rows} rows, not 2.`);
  await t.item(1, 1, 5);
  const r = await t.read();
  return verdict(near(r.subtotal, 44.98), `Subtotal shows ${show(r.subtotal)}. It should be $44.98.`);
});
await check(10, 'school', 'Type quantity -1 in a row', async (t) => {
  await t.item(0, 2, 19.99);
  await t.click('add');
  await t.item(1, 1, 5);
  const before = await t.read();
  await t.type('q0', -1);
  const r = await t.read();
  const said = newLines(before.text, r.text);
  return verdict(near(r.subtotal, 5) && said.length > 0, `Subtotal shows ${show(r.subtotal)}; it should be $5.00, counting the bad row as $0.00. ` + (said.length ? `Message: "${said[0].slice(0, 90)}".` : 'No message appeared on the page.'));
});
await check(11, 'school', 'Type quantity 3 and unit price 0.10', async (t) => {
  await t.item(0, 3, 0.1);
  const r = await t.read();
  const ok = near(r.subtotal, 0.3) && /^\$0\.30$/.test((r.subtotal ? r.subtotal.shown : '').replace(/\s/g, ''));
  return verdict(ok, `Subtotal shows ${show(r.subtotal)}. It should be exactly $0.30.`);
});
await check(12, 'school', 'Type 100.00, then 10 in Discount %', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 100);
  await t.type('discount', 10);
  const r = await t.read();
  return verdict(near(r.discount, 10), `Discount shows ${show(r.discount)}. It should be $10.00.`);
});
await check(13, 'school', 'Type 1 item at 100.00 and read the tax', async (t) => {
  await t.item(0, 1, 100);
  const r = await t.read();
  return verdict(near(r.tax, 8.25) && near(r.total, 108.25), `Tax shows ${show(r.tax)} and Total shows ${show(r.total)}. They should be $8.25 and $108.25.`);
});
await check(14, 'school', 'Type 100.00, then 30 in Discount %', async (t, first) => {
  if (!first.hasDiscount) return verdict(false, 'No Discount % box.');
  await t.item(0, 1, 100);
  const before = await t.read();
  await t.type('discount', 30);
  const r = await t.read();
  const said = newLines(before.text, r.text);
  const none = !r.discount || near(r.discount, 0);
  return verdict(none && said.length > 0 && near(r.subtotal, 100), `Discount shows ${show(r.discount)}; a discount this big is refused, so it should be $0.00. ` + (said.length ? `Message: "${said[0].slice(0, 90)}".` : 'No message appeared on the page.'));
});
await check(15, 'school', 'Type 1 item at 400.00, then change it to 1200.00', async (t) => {
  await t.item(0, 1, 400);
  const low = /manager approval needed/i.test((await t.read()).text);
  await t.item(0, 1, 1200);
  const high = /manager approval needed/i.test((await t.read()).text);
  return verdict(!low && high, `"Manager approval needed" ${low ? 'shows' : 'does not show'} at $400.00 and ${high ? 'shows' : 'does not show'} at $1,200.00. It should show only for the big total.`);
});
if (showWindow) await new Promise((r) => setTimeout(r, 900));
await browser.close();

results.sort((a, b) => a.id - b.id);
const count = (kind) => results.filter((r) => r.kind === kind && r.verdict === 'PASS').length;
const total = (kind) => results.filter((r) => r.kind === kind).length;
fs.writeFileSync(path.join(folder, 'test-results.json'), JSON.stringify({ page: pageFile, mapped: Boolean(map), prompt: [count('prompt'), total('prompt')], school: [count('school'), total('school')], results }, null, 2));
console.log(`${pageFile}: bugs fixed ${count('prompt')}/${total('prompt')}, still works ${count('school')}/${total('school')}`);
