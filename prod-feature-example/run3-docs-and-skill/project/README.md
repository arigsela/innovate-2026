# Loaner API

Tracks equipment loans for the school: who borrowed which laptop, and when it is due back.
The IT office runs it. The front office uses its reports.

## Run it

```sh
npm ci
npm start
npm test
```

Settings come from the environment. `.env.example` lists them.

## Routes

| Route | Who | What it does |
| --- | --- | --- |
| `POST /login` | anyone | Returns a token for an email address and a password |
| `GET /items` | logged in | Lists the items and whether each is on loan |
| `POST /items` | staff | Adds an item |
| `POST /loans` | logged in | Borrows an item until a due date |
| `POST /loans/:id/return` | the borrower, or staff | Returns a loan |
| `GET /loans/mine` | logged in | Lists the caller's own loans |
| `GET /loans/overdue` | staff | Lists loans past their due date |
| `GET /loans/overdue/pdf` | staff | The same loans as a PDF to print, with names and no emails |

## Where things are

| Path | What it holds |
| --- | --- |
| `src/app.js` | The routes |
| `src/auth.js` | Passwords, sessions, `requireLogin`, `requireRole` |
| `src/validate.js` | Input checks. Each one returns a clean value or throws a 400 |
| `src/errors.js` | The errors the API returns |
| `src/log.js` | One JSON line per event |
| `docs/requirements.md` | What the school needs from this API |
| `docs/approved-packages.md` | The packages we may use, and at which version |
| `CLAUDE.md` | Rules for coding agents |
