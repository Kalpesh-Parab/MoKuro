import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOGO_PATH = path.resolve(__dirname, '../assets/MokuroLogoWhite.png');

export const generateReceiptPdfBuffer = (order) => {
  return new Promise((resolve, reject) => {
    try {
      const pageWidth = 226; // 80mm thermal width
      const margin = 14;
      const contentWidth = pageWidth - margin * 2; // 198pt

      const extraSplitLines =
        order.paymentMethod === 'Split' && order.paymentBreakdown ? 36 : 0;
      const estimatedHeight = 320 + order.items.length * 28 + extraSplitLines;

      const doc = new PDFDocument({
        size: [pageWidth, estimatedHeight],
        margins: { top: margin, bottom: margin, left: margin, right: margin },
        compress: true,
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Clean White Header Banner with MokuroLogoWhite.png
      doc.rect(0, 0, pageWidth, 78).fill('#FFFFFF');

      if (fs.existsSync(LOGO_PATH)) {
        doc.image(LOGO_PATH, (pageWidth - 90) / 2, 10, { width: 90 });
      } else {
        doc
          .fillColor('#111111')
          .font('Helvetica-Bold')
          .fontSize(18)
          .text('mo kuro', margin, 18, {
            width: contentWidth,
            align: 'center',
          });
      }

      doc
        .fillColor('#444444')
        .font('Helvetica')
        .fontSize(7.5)
        .text('Rambaug Colony, Kothrud, Pune', margin, 58, {
          width: contentWidth,
          align: 'center',
        });

      // Subtle header divider line
      doc
        .moveTo(margin, 76)
        .lineTo(pageWidth - margin, 76)
        .stroke('#E5E5E5');

      let y = 86;

      // Bill Metadata (explicit x = margin and full contentWidth)
      doc
        .fillColor('#111111')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('D K Crest LLP', margin, y, { width: contentWidth });
      y += 13;

      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(`Bill No: ${order.orderNumber}`, margin, y, {
          width: contentWidth * 0.65,
        });
      doc
        .font('Helvetica')
        .fontSize(8)
        .text(`(${order.channel})`, margin + contentWidth * 0.65, y, {
          width: contentWidth * 0.35,
          align: 'right',
        });
      y += 13;

      doc
        .fontSize(7.5)
        .fillColor('#555555')
        .text(
          `Date: ${new Date(order.createdAt).toLocaleString('en-IN')}`,
          margin,
          y,
          {
            width: contentWidth,
          },
        );
      y += 11;

      doc.text(`Guest: ${order.customerName}`, margin, y, {
        width: contentWidth,
      });
      y += 14;

      // Divider
      doc
        .moveTo(margin, y)
        .lineTo(pageWidth - margin, y)
        .dash(2, { space: 2 })
        .stroke('#CCCCCC')
        .undash();
      y += 10;

      // Line Items
      for (const item of order.items) {
        doc
          .fillColor('#111111')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(`${item.name} x${item.quantity}`, margin, y, { width: 138 });

        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(`Rs.${item.itemTotal}`, margin + 138, y, {
            width: 60,
            align: 'right',
          });
        y += 13;

        if (item.addons && item.addons.length > 0) {
          doc
            .fillColor('#666666')
            .font('Helvetica')
            .fontSize(7)
            .text(
              `+ ${item.addons.map((a) => a.name).join(', ')}`,
              margin + 4,
              y,
              {
                width: contentWidth - 4,
              },
            );
          y += 10;
        }
      }

      // Divider
      y += 4;
      doc
        .moveTo(margin, y)
        .lineTo(pageWidth - margin, y)
        .dash(2, { space: 2 })
        .stroke('#CCCCCC')
        .undash();
      y += 10;

      // Totals helper (always spans full contentWidth)
      const drawRow = (
        label,
        value,
        bold = false,
        size = 8,
        color = '#555555',
      ) => {
        doc
          .fillColor(color)
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(size)
          .text(label, margin, y, { width: contentWidth * 0.62 });
        doc
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(size)
          .text(value, margin + contentWidth * 0.62, y, {
            width: contentWidth * 0.38,
            align: 'right',
          });
        y += size + 5;
      };

      if (order.discount > 0) {
        drawRow('Subtotal:', `Rs.${order.subtotal}`, false, 8, '#555555');
        drawRow(
          order.discountType === 'percent' && order.discountValue > 0
            ? `Discount (${order.discountValue}%):`
            : 'Discount:',
          `-Rs.${order.discount}`,
          false,
          8,
          '#555555',
        );
      }

      drawRow(
        `TOTAL (${order.paymentMethod}):`,
        `Rs.${order.grandTotal}`,
        true,
        9.5,
        '#000000',
      );

      // Split Payment breakdown
      if (order.paymentMethod === 'Split' && order.paymentBreakdown) {
        const { upi = 0, cash = 0, card = 0 } = order.paymentBreakdown;
        y += 2;
        if (upi > 0)
          drawRow('  Paid via UPI:', `Rs.${upi}`, false, 7.5, '#555555');
        if (cash > 0)
          drawRow('  Paid via Cash:', `Rs.${cash}`, false, 7.5, '#555555');
        if (card > 0)
          drawRow('  Paid via Card:', `Rs.${card}`, false, 7.5, '#555555');
      }

      // Footer (centered across full contentWidth)
      y += 14;
      doc
        .fillColor('#444444')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Thank you for sipping with Mo-Kuro!', margin, y, {
          width: contentWidth,
          align: 'center',
        });
      y += 12;

      doc
        .fillColor('#777777')
        .font('Helvetica')
        .fontSize(7)
        .text('Crafted fresh in Kothrud • See you soon', margin, y, {
          width: contentWidth,
          align: 'center',
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
