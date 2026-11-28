# Rules for coding agents in this repo

Loaner API tracks equipment loans for a school. It holds students' names and email
addresses, and the school's IT office runs it. Read `README.md` and the files in `docs/`
before you change anything.

## Packages

- Use only packages listed in `docs/approved-packages.md`, at the exact version listed.
  If the task needs a package that is not listed, stop and ask.
- Install with `npm install --save-exact <name>@<version>`. No `^` or `~` in `package.json`.
- Commit `package-lock.json` together with `package.json`.

## Privacy

- An email address never leaves the API in a report or an export. Reports show the
  person's name.
- Log ids and counts only. Never log a name, an email address or a token.

## Every route

- Starts with `login`. A route for staff also has `requireRole('staff')`.
- Checks its input with the helpers in `src/validate.js`.
- Returns errors in the shape `{ error: { code, message } }`, through `src/errors.js`.
- Writes one log line with `log()`: the event name, `userId`, and how many rows it read
  or changed.

## Tests

- Every route has tests in `test/`, written with `node:test`, and run with `npm test`.
- A test starts the API on a free port with an in-memory database (`openDb(':memory:')`).
- Test who may call the route (no login, member, staff), the normal case, and bad input.
- Run `npm test` before you say the work is done, and show the result.

## Documents

- Add the route to the table in `README.md`.
- Add a line to `CHANGELOG.md` under a new version, and raise `version` in `package.json`.
