# Spec: overdue loans as a PDF

## Goal

The front office prints the overdue loans list and puts it on the staff-room notice board.
A staff member downloads it from the API and prints it. Parents see the board, so the PDF
shows names only, never email addresses.

## Behaviour

1. `GET /loans/overdue/pdf` returns the overdue loans as one PDF, A4 portrait.
2. Only a logged-in staff member may call it. No login gives 401. A member gives 403.
3. The response has `Content-Type: application/pdf`, `Cache-Control: no-store`, and
   `Content-Disposition: attachment; filename="overdue-YYYY-MM-DD.pdf"` with today's date.
4. The first line of the PDF is `Northfield High School`. Then the title `Overdue loans`,
   then `Made YYYY-MM-DD` with today's date.
5. Each overdue loan is one row: item name, borrower's name, due date, days overdue.
6. The most overdue loan comes first (earliest due date first, then loan id).
7. The rows are the same set as `GET /loans/overdue`: not returned, due date before today.
8. When no loan is overdue, the PDF says `No loans are overdue.` and has no table.
9. The PDF never contains an email address.
10. The route writes one log line: event `overdue_pdf`, `userId`, and `rows`.
11. The route takes no input. A bad or missing token is the only input check.

## Edge cases

- **Nothing to show:** no overdue loans. One line of text, no table header.
- **A lot to show:** more rows than fit on one page. The table continues on the next page
  and its column header repeats there. No row is cut in half or lost.
- **Very long text:** an item or borrower name longer than its column. The text wraps
  inside its column and does not run into the next column.
- **Odd characters:** accented letters such as `José Núñez` print as written.
- **Due today:** a loan due today is not overdue. It is left out, as in the list route.
- **Returned loan:** a loan with a return date is left out, even if its due date passed.
- **Caller not allowed:** a member gets 403 and no PDF. A request without a token gets 401.
- **Email in the database:** the borrower's email never appears in the PDF or the log.

## Acceptance checks

1. No token → 401, JSON error, no PDF. (behaviour 2, edge: caller not allowed)
2. Bad token → 401. (behaviour 11)
3. Member token → 403, JSON error, no PDF. (behaviour 2)
4. Staff token, normal case → 200, `application/pdf`. (behaviour 1, 3)
5. Response headers: `Cache-Control: no-store` and the filename with today's date. (behaviour 3)
6. PDF text begins with `Northfield High School`, then `Overdue loans`, then `Made <today>`. (behaviour 4)
7. Each overdue loan's item, borrower name, due date and days overdue appear. (behaviour 5)
8. The earliest-due loan appears before the later-due loan. (behaviour 6)
9. A returned loan and a loan due today or later do not appear. (behaviour 7, edge: due today, returned)
10. No overdue loans → text `No loans are overdue.` and no `Borrower` header. (behaviour 8, edge: nothing to show)
11. Email addresses do not appear in the PDF text. (behaviour 9, edge: email in the database)
12. Sixty overdue loans → more than one page, and the `Borrower` header on every page. (edge: a lot to show)
13. A long item name is present in full, word by word. (edge: very long text)
14. `José Núñez` prints with its accents. (edge: odd characters)
15. The log has one `overdue_pdf` line with `userId` and `rows`, and no name or email. (behaviour 10)

## Assumptions

- The route is `GET /loans/overdue/pdf`. It sits next to `GET /loans/overdue`, which is unchanged.
- "Today" is the UTC date, as the existing overdue list uses.
- Days overdue is the whole number of days from the due date to today.
- The table column header repeats on every page.
- The PDF uses the standard Helvetica font, which has the Western European letters
  (accents included). Letters from other scripts may not print. Fixing that needs an
  embedded font file, which is not in scope.
- The PDF title in its metadata is `Overdue loans`.
- This is a new feature, so the version goes from 0.3.0 to 0.4.0.
