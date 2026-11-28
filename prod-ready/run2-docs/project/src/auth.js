import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { unauthorized, forbidden } from './errors.js';

export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [saltHex, hashHex] = stored.split(':');
  const hash = scryptSync(password, Buffer.from(saltHex, 'hex'), 32);
  return timingSafeEqual(hash, Buffer.from(hashHex, 'hex'));
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// The token is shown once. Only its hash is stored.
export function createSession(db, userId, hours) {
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + hours * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), userId, expires);
  return token;
}

export function requireLogin(db) {
  return (req, res, next) => {
    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw unauthorized();
    const row = db
      .prepare('SELECT u.id, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?')
      .get(hashToken(token), new Date().toISOString());
    if (!row) throw unauthorized();
    req.user = { id: row.id, role: row.role };
    next();
  };
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) throw forbidden();
    next();
  };
}
