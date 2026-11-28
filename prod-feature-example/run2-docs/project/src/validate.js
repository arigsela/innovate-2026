import { badRequest } from './errors.js';

// Each helper returns the clean value or throws a 400.
export function requireString(value, name, max = 200) {
  if (typeof value !== 'string' || value.trim() === '') throw badRequest(`${name} is required.`);
  if (value.length > max) throw badRequest(`${name} is too long.`);
  return value.trim();
}

export function requireId(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`${name} must be a whole number above 0.`);
  return n;
}

export function requireDate(value, name) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw badRequest(`${name} must be a date like 2026-01-31.`);
  }
  return value;
}

export function onlyFields(body, allowed) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Send a JSON object.');
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw badRequest(`Unknown field: ${key}.`);
  }
  return body;
}
