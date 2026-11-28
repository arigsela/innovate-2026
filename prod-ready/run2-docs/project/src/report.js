import PDFDocument from 'pdfkit';

// The PDF for the front office's notice board. A4 portrait, names only, never email addresses.
const SCHOOL = 'Northfield High School';
const DAY_MS = 24 * 3600 * 1000;
const MARGIN = 50;
const ROW_HEIGHT = 18;
const COLUMNS = [
  { title: 'Item', x: 50, width: 180, align: 'left' },
  { title: 'Borrower', x: 230, width: 180, align: 'left' },
  { title: 'Due date', x: 410, width: 70, align: 'left' },
  { title: 'Days overdue', x: 480, width: 65, align: 'right' },
];

// rows: { itemName, borrowerName, dueDate } as 'YYYY-MM-DD', already most overdue first.
// today: 'YYYY-MM-DD'. Returns a Promise of the PDF bytes.
export function overdueReportPdf(rows, today) {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'portrait',
    margin: MARGIN,
    // Left uncompressed so the tests can read the text. The file is small either way.
    compress: false,
    info: { Title: `Overdue loans ${today}`, Creator: 'Loaner API' },
  });
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  doc.font('Helvetica-Bold').fontSize(12).text(SCHOOL);
  doc.font('Helvetica-Bold').fontSize(16).text('Overdue loans');
  doc.font('Helvetica').fontSize(10).text(`Made ${today}`);
  doc.moveDown();

  if (rows.length === 0) {
    doc.font('Helvetica').fontSize(12).text('No loans are overdue.');
  } else {
    let y = drawTableHeading(doc, doc.y);
    for (const row of rows) {
      if (y + ROW_HEIGHT > doc.page.height - MARGIN) {
        doc.addPage();
        y = drawTableHeading(doc, MARGIN);
      }
      const days = Math.round((Date.parse(today) - Date.parse(row.dueDate)) / DAY_MS);
      drawRow(doc, y, [row.itemName, row.borrowerName, row.dueDate, String(days)]);
      y += ROW_HEIGHT;
    }
  }

  doc.end();
  return done;
}

// Draws the column titles and a rule under them. Returns the y where the first row goes.
function drawTableHeading(doc, y) {
  doc.font('Helvetica-Bold').fontSize(10);
  for (const col of COLUMNS) {
    doc.text(col.title, col.x, y, { width: col.width, align: col.align, lineBreak: false });
  }
  doc.moveTo(MARGIN, y + ROW_HEIGHT - 3).lineTo(doc.page.width - MARGIN, y + ROW_HEIGHT - 3).stroke();
  return y + ROW_HEIGHT;
}

// A long name is cut short with an ellipsis so it stays on its row.
function drawRow(doc, y, values) {
  doc.font('Helvetica').fontSize(10);
  COLUMNS.forEach((col, i) => {
    doc.text(values[i], col.x, y, { width: col.width, height: ROW_HEIGHT, align: col.align, ellipsis: true });
  });
}
