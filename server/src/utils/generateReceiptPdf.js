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
      const estimatedHeight = 295 + order.items.length * 28;
      const doc = new PDFDocument({
        size: [226, estimatedHeight], // 80mm thermal width
        margins: { top: 14, bottom: 14, left: 14, right: 14 },
        compress: true,
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Clean White Header Banner with MokuroLogoWhite.png
      doc.rect(0, 0, 226, 78).fill('#FFFFFF');

      if (fs.existsSync(LOGO_PATH)) {
        doc.image(LOGO_PATH, 68, 10, { width: 90 });
      } else {
        doc
          .fillColor('#111111')
          .font('Helvetica-Bold')
          .fontSize(18)
          .text('mo kuro', 0, 18, { align: 'center' });
      }

      doc
        .fillColor('#444444')
        .font('Helvetica')
        .fontSize(7.5)
        .text('Rambaug Colony, Kothrud, Pune', 0, 58, { align: 'center' });

      // Subtle header divider line
      doc.moveTo(14, 76).lineTo(212, 76).stroke('#E5E5E5');

      doc.y = 86;
      doc.fillColor('#111111');

      // Bill Metadata
      doc.font('Helvetica-Bold').fontSize(8.5).text('D K Crest LLP');
      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(`Bill No: ${order.orderNumber}`, { continued: true });
      doc.font('Helvetica').text(`   (${order.channel})`, { align: 'right' });

      doc
        .fontSize(7.5)
        .fillColor('#555555')
        .text(`Date: ${new Date(order.createdAt).toLocaleString('en-IN')}`)
        .text(`Guest: ${order.customerName}`);

      // Divider
      doc.moveDown(0.5);
      doc
        .moveTo(14, doc.y)
        .lineTo(212, doc.y)
        .dash(2, { space: 2 })
        .stroke('#CCCCCC');
      doc.undash().moveDown(0.5);

      // Line Items
      for (const item of order.items) {
        const yStart = doc.y;
        doc
          .fillColor('#111111')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(`${item.name} x${item.quantity}`, 14, yStart, { width: 145 });

        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(`Rs.${item.itemTotal}`, 155, yStart, {
            width: 57,
            align: 'right',
          });

        if (item.addons && item.addons.length > 0) {
          doc
            .fillColor('#666666')
            .font('Helvetica')
            .fontSize(7)
            .text(`+ ${item.addons.map((a) => a.name).join(', ')}`, 18, doc.y);
        }
        doc.moveDown(0.35);
      }

      // Divider
      doc.moveDown(0.2);
      doc
        .moveTo(14, doc.y)
        .lineTo(212, doc.y)
        .dash(2, { space: 2 })
        .stroke('#CCCCCC');
      doc.undash().moveDown(0.5);

      // Totals
      if (order.discount > 0) {
        doc
          .fillColor('#555555')
          .font('Helvetica')
          .fontSize(8)
          .text(`Subtotal: Rs.${order.subtotal}`, { align: 'right' })
          .text(`Discount: -Rs.${order.discount}`, { align: 'right' });
      }

      doc
        .fillColor('#000000')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(`TOTAL (${order.paymentMethod}): Rs.${order.grandTotal}`, {
          align: 'right',
        });

      // Footer
      doc.moveDown(1);
      doc
        .fillColor('#444444')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Thank you for sipping with Mo-Kuro!', { align: 'center' });
      doc
        .fillColor('#777777')
        .font('Helvetica')
        .fontSize(7)
        .text('Crafted fresh in Kothrud • See you soon', { align: 'center' });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
