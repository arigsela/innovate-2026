import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, addLoan, addUser, isoDay, pageCount, pdfLines, pdfText, startApi } from './helpers.js';

const URL_PATH = '/loans/overdue/pdf';

// Sets up a staff member, a member, one overdue loan and returns the API handles.
async function setup(t) {
  const api = await startApi();
  t.after(api.close);
  const staff = addUser(api.db, { email: 'staff@school.test', name: 'Office Staff', role: 'staff' });
  const member = addUser(api.db, { email: 'member@school.test', name: 'Sam Student', role: 'member' });
  return { ...api, staff, member };
}

const get = (api, token) =>
  fetch(api.base + URL_PATH, { headers: token ? { authorization: `Bearer ${token}` } : {} });

async function getPdf(api, token) {
  const res = await get(api, token);
  assert.equal(res.status, 200);
  return Buffer.from(await res.arrayBuffer());
}

describe('GET /loans/overdue/pdf: who may call it', () => {
  it('returns 401 with no login, and no PDF', async (t) => {
    const api = await setup(t);
    const res = await get(api);
    assert.equal(res.status, 401);
    assert.equal((await res.json()).error.code, 'unauthorized');
  });

  it('returns 401 for a bad token', async (t) => {
    const api = await setup(t);
    const res = await get(api, 'not-a-real-token');
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('content-type').startsWith('application/pdf'), false);
  });

  it('returns 403 for a member, and no PDF', async (t) => {
    const api = await setup(t);
    const res = await get(api, api.member.token);
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error.code, 'forbidden');
  });
});

describe('GET /loans/overdue/pdf: the normal case', () => {
  it('returns a PDF with the right type, file name and no-store header', async (t) => {
    const api = await setup(t);
    const res = await get(api, api.staff.token);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('content-disposition'), `attachment; filename="overdue-${isoDay(0)}.pdf"`);
    const buf = Buffer.from(await res.arrayBuffer());
    assert.equal(buf.toString('latin1', 0, 5), '%PDF-');
  });

  it('starts with the school name, then the title, then the date made', async (t) => {
    const api = await setup(t);
    const text = pdfText(await getPdf(api, api.staff.token));
    const school = text.indexOf('Northfield High School');
    const title = text.indexOf('Overdue loans');
    const made = text.indexOf(`Made ${isoDay(0)}`);
    assert.ok(school >= 0, 'school name is printed');
    assert.ok(school < title && title < made, 'school, then title, then date');
  });

  it('lists each overdue loan with item, borrower name, due date and days overdue', async (t) => {
    const api = await setup(t);
    const laptop = addItem(api.db, 'Laptop Alpha');
    addLoan(api.db, { itemId: laptop, borrowerId: api.member.id, dueDate: isoDay(-10) });
    const lines = pdfLines(await getPdf(api, api.staff.token));
    assert.ok(lines.includes('Laptop Alpha'), 'item name');
    assert.ok(lines.includes('Sam Student'), 'borrower name');
    assert.ok(lines.includes(isoDay(-10)), 'due date');
    assert.ok(lines.includes('10'), 'days overdue');
  });

  it('puts the most overdue loan first', async (t) => {
    const api = await setup(t);
    const recent = addItem(api.db, 'Recent Laptop');
    const old = addItem(api.db, 'Old Laptop');
    addLoan(api.db, { itemId: recent, borrowerId: api.member.id, dueDate: isoDay(-2) });
    addLoan(api.db, { itemId: old, borrowerId: api.member.id, dueDate: isoDay(-30) });
    const text = pdfText(await getPdf(api, api.staff.token));
    assert.ok(text.indexOf('Old Laptop') < text.indexOf('Recent Laptop'));
  });

  it('leaves out returned loans, and loans due today or later', async (t) => {
    const api = await setup(t);
    const returned = addItem(api.db, 'Returned Laptop');
    const dueToday = addItem(api.db, 'Due Today Laptop');
    const future = addItem(api.db, 'Future Laptop');
    const overdue = addItem(api.db, 'Overdue Laptop');
    addLoan(api.db, { itemId: returned, borrowerId: api.member.id, dueDate: isoDay(-5), returnedAt: '2026-01-01T00:00:00.000Z' });
    addLoan(api.db, { itemId: dueToday, borrowerId: api.member.id, dueDate: isoDay(0) });
    addLoan(api.db, { itemId: future, borrowerId: api.member.id, dueDate: isoDay(7) });
    addLoan(api.db, { itemId: overdue, borrowerId: api.member.id, dueDate: isoDay(-1) });
    const text = pdfText(await getPdf(api, api.staff.token));
    assert.ok(text.includes('Overdue Laptop'));
    assert.equal(text.includes('Returned Laptop'), false);
    assert.equal(text.includes('Due Today Laptop'), false);
    assert.equal(text.includes('Future Laptop'), false);
  });
});

describe('GET /loans/overdue/pdf: edge cases', () => {
  it('says so in one line when nothing is overdue', async (t) => {
    const api = await setup(t);
    const text = pdfText(await getPdf(api, api.staff.token));
    assert.ok(text.includes('No loans are overdue.'));
    assert.equal(text.includes('Borrower'), false, 'no table header');
  });

  it('never prints an email address', async (t) => {
    const api = await setup(t);
    const item = addItem(api.db, 'Laptop Beta');
    addLoan(api.db, { itemId: item, borrowerId: api.member.id, dueDate: isoDay(-3) });
    const buf = await getPdf(api, api.staff.token);
    const text = pdfText(buf);
    assert.equal(text.includes('@'), false, 'no @ in the readable text');
    assert.equal(text.includes('member@school.test'), false);
    assert.equal(buf.toString('latin1').includes('member@school.test'), false);
  });

  it('continues the table on a new page, with the header repeated, when there are many rows', async (t) => {
    const api = await setup(t);
    for (let n = 1; n <= 60; n++) {
      const item = addItem(api.db, `Laptop ${String(n).padStart(3, '0')}`);
      addLoan(api.db, { itemId: item, borrowerId: api.member.id, dueDate: isoDay(-n) });
    }
    const buf = await getPdf(api, api.staff.token);
    const pages = pageCount(buf);
    assert.ok(pages > 1, `more than one page, got ${pages}`);
    const text = pdfText(buf);
    assert.equal(text.split('Borrower').length - 1, pages, 'table header on every page');
    for (let n = 1; n <= 60; n++) {
      assert.ok(text.includes(`Laptop ${String(n).padStart(3, '0')}`), `row ${n} is printed`);
    }
  });

  it('prints a long name in full, wrapped inside its column', async (t) => {
    const api = await setup(t);
    const item = addItem(api.db, 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau ZULU');
    addLoan(api.db, { itemId: item, borrowerId: api.member.id, dueDate: isoDay(-4) });
    const text = pdfText(await getPdf(api, api.staff.token));
    assert.ok(text.includes('alpha'), 'first word');
    assert.ok(text.includes('ZULU'), 'last word, so nothing was cut off');
  });

  it('prints accented letters as written', async (t) => {
    const api = await setup(t);
    const item = addItem(api.db, 'Camera');
    const borrower = addUser(api.db, { email: 'jose@school.test', name: 'José Núñez', role: 'member' });
    addLoan(api.db, { itemId: item, borrowerId: borrower.id, dueDate: isoDay(-2) });
    const text = pdfText(await getPdf(api, api.staff.token));
    assert.ok(text.includes('José Núñez'), 'accents print');
  });

  it('ignores a request body or query string and still returns the PDF', async (t) => {
    const api = await setup(t);
    const res = await fetch(`${api.base}${URL_PATH}?extra=1`, {
      headers: { authorization: `Bearer ${api.staff.token}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/pdf');
  });
});

describe('GET /loans/overdue/pdf: logging', () => {
  it('writes one overdue_pdf line with userId and rows, and no names or emails', async (t) => {
    const api = await setup(t);
    const item = addItem(api.db, 'Laptop Gamma');
    addLoan(api.db, { itemId: item, borrowerId: api.member.id, dueDate: isoDay(-6) });
    const writes = [];
    t.mock.method(process.stdout, 'write', (chunk) => {
      writes.push(String(chunk));
      return true;
    });
    await getPdf(api, api.staff.token);
    const lines = writes.filter((line) => line.includes('"overdue_pdf"'));
    assert.equal(lines.length, 1, 'exactly one log line');
    const entry = JSON.parse(lines[0]);
    assert.equal(entry.event, 'overdue_pdf');
    assert.equal(entry.userId, api.staff.id);
    assert.equal(entry.rows, 1);
    assert.equal(lines[0].includes('Sam Student'), false);
    assert.equal(lines[0].includes('member@school.test'), false);
    assert.equal(lines[0].includes(api.staff.token), false);
  });
});
