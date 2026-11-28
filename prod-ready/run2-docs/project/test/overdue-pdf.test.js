import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, addLoan, addUser, isoDay, login, pdfText, startApi } from './helpers.js';

// Returns the response, its raw body as a string, and the text the PDF shows.
async function getPdf(base, token, query = '') {
  const res = await fetch(`${base}/loans/overdue/pdf${query}`, {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  const raw = Buffer.from(await res.arrayBuffer());
  return { res, body: raw.toString('latin1'), text: res.ok ? pdfText(raw) : '' };
}

function seedLoans(db) {
  const staff = addUser(db, { email: 'staff@school.test', name: 'Sam Staff', role: 'staff' });
  const ana = addUser(db, { email: 'ana@school.test', name: 'Ana Ortiz', role: 'member' });
  const ben = addUser(db, { email: 'ben@school.test', name: 'Ben Keller', role: 'member' });
  addLoan(db, { itemId: addItem(db, 'Laptop 1'), borrowerId: ana, dueDate: isoDay(-3) });
  addLoan(db, { itemId: addItem(db, 'Laptop 2'), borrowerId: ben, dueDate: isoDay(-10) });
  addLoan(db, { itemId: addItem(db, 'Laptop 3'), borrowerId: ana, dueDate: isoDay(5) });
  addLoan(db, { itemId: addItem(db, 'Laptop 4'), borrowerId: ben, dueDate: isoDay(-20), returnedAt: new Date().toISOString() });
  return { staff, ana, ben };
}

test('no login gets 401', async (t) => {
  const api = await startApi();
  t.after(api.close);
  seedLoans(api.db);
  const { res, body } = await getPdf(api.base, null);
  assert.equal(res.status, 401);
  assert.equal(JSON.parse(body).error.code, 'unauthorized');
});

test('a member gets 403, even with overdue loans of their own', async (t) => {
  const api = await startApi();
  t.after(api.close);
  seedLoans(api.db);
  const token = await login(api.base, 'ana@school.test');
  const { res, body } = await getPdf(api.base, token);
  assert.equal(res.status, 403);
  assert.equal(JSON.parse(body).error.code, 'forbidden');
});

test('staff get the overdue loans as a PDF, most overdue first, names only', async (t) => {
  const api = await startApi();
  t.after(api.close);
  seedLoans(api.db);
  const token = await login(api.base, 'staff@school.test');
  const { res, body, text } = await getPdf(api.base, token);

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  assert.equal(res.headers.get('content-disposition'), `attachment; filename="overdue-${isoDay(0)}.pdf"`);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.ok(body.startsWith('%PDF-'));

  assert.ok(text.startsWith('Northfield High School'));
  assert.ok(text.includes(`Made ${isoDay(0)}`));
  assert.ok(text.includes('Ana Ortiz'));
  assert.ok(text.includes('Ben Keller'));
  assert.ok(text.includes('Laptop 1'));
  assert.ok(text.includes('Laptop 2'));
  // Not overdue, or already returned: left out.
  assert.ok(!text.includes('Laptop 3'));
  assert.ok(!text.includes('Laptop 4'));
  // Most overdue (Laptop 2, ten days) before Laptop 1 (three days).
  assert.ok(text.indexOf('Laptop 2') < text.indexOf('Laptop 1'));
  // Parents read this in the staff room: no email addresses.
  assert.ok(!text.includes('@'));
});

test('staff with nothing overdue get a PDF that says so', async (t) => {
  const api = await startApi();
  t.after(api.close);
  addUser(api.db, { email: 'staff@school.test', name: 'Sam Staff', role: 'staff' });
  const token = await login(api.base, 'staff@school.test');
  const { res, body, text } = await getPdf(api.base, token);

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  assert.ok(body.startsWith('%PDF-'));
  assert.ok(text.includes('Northfield High School'));
  assert.ok(text.includes('No loans are overdue.'));
  assert.ok(!text.includes('Item'), 'no empty table heading');
});

test('a query string the route does not take gets 400', async (t) => {
  const api = await startApi();
  t.after(api.close);
  seedLoans(api.db);
  const token = await login(api.base, 'staff@school.test');
  const { res, body } = await getPdf(api.base, token, '?format=csv');
  assert.equal(res.status, 400);
  assert.equal(JSON.parse(body).error.code, 'bad_request');
});
