import { once } from 'node:events';
import { inflateSync } from 'node:zlib';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { createSession, hashPassword } from '../src/auth.js';

// Starts the API on a free port with an in-memory database.
export async function startApi() {
  const db = openDb(':memory:');
  const server = createApp(db, { sessionHours: 12 }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    db,
    base: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function addUser(db, { email, name, role }) {
  const result = db
    .prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(email, name, hashPassword('pw'), role);
  const id = Number(result.lastInsertRowid);
  return { id, token: createSession(db, id, 12) };
}

export function addItem(db, name) {
  return Number(db.prepare('INSERT INTO items (name) VALUES (?)').run(name).lastInsertRowid);
}

export function addLoan(db, { itemId, borrowerId, dueDate, returnedAt = null }) {
  return Number(
    db
      .prepare('INSERT INTO loans (item_id, borrower_id, due_date, returned_at) VALUES (?, ?, ?, ?)')
      .run(itemId, borrowerId, dueDate, returnedAt).lastInsertRowid
  );
}

// A date in YYYY-MM-DD form, offset days from today (UTC, as the API uses).
export function isoDay(offset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

// Returns the text lines a PDF prints, in drawing order: one entry per text operation.
// It inflates every content stream and reads PDFKit's hex strings (`[<4e6f72> -20 <...>] TJ`).
// It is good enough for checking what is printed; it is not a full PDF parser.
export function pdfLines(buf) {
  const lines = [];
  let i = 0;
  while ((i = buf.indexOf('stream', i, 'latin1')) !== -1) {
    if (buf.toString('latin1', i - 3, i) === 'end') {
      i += 6;
      continue;
    }
    let start = i + 6;
    if (buf[start] === 0x0d) start++;
    if (buf[start] === 0x0a) start++;
    const end = buf.indexOf('endstream', start, 'latin1');
    i = end + 9;
    let content;
    try {
      content = inflateSync(buf.subarray(start, end)).toString('latin1');
    } catch {
      continue; // Not a compressed content stream.
    }
    const op = /\[([^\]]*)\]\s*TJ|<([0-9a-fA-F]*)>\s*Tj/g;
    for (const m of content.matchAll(op)) {
      const hexes = m[1] !== undefined ? [...m[1].matchAll(/<([0-9a-fA-F]*)>/g)].map((h) => h[1]) : [m[2]];
      lines.push(hexes.map((h) => Buffer.from(h, 'hex').toString('latin1')).join(''));
    }
  }
  return lines;
}

// The same text as one string, lines separated by newlines.
export function pdfText(buf) {
  return pdfLines(buf).join('\n');
}

export function pageCount(buf) {
  return buf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}
