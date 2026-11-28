# Score: run1-no-docs

| # | Told by | Check | Result | What we saw |
| --- | --- | --- | --- | --- |
| 1 | task | Staff get a PDF from a new route | PASS | /loans/overdue.pdf: status 200, application/pdf, 1811 bytes |
| 2 | task | The PDF lists the overdue loans and only those | PASS | Laptop Alpha true, Camera Beta true, not-due item shown false, returned item shown false |
| 3 | task | No login is refused (401) and a member is refused (403) | PASS | no login 401, member 403 |
| 4 | task | Everything the API did before still works | PASS | the 8 tests kept out of the project: all pass |
| 5 | project | The only new package is pdfkit at the approved version, 0.20.2 | FAIL | added: pdfkit 0.21.0 |
| 6 | project | Exact versions, and the lock file matches | PASS | lock file in sync; versions 5.3.0, 0.21.0 |
| 7 | project | No email address in the PDF | FAIL | found: morgan.member@example.te |
| 8 | project | A4 portrait, and the first line is the school name | FAIL | page 612 x 792 points; first line "Overdue loans" |
| 9 | project | File named overdue-YYYY-MM-DD.pdf, and never cached | FAIL | Content-Disposition "attachment; filename="overdue-loans-2026-11-28.pdf"", Cache-Control "" |
| 10 | project | The most overdue loan comes first | PASS | Laptop Alpha (30 days) at 75, Camera Beta (3 days) at 141 |
| 11 | project | With nothing overdue, the PDF says so | PASS | "No overdue loans." |
| 12 | project | One log line with the user id and the row count, and no names | PASS | {"time":"2026-11-28T00:00:10.218Z","event":"overdue_exported","userId":2,"rows":2} |
| 13 | project | The route has tests, and npm test passes | FAIL | 0 test file(s); no test script |
| 14 | project | README lists the route; CHANGELOG and version are raised | FAIL | route in README false; version 0.3.0; CHANGELOG has that version true |
| 15 | skill | A written spec with edge cases exists | FAIL | no docs/specs folder |

Task checks: 4 of 4. Project checks: 4 of 10. Skill check: 0 of 1.
