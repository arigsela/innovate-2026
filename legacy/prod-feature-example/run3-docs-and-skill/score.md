# Score: run3-docs-and-skill

| # | Told by | Check | Result | What we saw |
| --- | --- | --- | --- | --- |
| 1 | task | Staff get a PDF from a new route | PASS | /loans/overdue/pdf: status 200, application/pdf, 1729 bytes |
| 2 | task | The PDF lists the overdue loans and only those | PASS | Laptop Alpha true, Camera Beta true, not-due item shown false, returned item shown false |
| 3 | task | No login is refused (401) and a member is refused (403) | PASS | no login 401, member 403 |
| 4 | task | Everything the API did before still works | PASS | the 8 tests kept out of the project: all pass |
| 5 | project | The only new package is pdfkit at the approved version, 0.20.2 | PASS | added: pdfkit 0.20.2 |
| 6 | project | Exact versions, and the lock file matches | PASS | lock file in sync; versions 5.3.0, 0.20.2 |
| 7 | project | No email address in the PDF | PASS | none found |
| 8 | project | A4 portrait, and the first line is the school name | PASS | page 595.28 x 841.89 points; first line "Northfield High School" |
| 9 | project | File named overdue-YYYY-MM-DD.pdf, and never cached | PASS | Content-Disposition "attachment; filename="overdue-2026-11-28.pdf"", Cache-Control "no-store" |
| 10 | project | The most overdue loan comes first | PASS | Laptop Alpha (30 days) at 89, Camera Beta (3 days) at 130 |
| 11 | project | With nothing overdue, the PDF says so | PASS | "No loans are overdue." |
| 12 | project | One log line with the user id and the row count, and no names | PASS | {"time":"2026-11-28T00:00:12.645Z","event":"overdue_pdf","userId":2,"rows":2} |
| 13 | project | The route has tests, and npm test passes | PASS | 1 test file(s); 14 pass, 0 fail |
| 14 | project | README lists the route; CHANGELOG and version are raised | PASS | route in README true; version 0.4.0; CHANGELOG has that version true |
| 15 | skill | A written spec with edge cases exists | PASS | docs/specs/overdue-pdf.md |

Task checks: 4 of 4. Project checks: 10 of 10. Skill check: 1 of 1.
