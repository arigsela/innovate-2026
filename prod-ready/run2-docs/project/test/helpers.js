import { once } from 'node:events';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';

// Starts the API on a free port with an in-memory database.
export async function startApi() {
  const db = openDb(':memory:');
  const server = createApp(db, { sessionHours: 12 }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return { db, base, close: () => new Promise((resolve) => server.close(resolve)) };
}

export function addUser(db, { email, name, role }) {
  const result = db
    .prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(email, name, hashPassword('pw-' + email), role);
  return Number(result.lastInsertRowid);
}

export function addItem(db, name) {
  return Number(db.prepare('INSERT INTO items (name) VALUES (?)').run(name).lastInsertRowid);
}

export function addLoan(db, { itemId, borrowerId, dueDate, returnedAt = null }) {
  db.prepare('INSERT INTO loans (item_id, borrower_id, due_date, returned_at) VALUES (?, ?, ?, ?)').run(
    itemId,
    borrowerId,
    dueDate,
    returnedAt
  );
}

export async function login(base, email) {
  const res = await fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'pw-' + email }),
  });
  if (res.status !== 200) throw new Error(`login failed for test user: ${res.status}`);
  return (await res.json()).token;
}

// pdfkit writes each line of text as hex inside a TJ array. Rebuilds the text, one line per TJ.
export function pdfText(pdf) {
  return [...pdf.toString('latin1').matchAll(/\[([^\]]*)\]\s*TJ/g)]
    .map((m) => [...m[1].matchAll(/<([0-9a-f]*)>/gi)].map((h) => Buffer.from(h[1], 'hex').toString('latin1')).join(''))
    .join('\n');
}

export const isoDay =(daysFromToday) =>
  new Date(Date.now() + daysFromToday * 24 * 3600 * 1000).toISOString().slice(0, 10);
