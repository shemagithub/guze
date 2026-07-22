import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOGO_PATH = path.resolve(__dirname, '../assets/img-guze-menu-logo.png');

const BRAND_BLUE = '#3F4491';
const HIGHLIGHT_BG = '#FEF7DD';
const TEXT_BLACK = '#111111';
const TEXT_GRAY = '#6b7280';
const PAID_GREEN = '#15803d';
const PAID_BORDER = '#166534';

const CARD_WIDTH = 420;
const CARD_PADDING = 24;
const CARD_TOP = 48;

function logoExists() {
  try {
    return fs.existsSync(LOGO_PATH);
  } catch {
    return false;
  }
}

function formatPaidViaLabel(method) {
  const raw = String(method || 'card').toLowerCase();
  if (raw.includes('mtn') || raw.includes('momo') || raw.includes('mobile')) return 'mobile money';
  if (raw.includes('airtel')) return 'Airtel Money';
  if (raw.includes('card') || raw.includes('visa') || raw.includes('master')) return 'card';
  return String(method || 'card').replace(/_/g, ' ');
}

function drawPaidStamp(doc, cardX, cardY) {
  const stampW = 132;
  const stampH = 56;
  const cx = cardX + CARD_WIDTH - 16 - stampW / 2;
  const cy = cardY + 16 + stampH / 2;

  doc.save();
  doc.translate(cx, cy);
  doc.rotate(12);

  doc.roundedRect(-stampW / 2 + 2, -stampH / 2 + 2, stampW, stampH, 8).fill('#00000020');
  doc.roundedRect(-stampW / 2, -stampH / 2, stampW, stampH, 8)
    .lineWidth(3)
    .fillAndStroke(PAID_GREEN, PAID_BORDER);

  doc.fillColor('#ffffff')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text('PAID', -stampW / 2, -11, { width: stampW, align: 'center', characterSpacing: 3 });

  doc.restore();
}

function drawSectionTitle(doc, x, y, title) {
  doc.fillColor(TEXT_BLACK).font('Helvetica-Bold').fontSize(12).text(title, x, y);
  return y + 18;
}

function drawBodyLines(doc, x, y, lines, width) {
  doc.fillColor(TEXT_BLACK).font('Helvetica').fontSize(11);
  lines.filter(Boolean).forEach((line) => {
    doc.text(String(line), x, y, { width });
    y += 15;
  });
  return y + 8;
}

function drawThankYouFooter(doc, x, y, width, message) {
  const boxHeight = 42;
  doc.save();
  doc.dash(4, { space: 4 });
  doc.roundedRect(x, y, width, boxHeight, 6)
    .lineWidth(1)
    .strokeColor('#d1d5db')
    .stroke();
  doc.undash();
  doc.fillColor(TEXT_GRAY)
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(message, x, y + 14, { width, align: 'center', characterSpacing: 0.5 });
  doc.restore();
  return y + boxHeight + 8;
}

function drawTotalBar(doc, x, y, width, totalLabel) {
  const barHeight = 44;
  doc.roundedRect(x, y, width, barHeight, 6).fill(HIGHLIGHT_BG);
  doc.fillColor(TEXT_BLACK)
    .font('Helvetica-Bold')
    .fontSize(18)
    .text('TOTAL', x + 12, y + 12);
  doc.text(totalLabel, x, y + 12, { width: width - 12, align: 'right' });
  return y + barHeight + 10;
}

function drawLogo(doc, x, y) {
  if (logoExists()) {
    doc.image(LOGO_PATH, x, y, { height: 44 });
    return y + 52;
  }
  doc.fillColor(BRAND_BLUE).font('Helvetica-Bold').fontSize(22).text('Guze', x, y + 8);
  return y + 52;
}

function buildReceiptLayout(doc, contentBuilder) {
  const cardX = (doc.page.width - CARD_WIDTH) / 2;
  const contentX = cardX + CARD_PADDING;
  const contentWidth = CARD_WIDTH - CARD_PADDING * 2;
  let y = CARD_TOP + CARD_PADDING;

  y = drawLogo(doc, contentX, y);
  y = contentBuilder({ doc, contentX, contentWidth, y, cardX });

  const cardHeight = y - CARD_TOP + CARD_PADDING;

  doc.save();
  doc.roundedRect(cardX, CARD_TOP, CARD_WIDTH, cardHeight, 12)
    .lineWidth(2)
    .strokeColor(BRAND_BLUE)
    .opacity(0.4)
    .stroke();
  doc.opacity(1);
  doc.restore();

  drawPaidStamp(doc, cardX, CARD_TOP);

  return cardHeight;
}

/**
 * Generate a PDF receipt buffer for a paid order.
 * Layout matches the storefront receipt card (logo, sections, TOTAL bar, PAID stamp).
 */
export function generateReceiptPdf(receipt) {
  const {
    customerName,
    customerEmail,
    customerPhone,
    items = [],
    shippingAddress = {},
    formattedTotal,
    paymentMethod,
    shipping,
    formattedShipping,
  } = receipt;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    buildReceiptLayout(doc, ({ doc: pdf, contentX, contentWidth, y }) => {
      let cursorY = y;

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Receipt to');
      cursorY = drawBodyLines(pdf, contentX, cursorY, [
        customerName || 'Customer',
        customerEmail || '',
        customerPhone || '',
      ], contentWidth);

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Items');
      const itemLines = items.length
        ? items.map((item) => item.name || item.product_name || 'Product')
        : ['—'];
      cursorY = drawBodyLines(pdf, contentX, cursorY, itemLines, contentWidth);

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Address');
      const addressLines = [
        shippingAddress.address,
        [shippingAddress.city, shippingAddress.state].filter(Boolean).join(', ') || null,
        shippingAddress.country,
        shippingAddress.postalCode,
      ];
      cursorY = drawBodyLines(
        pdf,
        contentX,
        cursorY,
        addressLines.filter(Boolean).length ? addressLines : ['—'],
        contentWidth
      );

      const shippingNum = parseFloat(shipping) || 0;
      if (shippingNum > 0 && formattedShipping) {
        pdf.fillColor(TEXT_BLACK).font('Helvetica').fontSize(11);
        const feeY = cursorY;
        pdf.text('Delivery fee', contentX, feeY);
        pdf.text(formattedShipping, contentX, feeY, { width: contentWidth, align: 'right' });
        cursorY = feeY + 22;
      }

      cursorY = drawTotalBar(pdf, contentX, cursorY, contentWidth, formattedTotal || '—');

      pdf.fillColor(TEXT_GRAY)
        .font('Helvetica')
        .fontSize(10)
        .text(`Paid via ${formatPaidViaLabel(paymentMethod)}`, contentX, cursorY, {
          width: contentWidth,
          align: 'center',
        });
      cursorY += 22;

      cursorY = drawThankYouFooter(
        pdf,
        contentX,
        cursorY,
        contentWidth,
        'THANK YOU FOR SHOPPING WITH US!'
      );

      return cursorY;
    });

    doc.end();
  });
}

/**
 * Generate a PDF receipt for a paid custom order.
 */
export function generateCustomOrderReceiptPdf(receipt) {
  const {
    orderId,
    customerName,
    customerEmail,
    customerPhone,
    idea,
    formattedAmount,
    paymentMethod,
    quoteMessage,
  } = receipt;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    buildReceiptLayout(doc, ({ doc: pdf, contentX, contentWidth, y }) => {
      let cursorY = y;

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Receipt to');
      cursorY = drawBodyLines(pdf, contentX, cursorY, [
        customerName || 'Customer',
        customerEmail || '',
        customerPhone || '',
      ], contentWidth);

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Items');
      cursorY = drawBodyLines(pdf, contentX, cursorY, [
        `Custom order #CO-${orderId}`,
        'Custom design & production',
      ], contentWidth);

      if (idea) {
        pdf.fillColor(TEXT_GRAY).font('Helvetica').fontSize(10);
        pdf.text(`Brief: ${idea}`, contentX, cursorY, { width: contentWidth });
        cursorY += pdf.heightOfString(`Brief: ${idea}`, { width: contentWidth }) + 10;
      }

      cursorY = drawSectionTitle(pdf, contentX, cursorY, 'Address');
      cursorY = drawBodyLines(pdf, contentX, cursorY, ['Custom order — digital delivery'], contentWidth);

      if (quoteMessage) {
        pdf.fillColor(TEXT_GRAY).font('Helvetica').fontSize(10);
        pdf.text(`Note: ${quoteMessage}`, contentX, cursorY, { width: contentWidth });
        cursorY += pdf.heightOfString(`Note: ${quoteMessage}`, { width: contentWidth }) + 10;
      }

      cursorY = drawTotalBar(pdf, contentX, cursorY, contentWidth, formattedAmount || '—');

      pdf.fillColor(TEXT_GRAY)
        .font('Helvetica')
        .fontSize(10)
        .text(`Paid via ${formatPaidViaLabel(paymentMethod)}`, contentX, cursorY, {
          width: contentWidth,
          align: 'center',
        });
      cursorY += 22;

      cursorY = drawThankYouFooter(
        pdf,
        contentX,
        cursorY,
        contentWidth,
        'THANK YOU — YOUR CUSTOM ORDER IS IN PROGRESS!'
      );

      return cursorY;
    });

    doc.end();
  });
}
