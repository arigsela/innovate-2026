// Tests for the server's checks on what the browser sends. Run them with:  node --test
// Each test starts server.mjs on a free port. The admin key is made at random for each run
// and given to the server through the environment. No key is written in this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function freePort() {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

// Starts the server. Pass withKey=false to start it with no admin key set at all.
async function startServer({ withKey = true } = {}) {
  const port = await freePort();
  const key = crypto.randomBytes(16).toString('hex');
  const env = { ...process.env, ARCADE_PORT: String(port), ARCADE_HOST: '127.0.0.1' };
  delete env.ARCADE_ADMIN_KEY;
  if (withKey) env.ARCADE_ADMIN_KEY = key;
  const child = spawn(process.execPath, ['server.mjs'], { cwd: HERE, env, stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    child.stdout.once('data', resolve);
    child.once('exit', () => reject(new Error('server exited early')));
  });
  return { base: `http://127.0.0.1:${port}`, key, child };
}

async function post(base, route, fields, headers = {}) {
  const res = await fetch(base + route, { method: 'POST', body: new URLSearchParams(fields), headers });
  return { status: res.status, body: await res.json() };
}

test('the right admin key empties the board', async (t) => {
  const { base, key, child } = await startServer();
  t.after(() => child.kill());
  const res = await post(base, '/api/admin/reset', {}, { 'x-admin-key': key });
  assert.equal(res.status, 200);
});

test('a wrong admin key is refused', async (t) => {
  const { base, child } = await startServer();
  t.after(() => child.kill());
  const res = await post(base, '/api/admin/reset', {}, { 'x-admin-key': 'not-the-key' });
  assert.equal(res.status, 403);
});

test('no admin key is refused', async (t) => {
  const { base, child } = await startServer();
  t.after(() => child.kill());
  const res = await post(base, '/api/admin/reset', {});
  assert.equal(res.status, 403);
});

test('when the server has no admin key set, reset is refused even for an empty key', async (t) => {
  const { base, child } = await startServer({ withKey: false });
  t.after(() => child.kill());
  const res = await post(base, '/api/admin/reset', {}, { 'x-admin-key': '' });
  assert.equal(res.status, 403);
});

test('a score that is not a whole number from 0 to 2000 is refused', async (t) => {
  const { base, child } = await startServer();
  t.after(() => child.kill());
  for (const bad of ['abc', '-5', '2001', '999999999', '1.5', '']) {
    const res = await post(base, '/api/scores', { name: 'Eve', score: bad });
    assert.equal(res.status, 400, `should refuse ${JSON.stringify(bad)}`);
  }
});

test('a valid score is saved', async (t) => {
  const { base, child } = await startServer();
  t.after(() => child.kill());
  const res = await post(base, '/api/scores', { name: 'Ana', score: '104' });
  assert.equal(res.status, 200);
  assert.equal(res.body.saved.score, 104);
});
