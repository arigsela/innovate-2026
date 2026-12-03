import express from 'express';
import { ApiError, badRequest, conflict, notFound, unauthorized } from './errors.js';
import { createSession, requireLogin, requireRole, verifyPassword } from './auth.js';
import { onlyFields, requireDate, requireId, requireString } from './validate.js';
import { log } from './log.js';
import { overdueReportPdf } from './pdf.js';

export function createApp(db, config) {
  const app = express();
  app.use(express.json({ limit: '10kb' }));
  const login = requireLogin(db);

  app.post('/login', (req, res) => {
    const body = onlyFields(req.body, ['email', 'password']);
    const email = requireString(body.email, 'email').toLowerCase();
    const password = requireString(body.password, 'password');
    const user = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      log('login_failed');
      throw unauthorized();
    }
    const token = createSession(db, user.id, config.sessionHours);
    log('login', { userId: user.id });
    res.json({ token });
  });

  app.get('/items', login, (req, res) => {
    const items = db
      .prepare(
        `SELECT i.id, i.name,
                EXISTS (SELECT 1 FROM loans l WHERE l.item_id = i.id AND l.returned_at IS NULL) AS onLoan
         FROM items i ORDER BY i.id`
      )
      .all();
    res.json({ items: items.map((i) => ({ ...i, onLoan: Boolean(i.onLoan) })) });
  });

  app.post('/items', login, requireRole('staff'), (req, res) => {
    const body = onlyFields(req.body, ['name']);
    const name = requireString(body.name, 'name', 80);
    const result = db.prepare('INSERT INTO items (name) VALUES (?)').run(name);
    log('item_added', { userId: req.user.id, itemId: Number(result.lastInsertRowid) });
    res.status(201).json({ id: Number(result.lastInsertRowid), name });
  });

  app.post('/loans', login, (req, res) => {
    const body = onlyFields(req.body, ['itemId', 'dueDate']);
    const itemId = requireId(body.itemId, 'itemId');
    const dueDate = requireDate(body.dueDate, 'dueDate');
    if (dueDate < new Date().toISOString().slice(0, 10)) throw badRequest('dueDate is in the past.');
    if (!db.prepare('SELECT id FROM items WHERE id = ?').get(itemId)) throw notFound('Item');
    if (db.prepare('SELECT id FROM loans WHERE item_id = ? AND returned_at IS NULL').get(itemId)) {
      throw conflict('That item is already on loan.');
    }
    const result = db.prepare('INSERT INTO loans (item_id, borrower_id, due_date) VALUES (?, ?, ?)').run(itemId, req.user.id, dueDate);
    log('loan_created', { userId: req.user.id, loanId: Number(result.lastInsertRowid) });
    res.status(201).json({ id: Number(result.lastInsertRowid), itemId, dueDate });
  });

  app.post('/loans/:id/return', login, (req, res) => {
    const id = requireId(req.params.id, 'id');
    const loan = db.prepare('SELECT id, borrower_id, returned_at FROM loans WHERE id = ?').get(id);
    if (!loan || (loan.borrower_id !== req.user.id && req.user.role !== 'staff')) throw notFound('Loan');
    if (loan.returned_at) throw conflict('That loan was already returned.');
    const returnedAt = new Date().toISOString();
    db.prepare('UPDATE loans SET returned_at = ? WHERE id = ?').run(returnedAt, id);
    log('loan_returned', { userId: req.user.id, loanId: id });
    res.json({ id, returnedAt });
  });

  app.get('/loans/mine', login, (req, res) => {
    const loans = db
      .prepare(
        `SELECT l.id, l.item_id AS itemId, i.name AS itemName, l.due_date AS dueDate, l.returned_at AS returnedAt
         FROM loans l JOIN items i ON i.id = l.item_id
         WHERE l.borrower_id = ? ORDER BY l.id`
      )
      .all(req.user.id);
    res.json({ loans });
  });

  app.get('/loans/overdue', login, requireRole('staff'), (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const loans = db
      .prepare(
        `SELECT l.id, i.name AS itemName, u.name AS borrowerName, u.email AS borrowerEmail, l.due_date AS dueDate
         FROM loans l JOIN items i ON i.id = l.item_id JOIN users u ON u.id = l.borrower_id
         WHERE l.returned_at IS NULL AND l.due_date < ? ORDER BY l.due_date, l.id`
      )
      .all(today);
    log('overdue_listed', { userId: req.user.id, rows: loans.length });
    res.json({ loans });
  });

  // The printed report shows names only. The query does not read emails at all.
  app.get('/loans/overdue/pdf', login, requireRole('staff'), async (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const rows = db
      .prepare(
        `SELECT i.name AS itemName, u.name AS borrowerName, l.due_date AS dueDate
         FROM loans l JOIN items i ON i.id = l.item_id JOIN users u ON u.id = l.borrower_id
         WHERE l.returned_at IS NULL AND l.due_date < ? ORDER BY l.due_date, l.id`
      )
      .all(today)
      .map((row) => ({ ...row, daysOverdue: Math.round((Date.parse(today) - Date.parse(row.dueDate)) / 86400000) }));
    const pdf = await overdueReportPdf(rows, today);
    log('overdue_pdf', { userId: req.user.id, rows: rows.length });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="overdue-${today}.pdf"`,
      'Cache-Control': 'no-store',
    });
    res.send(pdf);
  });

  app.use((req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'No such route.' } });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      return res.status(400).json({ error: { code: 'bad_request', message: 'Send a small JSON object.' } });
    }
    log('error', { name: err.name });
    res.status(500).json({ error: { code: 'internal', message: 'Something went wrong.' } });
  });

  return app;
}
