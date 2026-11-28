# What the school needs from Loaner API

## Reports for the front office

The front office prints reports and puts them on a notice board in the staff room.

- A report is one PDF, A4, portrait.
- The first line of every report is `Northfield High School`, then the report's title and
  the date it was made.
- A printed report shows names, never email addresses. Parents visit the staff room.
- An overdue report lists, for each loan: the item, the borrower's name, the due date and
  the number of days overdue. The most overdue loan comes first.
- When there is nothing to report, the PDF says so in one line. An empty page looks like
  a mistake.
- The file is named after the report and the date, such as `overdue-2026-11-27.pdf`.
- A report must not be stored by a browser or a proxy: send `Cache-Control: no-store`.

## Who may do what

- Only staff see other people's loans.
- Members see their own loans only.
