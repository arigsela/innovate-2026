import PDFDocument from 'pdfkit';

// Letter page, 50pt margins: 512pt of usable width, split across these columns.
const LEFT = 50;
const COLUMNS = [
  { label: 'Due', width: 80 },
  { label: 'Item', width: 160 },
  { label: 'Borrower', width: 130 },
  { label: 'Email', width: 142 },
];
const TABLE_WIDTH = COLUMNS.reduce((sum, c) => sum + c.width, 0);
const PAD = 4;
const FONT_SIZE = 10;
const HEADER = ['Due', 'Item', 'Borrower', 'Email'];

// Draws one table row. A row that does not fit on the page starts a new page,
// and the header row is repeated there so every page is readable on its own.
function drawRow(doc, values, { header = false } = {}) {
  doc.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(FONT_SIZE);
  const height =
    Math.max(...COLUMNS.map((c, i) => doc.heightOfString(values[i], { width: c.width - 2 * PAD }))) + 2 * PAD;

  if (doc.y + height > doc.page.maxY()) {
    doc.addPage();
    if (!header) drawRow(doc, HEADER, { header: true });
  }

  const top = doc.y;
  let x = LEFT;
  COLUMNS.forEach((c, i) => {
    doc.text(values[i], x + PAD, top + PAD, { width: c.width - 2 * PAD });
    x += c.width;
  });
  doc.y = top + height;
  doc.moveTo(LEFT, doc.y).lineTo(LEFT + TABLE_WIDTH, doc.y).lineWidth(header ? 1 : 0.5).stroke('#888888');
}

// Builds the printable overdue list. Resolves to the PDF bytes as a Buffer.
// `loans` rows: { itemName, borrowerName, borrowerEmail, dueDate }.
export function overdueReportPdf(loans, today) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margin: 50,
      bufferPages: true,
      info: { Title: `Overdue loans as of ${today}` },
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(18).text('Overdue loans');
    doc.font('Helvetica').fontSize(FONT_SIZE).text(`As of ${today}: ${loans.length} ${loans.length === 1 ? 'loan' : 'loans'}`);
    doc.moveDown();

    if (loans.length === 0) {
      doc.font('Helvetica').fontSize(12).text('No overdue loans.');
    } else {
      drawRow(doc, HEADER, { header: true });
      for (const loan of loans) {
        drawRow(doc, [loan.dueDate, loan.itemName, loan.borrowerName, loan.borrowerEmail]);
      }
    }

    // Page numbers are added last, once the total page count is known.
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i++) {
      doc.switchToPage(i);
      doc
        .font('Helvetica')
        .fontSize(8)
        .text(`Page ${i + 1} of ${count}`, LEFT, doc.page.height - 62, {
          width: TABLE_WIDTH,
          align: 'center',
          lineBreak: false,
        });
    }

    doc.end();
  });
}
