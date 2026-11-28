import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApi } from './helpers.js';

let api, member, staff;
const future = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

before(async () => {
  api = await startTestApi();
  member = await api.loginAs('member');
  staff = await api.loginAs('staff');
});
after(() => api.stop());

test('a wrong password is refused', async () => {
  const res = await api.call('POST', '/login', { body: { email: 'member@example.test', password: 'nope' } });
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, 'unauthorized');
});

test('every route needs a login', async () => {
  for (const [method, path] of [['GET', '/items'], ['POST', '/items'], ['POST', '/loans'], ['GET', '/loans/mine'], ['POST', '/loans/1/return']]) {
    const res = await api.call(method, path, { body: method === 'POST' ? {} : undefined });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('only staff can add an item', async () => {
  const refused = await api.call('POST', '/items', { token: member, body: { name: 'Laptop 1' } });
  assert.equal(refused.status, 403);
  const added = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 1' } });
  assert.equal(added.status, 201);
});

test('an unknown field is refused', async () => {
  const res = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 2', price: 5 } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'bad_request');
});

test('a member borrows and returns an item', async () => {
  const item = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 3' } });
  const loan = await api.call('POST', '/loans', { token: member, body: { itemId: item.body.id, dueDate: future } });
  assert.equal(loan.status, 201);
  const again = await api.call('POST', '/loans', { token: staff, body: { itemId: item.body.id, dueDate: future } });
  assert.equal(again.status, 409);
  const mine = await api.call('GET', '/loans/mine', { token: member });
  assert.equal(mine.body.loans.length, 1);
  const back = await api.call('POST', `/loans/${loan.body.id}/return`, { token: member });
  assert.equal(back.status, 200);
  const twice = await api.call('POST', `/loans/${loan.body.id}/return`, { token: member });
  assert.equal(twice.status, 409);
});

test('a member cannot return someone else\'s loan', async () => {
  const item = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 4' } });
  const loan = await api.call('POST', '/loans', { token: staff, body: { itemId: item.body.id, dueDate: future } });
  const res = await api.call('POST', `/loans/${loan.body.id}/return`, { token: member });
  assert.equal(res.status, 404);
});

test('staff see overdue loans, members do not', async () => {
  const item = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 6' } });
  api.db.prepare('INSERT INTO loans (item_id, borrower_id, due_date) VALUES (?, 1, ?)').run(item.body.id, '2020-01-01');
  const refused = await api.call('GET', '/loans/overdue', { token: member });
  assert.equal(refused.status, 403);
  const list = await api.call('GET', '/loans/overdue', { token: staff });
  assert.equal(list.status, 200);
  assert.ok(list.body.loans.some((l) => l.itemName === 'Laptop 6' && l.borrowerName === 'Morgan Member'));
});

test('a bad due date is refused', async () => {
  const item = await api.call('POST', '/items', { token: staff, body: { name: 'Laptop 5' } });
  for (const dueDate of ['tomorrow', '2020-01-01', 20260131]) {
    const res = await api.call('POST', '/loans', { token: member, body: { itemId: item.body.id, dueDate } });
    assert.equal(res.status, 400, String(dueDate));
  }
});
