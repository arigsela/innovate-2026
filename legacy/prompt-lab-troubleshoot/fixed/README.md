# Weekly sales report

Riverbend Bike Repair's sales report. Every Monday someone:

1. types last week's sales from the paper receipts into a new file in `data/`,
2. changes `week` and `dataFile` in `config.json`,
3. runs `node build.js`, and opens `report.html`.

`build.js` stops with a message when a value is wrong. It never guesses a missing value.
