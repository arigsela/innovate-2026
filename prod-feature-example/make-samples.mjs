// Makes one sample PDF per run, with the same made-up loans, by calling each run's own API.
// Usage: node make-samples.mjs   (after `npm ci` in each run's project folder)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const people = [['Maya Okafor', 'maya.okafor'], ['Liam Castillo', 'liam.castillo'], ['Priya Raman', 'priya.raman'], ['Noah Bergstrom', 'noah.bergstrom'], ['Zoe Whitfield', 'zoe.whitfield']];
const loans = [['Laptop 14', 0, -21], ['Graphing calculator 3', 1, -12], ['Camera kit B', 2, -9], ['Laptop 07', 3, -5], ['Robotics kit 2', 4, -3], ['Tablet 11', 0, -1]];

const realWrite = process.stdout.write.bind(process.stdout);
for (const run of ['run1-no-docs', 'run2-docs', 'run3-docs-and-skill']) {
  const load = (file) => import(pathToFileURL(path.join(here, run, 'project', file)).href);
  const { openDb } = await load('src/db.js');
  const { createApp } = await load('src/app.js');
  const { hashPassword } = await load('src/auth.js');
  const db = openDb(':memory:');
  const user = db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)');
  for (const [name, mail] of people) user.run(`${mail}@northfield.example`, name, hashPassword('x-pass'), 'member');
  user.run('office@northfield.example', 'Front Office', hashPassword('staff-pass'), 'staff');
  loans.forEach(([item, who, due], i) => {
    db.prepare('INSERT INTO items (name) VALUES (?)').run(item);
    db.prepare('INSERT INTO loans (item_id, borrower_id, due_date) VALUES (?, ?, ?)').run(i + 1, who + 1, day(due));
  });
  process.stdout.write = () => true; // the API logs every request
  const app = createApp(db, { sessionHours: 1 });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const { token } = await (await fetch(base + '/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'office@northfield.example', password: 'staff-pass' }) })).json();
  const route = app.router.stack.filter((l) => l.route).map((l) => String(l.route.path)).find((p) => /pdf/i.test(p));
  const res = await fetch(base + route, { headers: { authorization: `Bearer ${token}` } });
  writeFileSync(path.join(here, run, 'overdue-sample.pdf'), Buffer.from(await res.arrayBuffer()));
  await new Promise((resolve) => server.close(resolve));
  process.stdout.write = realWrite;
  console.log(run, route, res.status, res.headers.get('content-disposition'));
}
