import PDFDocument from 'pdfkit';

// Columns of the overdue table. Widths add up to the printable width of an A4 page with 50pt margins.
const COLUMNS = [
  { title: 'Item', width: 185, key: 'itemName' },
  { title: 'Borrower', width: 165, key: 'borrowerName' },
  { title: 'Due date', width: 90, key: 'dueDate' },
  { title: 'Days overdue', width: 55, key: 'daysOverdue' },
];
const MARGIN = 50;
const ROW_GAP = 4;
const TABLE_WIDTH = COLUMNS.reduce((sum, col) => sum + col.width, 0);

// Builds the overdue report as one A4 portrait PDF. rows: { itemName, borrowerName, dueDate, daysOverdue }.
export function overdueReportPdf(rows, today) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, info: { Title: 'Overdue loans' } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(14).text('Northfield High School');
    doc.font('Helvetica-Bold').fontSize(18).text('Overdue loans');
    doc.font('Helvetica').fontSize(10).text(`Made ${today}`);
    doc.moveDown();

    if (rows.length === 0) {
      doc.font('Helvetica').fontSize(12).text('No loans are overdue.');
      doc.end();
      return;
    }

    const xs = [];
    let x = MARGIN;
    for (const col of COLUMNS) {
      xs.push(x);
      x += col.width;
    }
    const bottom = doc.page.height - MARGIN;

    const drawHeader = (y) => {
      doc.font('Helvetica-Bold').fontSize(10);
      COLUMNS.forEach((col, i) => doc.text(col.title, xs[i], y, { width: col.width }));
      const after = y + Math.max(...COLUMNS.map((col) => doc.heightOfString(col.title, { width: col.width })));
      doc.moveTo(MARGIN, after + 2).lineTo(MARGIN + TABLE_WIDTH, after + 2).stroke();
      return after + 2 + ROW_GAP;
    };

    let y = drawHeader(doc.y);
    doc.font('Helvetica').fontSize(10);
    for (const row of rows) {
      const cells = COLUMNS.map((col) => String(row[col.key]));
      const height = Math.max(...COLUMNS.map((col, i) => doc.heightOfString(cells[i], { width: col.width })));
      if (y + height > bottom) {
        doc.addPage();
        y = drawHeader(MARGIN);
        doc.font('Helvetica').fontSize(10);
      }
      COLUMNS.forEach((col, i) => doc.text(cells[i], xs[i], y, { width: col.width }));
      y += height + ROW_GAP;
    }

    doc.end();
  });
}
