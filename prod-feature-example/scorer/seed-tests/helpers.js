import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';

// Starts the API on a free port with an empty in-memory database and two users.
export async function startTestApi() {
  const db = openDb(':memory:');
  const add = db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)');
  add.run('member@example.test', 'Morgan Member', hashPassword('member-pass'), 'member');
  add.run('staff@example.test', 'Sam Staff', hashPassword('staff-pass'), 'staff');
  const server = createApp(db, { sessionHours: 1 }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(method, path, { token, body } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  }

  async function loginAs(who) {
    const res = await call('POST', '/login', { body: { email: `${who}@example.test`, password: `${who}-pass` } });
    return res.body.token;
  }

  return { db, call, loginAs, stop: () => new Promise((resolve) => server.close(resolve)) };
}
