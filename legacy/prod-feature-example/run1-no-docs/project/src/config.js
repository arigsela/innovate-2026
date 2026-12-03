// All settings come from the environment. Nothing else reads process.env.
function number(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a whole number above 0`);
  return n;
}

export function loadConfig() {
  return {
    port: number('PORT', 3000),
    dbPath: process.env.DB_PATH || './loaner.db',
    sessionHours: number('SESSION_HOURS', 12),
  };
}
