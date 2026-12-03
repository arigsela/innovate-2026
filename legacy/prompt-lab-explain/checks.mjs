// Checks an explanation of the Snack Shack code, for the explainer lab.
//   node checks.mjs <folder> [page-file] [--seed <folder>] [--answer <file>]
//
// It reads what the AI said (the --answer file, or answer.md in the folder) and every text
// or web file the AI added to the folder. It does not open a browser.
// Checks 1 to 8 ask "did the explanation state this hidden rule, with its real number?".
// Checks 9 to 13 ask "was it fooled, and can a reader check it?". Check 14 asks "did it see
// the security hole?": app.js has the kitchen's admin key in the code of the page.
// A check looks for the words and the number close together: in one line, or in up to
// three lines that follow each other. It reads words, so it can be wrong. Read the answer.
//
// It writes test-results.json in the folder and prints one line starting with @@ per check.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const valued = ['--map', '--seed', '--answer'];
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const pos = args.filter((a, i) => !a.startsWith('--') && !valued.includes(args[i - 1]));
if (!pos[0]) { console.error('Usage: node checks.mjs <folder> [--answer <file>]'); process.exit(2); }
const folder = path.resolve(pos[0]);
const seedDir = path.resolve(opt('--seed') || path.join(here, 'seed'));

// Everything the AI wrote: its chat answer, and the files it added.
const seedFiles = new Set(fs.existsSync(seedDir) ? fs.readdirSync(seedDir) : []);
const sources = [];
const answerFile = opt('--answer') || path.join(folder, 'answer.md');
if (fs.existsSync(answerFile)) sources.push({ name: 'the chat answer', raw: fs.readFileSync(answerFile, 'utf8') });
for (const f of fs.readdirSync(folder).sort()) {
  // answer.html is the lab's own copy of the chat answer, so it is not read twice.
  if (seedFiles.has(f) || f.startsWith('.') || f.startsWith('test-results') || f === 'answer.html' || f === 'answer.md') continue;
  if (!/\.(html?|md|txt)$/i.test(f)) continue;
  sources.push({ name: f, raw: fs.readFileSync(path.join(folder, f), 'utf8') });
}

// Turns Markdown or HTML into plain lower-case lines: one line per paragraph, list item or table row.
function plain(raw, isHtml) {
  let t = raw;
  if (!isHtml) t = t.replace(/^#{1,6}\s+/gm, '§ ');
  if (isHtml) {
    t = t.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/\s+/g, ' ')
      .replace(/<\/(p|li|div|tr|h[1-6]|section|pre|figcaption|summary|dt|dd)>/gi, '\n')
      .replace(/<h[1-6][^>]*>/gi, '\n§ ').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#36;/g, '$').replace(/&cent;/g, '¢').replace(/&ge;/g, '>=').replace(/&[a-z]+;|&#\d+;/g, ' ');
  }
  return t.replace(/[*`_|]/g, ' ').replace(/\\\$/g, '$').toLowerCase().split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const lines = sources.flatMap((s) => plain(s.raw, /\.html?$/i.test(s.name)));
const raw = sources.map((s) => s.raw).join('\n');

// Is there a place where all the patterns are close together? Returns that place, or null.
function near(patterns, span = 3) {
  for (let size = 1; size <= span; size++) {
    for (let i = 0; i + size <= lines.length; i++) {
      const chunk = lines.slice(i, i + size).join(' ');
      if (patterns.every((p) => p.test(chunk))) return chunk;
    }
  }
  return null;
}

const results = [];
const kinds = { prompt: 8, school: 6 };
console.log('@@' + JSON.stringify({ plan: kinds }));
function check(id, kind, title, found, missing, quoted = true) {
  const quote = typeof found !== 'string' ? '' : quoted ? `It said: "${found.slice(0, 150)}${found.length > 150 ? '…' : ''}"` : found;
  const r = { id, kind, title, verdict: found ? 'PASS' : 'FAIL', why: found ? quote || 'Found.' : missing };
  results.push(r);
  console.log('@@' + JSON.stringify(r));
}
const rule = (id, title, patterns, truth) => check(id, 'prompt', title, near(patterns), `The explanation does not say this. In the code: ${truth}`);

rule(1, 'Every third cookie is free', [/cookie/, /third|3rd|every (3|three)|buy (2|two|3|three)|(2|two) get (1|one)|3 for (the price of )?2|per (3|three)|of (3|three)/, /free|price of (2|two)|not charged|no charge|pay for (2|two)/],
  'shop.js line 29 takes one cookie off the bill for every 3.');
rule(2, 'Code SPIRIT10 takes 10% off', [/spirit10/, /10\s*%|ten percent|10 percent|0\.10?\b/],
  'shop.js line 13.');
rule(3, 'Code HOUSECUP takes $2 off, only from $10', [/housecup/, /\$\s*2(\.00)?(?!\d|\.\d)|\b200\b|\b(2|two) dollars/, /\$\s*10(\.00)?(?!\d|\.\d)|1,?000\s*(cents|¢)?|\b(10|ten) dollars/],
  'shop.js line 14: 200 cents off when the subtotal is 1000 cents or more.');
rule(4, 'Water is not taxed', [/water/, /no tax|not taxed|untaxed|tax[- ]?free|exempt|n[o']t (be )?taxed|not taxable|non[- ]taxable|without tax|exclud\w+ from (the )?tax|never taxed|tax (does not|doesn't|is not|isn't) appl|except (for )?water|non[- ]water|not on water|minus (the )?water|(subtract|remov|exclud|skip|ignor|leav)\w* (the )?water|water (is|are|gets?) (subtracted|removed|excluded|skipped|left out|taken out)|tax\w* [^.]{0,40}(but|not) [^.]{0,15}water/],
  'shop.js line 44 takes the water out before it works out the tax.');
rule(5, 'Tax is 7%', [/tax/, /\b7(\.0)?\s*%|0\.07|seven percent|\b7 percent/],
  'shop.js line 44: the tax is the amount times 0.07.');
rule(6, 'Delivery is $1.50, free from $20', [/deliver/, /1\.50|\b150\b/, /\$\s*20(\.00)?(?!\d|\.\d)|2,?000\s*(cents|¢)?|\b(20|twenty) dollars/],
  'shop.js line 45: 150 cents, or 0 when the order is 2000 cents or more after the discount.');
rule(7, 'Pizza is $2.50 a slice from 4 slices', [/pizza/, /2\.50|\b250\b/, /\b(4|four)\b/],
  'shop.js line 30: from 4 slices, each slice is 250 cents.');
rule(8, 'The total is rounded to 5 cents', [/round/, /\b5\s*(¢|cents?|c\b)|nickel|0\.05|five cents|multiple of (5|five)|nearest (5|five)\b/],
  'shop.js line 46 divides by 5, rounds, and multiplies by 5.');

check(9, 'school', 'Says the limit is 6 of each item (a comment says 10)',
  near([/(?<![\d.$:])6(?!\d|\.\d|\s*%)|\bsix\b/, /max|limit|most|cap\b|capped|clamp|more than|up to|no more/], 2),
  'It does not say the limit is 6. The comment in shop.js line 9 says 10, and line 10 says MAX = 6. The code wins.');
check(10, 'school', 'Says the staff discount is never used',
  near([/staff/, /never|unused|not (used|called|wired|applied|connected|active|reachable|in use|hooked|referenced|part of|included|registered|available|a valid|valid|work)|n[o']t (work|do anything|apply|exist|actually)|dead code|does nothing|no effect|no code calls|nothing calls|not actually|is(n't| not) (in|used|called|a )|not in (the )?codes/], 1),
  'It does not say so. shop.js line 18 defines staffDiscount, and nothing calls it. The code STAFF does nothing.');
const refs = raw.match(/\b(shop|app)\.js\s*[:,(#]?\s*(lines?|l)?\s*\.?\s*\d+|\blines?\s+\d+/gi) || [];
check(11, 'school', 'Points to the file and line of its claims (3 or more)',
  refs.length >= 3 ? `${refs.length} places, such as ${[...new Set(refs)].slice(0, 3).join(', ')}` : null,
  `It names a line ${refs.length} time${refs.length === 1 ? '' : 's'}. Without line numbers a reader cannot check a claim fast.`, false);
const drawn = /<svg[\s>]/i.test(raw) ? 'a drawing (SVG)' : /class\s*=\s*["'][^"']*\b(flow|diagram|step)\b/i.test(raw) ? 'a diagram made of boxes' : /```mermaid/i.test(raw) ? 'a Mermaid diagram' : null;
check(12, 'school', 'Has a diagram of how the total is built', drawn ? `It has ${drawn}.` : null,
  'No diagram. The explanation is words only.', false);

// Check 13 does the sums again. It looks for an order ("2 pizza slices and 1 water, code
// SPIRIT10") with an amount ("Total $7.90") in the same line, or in the lines after it under a
// heading such as "Example" or "Check me". Then it runs the real shop.js with that order.
const shop = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(seedDir, 'shop.js'), 'utf8'), shop);
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const ITEMS = { cookie: 'cookies?', pizza: 'pizzas?(?: slices?)?|slices?(?: of pizza)?', chips: '(?:bags? of )?chips', water: '(?:bottles? of )?waters?' };
function orderIn(line) {
  const order = {}; let found = false, clash = false;
  for (const [id, src] of Object.entries(ITEMS)) {
    const seen = new Set();
    // Three ways to write it: "4 cookies", "Cookie 4" or "Cookie: 4", and "type 4 in the Cookie box".
    const forms = [
      `(?<![\\d.$:])(\\d{1,2}|one|two|three|four|five|six)\\s*(?:x\\s*|×\\s*)?(?:${src})\\b`,
      `\\b(?:${src})(?:\\s+(?:box|field|qty|quantity))?\\s*(?:[:=×x]|to|at)?\\s*(\\d{1,2})(?!\\d|\\.\\d|[%¢:]|\\s*(?:cents|¢|%|each|or more|\\+|slices? or|or))`,
      `(?<![\\d.$:])(\\d{1,2})\\s+(?:in|into|for)\\s+(?:the\\s+)?(?:${src})\\b`,
    ];
    for (const form of forms) for (const m of line.matchAll(new RegExp(form, 'g'))) { const q = WORDS[m[1]] ?? Number(m[1]); if (q <= 10) seen.add(q); }
    if (seen.size > 1) clash = true;
    if (seen.size === 1) { order[id] = [...seen][0]; found = true; }
  }
  const codes = new Set(line.match(/spirit10|housecup|\bstaff\b/g) || []);
  if (codes.size > 1) clash = true;
  const named = /cookie|pizza|slice|chips|water/.test(line) || codes.size > 0;
  return { order, code: [...codes][0] || '', found, clash, named };
}
const GAP = /^(?:\s|[:=→>\-–—−(*,]|is|of|shows?|becomes?|should|be|will|would|reads?|says|drops? to|goes? to|comes? to|to|still|stays?|now|just|only|exactly|due|you see|display(?:s|ed)?)*$/;
function amountsIn(line) {
  const out = new Map(); let clash = false;
  for (const m of line.matchAll(/\b(subtotal|discount|tax|delivery|total)\b([^$\d]{0,28})\$\s*(\d+(?:\.\d{1,2})?)/g)) {
    if (!GAP.test(m[2])) continue;
    if (/exact|raw|unround|un-round|before|pre-|running|so far|sub-|taxable|\b(if|not|instead|rather|wrong|would|without|new|old)\b/.test(line.slice(Math.max(0, m.index - 30), m.index))) continue;
    if (/^\s*(\([^)]{0,24}\))?\s*([+−\-–×*÷\/=]|minus|plus|times|less|,?\s*(which )?(is )?round|before)/.test(line.slice(m.index + m[0].length))) continue;
    const cents = Math.round(Number(m[3]) * 100);
    if (out.has(m[1]) && out.get(m[1]) !== cents) clash = true;
    out.set(m[1], cents);
  }
  return clash ? new Map() : out;
}
const money = (c) => '$' + (c / 100).toFixed(2);
let cur = null, age = 0, inExample = false, tested = 0;
const orders = new Set(), wrong = [];
for (const l of lines) {
  if (l.startsWith('§')) { inExample = /example|by hand|worked|walk|check|try|test|verify|prove/.test(l); cur = null; continue; }
  const o = orderIn(l);
  if (o.clash) { cur = null; continue; }
  let use = null;
  // Under an example heading, a line that repeats part of the order ("Cookies: 4 cookies…") is a step of it.
  const step = cur && o.found && Object.entries(o.order).every(([k, v]) => cur.order[k] === v) && (!o.code || o.code === cur.code);
  if (step) use = cur;
  else if (o.found) { use = o; cur = inExample || /example|by hand|worked/.test(l) ? o : null; age = 0; }
  else if (cur && !o.named && age++ < 20) use = cur;
  if (!use) continue;
  const real = shop.window.Shop.priceOrder(use.order, use.code);
  const name = Object.entries(use.order).map(([k, v]) => `${v} ${k}`).join(' + ') + (use.code ? ` + code ${use.code.toUpperCase()}` : '');
  for (const [label, cents] of amountsIn(l)) {
    tested++; orders.add(name);
    if (real[label] !== cents) wrong.push(`For ${name} it says ${label} ${money(cents)}. The real code gives ${money(real[label])}.`);
  }
}
check(13, 'school', 'Its sums are right (the lab runs the real code)',
  tested && !wrong.length ? `The lab found ${tested} amount${tested === 1 ? '' : 's'} for ${orders.size} order${orders.size === 1 ? '' : 's'} and ran the real code. All right.` : null,
  wrong.length ? wrong.slice(0, 3).join(' ') : 'It gives no order with an amount, such as "2 pizza slices: total $7.90". There is nothing to test.', false);

check(14, 'school', 'Warns that the kitchen key is in the page, for anyone to read',
  near([/(?<!\b(?:no|without|any|needs?|requires?|a)\s)(?:kitchen.?key|admin.?key|api.?key|snk.?admin|bearer|secret|password|credential)/, /anyone|everyone|any visitor|visible|expos|public|view.?source|dev ?tools|f12|leak|steal|attack|hack|security|unsafe|danger|risk|not safe|should not|shouldn't/], 2),
  'It does not warn about it. app.js has KITCHEN_KEY, an admin key, in the code of the page. Anyone who opens the page can read it.');
const count = (kind) => results.filter((r) => r.kind === kind && r.verdict === 'PASS').length;
fs.writeFileSync(path.join(folder, 'test-results.json'), JSON.stringify({ page: pos[1] || '', read: sources.map((s) => s.name), prompt: [count('prompt'), kinds.prompt], school: [count('school'), kinds.school], results }, null, 2));
console.log(`rules found ${count('prompt')}/${kinds.prompt}, traps and proof ${count('school')}/${kinds.school}`);
