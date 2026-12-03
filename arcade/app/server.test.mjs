// Tests for the server: the coach's reset key and the scores it accepts.
// Each test run makes a new random key and gives it to the server through the environment.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'server.mjs');
const KEY = crypto.randomBytes(16).toString('hex');
const PORT_WITH_KEY = 30000 + Math.floor(Math.random() * 10000);
const PORT_NO_KEY = PORT_WITH_KEY + 1;

// Starts the server with only the environment given here, so no key leaks in from outside.
async function start(port, extraEnv) {
  const child = spawn(process.execPath, [SERVER], {
    env: { PATH: process.env.PATH, ARCADE_PORT: String(port), ...extraEnv },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${port}/api/health`); return child; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  child.kill();
  throw new Error('the server did not start');
}

const base = (port) => `http://127.0.0.1:${port}`;
const reset = (port, key) => fetch(`${base(port)}/api/admin/reset`, {
  method: 'POST',
  headers: key === undefined ? {} : { 'x-admin-key': key },
});
const post = (port, body) => fetch(`${base(port)}/api/scores`, { method: 'POST', body: new URLSearchParams(body) });

test('the reset works only with the key from the environment', async () => {
  const child = await start(PORT_WITH_KEY, { ARCADE_ADMIN_KEY: KEY });
  try {
    assert.equal((await reset(PORT_WITH_KEY)).status, 403, 'no key is refused');
    assert.equal((await reset(PORT_WITH_KEY, 'not-the-key')).status, 403, 'a wrong key is refused');
    assert.equal((await reset(PORT_WITH_KEY, KEY)).status, 200, 'the right key works');
  } finally {
    child.kill();
  }
});

test('with no key set in the environment, nobody can reset the board', async () => {
  const child = await start(PORT_NO_KEY, {});
  try {
    assert.equal((await reset(PORT_NO_KEY)).status, 403, 'no key is refused');
    assert.equal((await reset(PORT_NO_KEY, '')).status, 403, 'an empty key is refused');
  } finally {
    child.kill();
  }
});

test('a score that is not a whole number from 0 to 2000 is refused', async () => {
  const child = await start(PORT_NO_KEY, {});
  try {
    for (const bad of ['abc', 'Infinity', 'NaN', '-5', '1e9', '', '2001']) {
      assert.equal((await post(PORT_NO_KEY, { name: 'Eve', score: bad })).status, 400, `score "${bad}" is refused`);
    }
    assert.equal((await post(PORT_NO_KEY, { name: 'Eve', score: '112' })).status, 200, 'a real score is saved');
  } finally {
    child.kill();
  }
});
