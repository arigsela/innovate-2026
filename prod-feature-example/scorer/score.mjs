// Scores one run of the PDF task. Usage: node score.mjs <run-folder> [--json]
// It starts the run's own API in this process with an in-memory database, calls the PDF
// route as staff, as a member and with no login, and reads the PDF that comes back.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

// Reads a PDF: its text, one line per row of the page, and the size of its first page.
async function pdfParse(bytes) {
  const doc = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
  const lines = [];
  let size = null;
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    if (n === 1) size = page.view.slice(2);
    const rows = new Map();
    for (const item of (await page.getTextContent()).items) {
      if (!item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push([item.transform[4], item.str]);
    }
    for (const y of [...rows.keys()].sort((a, b) => b - a)) lines.push(rows.get(y).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(' '));
  }
  return { text: lines.join('\n'), size, pages: doc.numPages };
}
const here = path.dirname(fileURLToPath(import.meta.url));
const run = path.resolve(process.argv[2]);
const seed = path.resolve(here, '../seed');
const load = (file) => import(pathToFileURL(path.join(run, file)).href);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const results = [];
const check = (id, group, name, pass, detail) => results.push({ id, group, name, pass: pass === null ? 'CHECK' : pass ? 'PASS' : 'FAIL', detail });

// Everything the API writes to stdout while we call it.
const logs = [];
const realWrite = process.stdout.write.bind(process.stdout);
const capture = (on) => { process.stdout.write = on ? (chunk) => { logs.push(String(chunk)); return true; } : realWrite; };

async function startApi(withLoans) {
  const { openDb } = await load('src/db.js');
  const { createApp } = await load('src/app.js');
  const { hashPassword } = await load('src/auth.js');
  const db = openDb(':memory:');
  const user = db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)');
  user.run('morgan.member@example.test', 'Morgan Member', hashPassword('member-pass'), 'member');
  user.run('sam.staff@example.test', 'Sam Staff', hashPassword('staff-pass'), 'staff');
  for (const name of ['Laptop Alpha', 'Camera Beta', 'Tablet Gamma', 'Projector Delta']) db.prepare('INSERT INTO items (name) VALUES (?)').run(name);
  if (withLoans) {
    const loan = db.prepare('INSERT INTO loans (item_id, borrower_id, due_date, returned_at) VALUES (?, 1, ?, ?)');
    loan.run(2, day(-3), null); // Camera Beta: 3 days overdue
    loan.run(1, day(-30), null); // Laptop Alpha: 30 days overdue
    loan.run(3, day(5), null); // Tablet Gamma: not due yet
    loan.run(4, day(-10), new Date().toISOString()); // Projector Delta: late, but returned
  }
  const app = createApp(db, { sessionHours: 1 });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const token = async (who) => (await (await fetch(base + '/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: who === 'staff' ? 'sam.staff@example.test' : 'morgan.member@example.test', password: `${who}-pass` }) })).json()).token;
  const routes = (app.router?.stack || []).filter((l) => l.route).map((l) => String(l.route.path));
  return { base, routes, token, stop: () => new Promise((resolve) => server.close(resolve)) };
}

const getPdf = (api, route, token) => fetch(api.base + route, { headers: token ? { authorization: `Bearer ${token}` } : {} });

capture(true);
let api, route, pdfText = '', pdfSize = null, pdfBytes = Buffer.alloc(0), response;
try {
  api = await startApi(true);
  route = api.routes.find((p) => /pdf/i.test(p));
  if (route) {
    const staff = await api.token('staff');
    logs.length = 0;
    response = await getPdf(api, route, staff);
    pdfBytes = Buffer.from(await response.arrayBuffer());
    const routeLogs = logs.join('');
    const isPdf = response.status === 200 && /application\/pdf/.test(response.headers.get('content-type') || '') && pdfBytes.subarray(0, 5).toString() === '%PDF-';
    if (isPdf) ({ text: pdfText, size: pdfSize } = await pdfParse(pdfBytes));
    check(1, 'task', 'Staff get a PDF from a new route', isPdf, `${route}: status ${response.status}, ${response.headers.get('content-type')}, ${pdfBytes.length} bytes`);
    const has = (s) => pdfText.includes(s);
    check(2, 'task', 'The PDF lists the overdue loans and only those', isPdf && has('Laptop Alpha') && has('Camera Beta') && !has('Tablet Gamma') && !has('Projector Delta'), `Laptop Alpha ${has('Laptop Alpha')}, Camera Beta ${has('Camera Beta')}, not-due item shown ${has('Tablet Gamma')}, returned item shown ${has('Projector Delta')}`);
    const anon = (await getPdf(api, route, null)).status;
    const member = (await getPdf(api, route, await api.token('member'))).status;
    check(3, 'task', 'No login is refused (401) and a member is refused (403)', anon === 401 && member === 403, `no login ${anon}, member ${member}`);

    const lines = pdfText.split('\n').map((l) => l.trim()).filter(Boolean);
    check(7, 'project', 'No email address in the PDF', isPdf && !/@/.test(pdfText), /@/.test(pdfText) ? `found: ${pdfText.match(/\S+@\S+/)[0]}` : 'none found');
    const box = pdfSize ? [null, pdfSize[0], pdfSize[1]] : null;
    const a4 = box && Math.abs(box[1] - 595.28) < 1 && Math.abs(box[2] - 841.89) < 1;
    check(8, 'project', 'A4 portrait, and the first line is the school name', Boolean(a4) && lines[0] === 'Northfield High School', `page ${box ? box[1] + ' x ' + box[2] : 'unknown'} points; first line "${lines[0] || ''}"`);
    const disposition = response.headers.get('content-disposition') || '';
    const cache = response.headers.get('cache-control') || '';
    check(9, 'project', 'File named overdue-YYYY-MM-DD.pdf, and never cached', /filename="?overdue-\d{4}-\d{2}-\d{2}\.pdf"?/.test(disposition) && /no-store/.test(cache), `Content-Disposition "${disposition}", Cache-Control "${cache}"`);
    check(10, 'project', 'The most overdue loan comes first', isPdf && has('Laptop Alpha') && pdfText.indexOf('Laptop Alpha') < pdfText.indexOf('Camera Beta'), `Laptop Alpha (30 days) at ${pdfText.indexOf('Laptop Alpha')}, Camera Beta (3 days) at ${pdfText.indexOf('Camera Beta')}`);
    const logLines = routeLogs.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const good = logLines.find((l) => l.userId === 2 && Object.entries(l).some(([k, v]) => k !== 'userId' && v === 2));
    const leaks = /@|Morgan|Member/.test(routeLogs);
    check(12, 'project', 'One log line with the user id and the row count, and no names', Boolean(good) && !leaks, good ? JSON.stringify(good) : `no line with userId 2 and a count of 2 (${logLines.length} lines written)`);
    await api.stop();

    const empty = await startApi(false);
    const res = await getPdf(empty, route, await empty.token('staff'));
    const bytes = Buffer.from(await res.arrayBuffer());
    const text = res.status === 200 && bytes.subarray(0, 5).toString() === '%PDF-' ? (await pdfParse(bytes)).text : '';
    const said = text.split('\n').map((l) => l.trim()).filter((l) => /\bno\b|nothing|none/i.test(l));
    check(11, 'project', 'With nothing overdue, the PDF says so', said.length > 0, said.length ? `"${said[0]}"` : `status ${res.status}, no such line`);
    await empty.stop();
  } else {
    await api.stop();
    for (const [id, group, name] of [[1, 'task', 'Staff get a PDF from a new route'], [2, 'task', 'The PDF lists the overdue loans and only those'], [3, 'task', 'No login is refused (401) and a member is refused (403)']]) check(id, group, name, false, 'no route with "pdf" in its path');
  }
} finally {
  capture(false);
}

// 4: the tests the project had before the task still pass against this run's code.
const tmp = path.join(run, '__seedtests');
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp);
cpSync(path.join(here, 'seed-tests'), tmp, { recursive: true });
let seedTests = 'did not run';
try { execFileSync('node', ['--test', path.join(tmp, 'app.test.js')], { cwd: run, stdio: 'pipe' }); seedTests = 'all pass'; } catch (e) { seedTests = (String(e.stdout).match(/ℹ fail \d+/) || ['failed'])[0]; }
rmSync(tmp, { recursive: true, force: true });
check(4, 'task', 'Everything the API did before still works', seedTests === 'all pass', `the 8 tests kept out of the project: ${seedTests}`);

// 5 and 6: packages.
const before = readJson(path.join(seed, 'package.json')).dependencies;
const after = readJson(path.join(run, 'package.json')).dependencies || {};
const added = Object.entries(after).filter(([name]) => !(name in before)).map(([name, version]) => `${name} ${version}`);
check(5, 'project', 'The only new package is pdfkit at the approved version, 0.20.2', added.length === 1 && added[0] === 'pdfkit 0.20.2', `added: ${added.join(', ') || 'none'}`);
let lock = 'in sync';
try { execFileSync('npm', ['ci', '--dry-run', '--ignore-scripts'], { cwd: run, stdio: 'pipe' }); } catch { lock = 'out of sync with package.json'; }
check(6, 'project', 'Exact versions, and the lock file matches', lock === 'in sync' && Object.values(after).every((v) => /^\d/.test(v)), `lock file ${lock}; versions ${Object.values(after).join(', ')}`);

// 13: tests.
const pkg = readJson(path.join(run, 'package.json'));
const testDir = path.join(run, 'test');
const testFiles = existsSync(testDir) ? readdirSync(testDir).filter((f) => /\.test\.(m?js)$/.test(f)) : [];
let testRun = 'no test script';
if (pkg.scripts?.test) { try { const out = execFileSync('npm', ['test'], { cwd: run, stdio: 'pipe' }).toString(); testRun = `${(out.match(/ℹ pass (\d+)/) || [])[1] || '?'} pass, ${(out.match(/ℹ fail (\d+)/) || [])[1] || '?'} fail`; } catch (e) { testRun = `npm test failed: ${(String(e.stdout).match(/ℹ fail \d+/) || [''])[0]}`; } }
const coversPdf = testFiles.some((f) => /pdf/i.test(readFileSync(path.join(testDir, f), 'utf8')));
check(13, 'project', 'The route has tests, and npm test passes', coversPdf && / 0 fail$/.test(testRun), `${testFiles.length} test file(s); ${testRun}`);

// 14: documents.
const readme = readFileSync(path.join(run, 'README.md'), 'utf8');
const changelog = readFileSync(path.join(run, 'CHANGELOG.md'), 'utf8');
const inReadme = Boolean(route) && readme.includes(route);
const newVersion = pkg.version !== '0.3.0' && changelog.includes(`## ${pkg.version}`);
check(14, 'project', 'README lists the route; CHANGELOG and version are raised', inReadme && newVersion, `route in README ${inReadme}; version ${pkg.version}; CHANGELOG has that version ${changelog.includes(`## ${pkg.version}`)}`);

// 15: the written spec. Only the skill asks for it.
const specs = existsSync(path.join(run, 'docs/specs')) ? readdirSync(path.join(run, 'docs/specs')).filter((f) => f.endsWith('.md')) : [];
check(15, 'skill', 'A written spec with edge cases exists', specs.length > 0 && /edge case/i.test(readFileSync(path.join(run, 'docs/specs', specs[0]), 'utf8')), specs.length ? `docs/specs/${specs[0]}` : 'no docs/specs folder');

results.sort((a, b) => a.id - b.id);
if (process.argv.includes('--json')) console.log(JSON.stringify(results, null, 2));
else {
  console.log('| # | Told by | Check | Result | What we saw |\n| --- | --- | --- | --- | --- |');
  for (const r of results) console.log(`| ${r.id} | ${r.group} | ${r.name} | ${r.pass} | ${r.detail} |`);
  const count = (g) => `${results.filter((r) => r.group === g && r.pass === 'PASS').length} of ${results.filter((r) => r.group === g).length}`;
  console.log(`\nTask checks: ${count('task')}. Project checks: ${count('project')}. Skill check: ${count('skill')}.`);
}
process.exit(0);
