import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
} from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import fs from 'fs';

let sock = null;
let isConnected = false;
let currentQrDataUrl = null;

export const initWhatsApp = async () => {
  try {
    const { state, saveCreds } = await useMultiFileAuthState('baileys_auth');

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        currentQrDataUrl = await QRCode.toDataURL(qr);
      }

      if (connection === 'close') {
        isConnected = false;
        currentQrDataUrl = null;
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        if (statusCode === DisconnectReason.loggedOut) {
          fs.rmSync('baileys_auth', { recursive: true, force: true });
          setTimeout(initWhatsApp, 2000);
        } else if (shouldReconnect) {
          setTimeout(initWhatsApp, 5000);
        }
      } else if (connection === 'open') {
        isConnected = true;
        currentQrDataUrl = null;
        console.log('[Mo-Kuro WhatsApp] Connected via Web UI!');
      }
    });
  } catch (err) {
    console.error('WhatsApp init error:', err.message);
  }
};

export const logoutWhatsApp = async () => {
  try {
    if (sock) await sock.logout();
  } catch {
    // Ignore if already closed
  }
  isConnected = false;
  currentQrDataUrl = null;
  fs.rmSync('baileys_auth', { recursive: true, force: true });
  setTimeout(initWhatsApp, 1500);
};

const formatIndianJid = (phone) => {
  const digits = String(phone).replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `${normalized}@s.whatsapp.net`;
};

export const sendWhatsAppMessage = async (phone, text) => {
  if (!sock || !isConnected || !phone) return false;
  try {
    const jid = formatIndianJid(phone);
    await sock.sendMessage(jid, { text });
    return true;
  } catch (error) {
    console.error('WhatsApp send failed:', error.message);
    return false;
  }
};

export const formatInvoiceMessage = (order) => {
  const itemLines = order.items
    .map((item) => {
      const addonText =
        item.addons && item.addons.length > 0
          ? ` (+ ${item.addons.map((a) => a.name).join(', ')})`
          : '';
      return `• ${item.name}${addonText} x${item.quantity} — ₹${item.itemTotal}`;
    })
    .join('\n');

  return [
    `*MO-KURO SPECIALTY COFFEE* ☕`,
    `Rambaug Colony, Kothrud, Pune`,
    `--------------------------------`,
    `Bill No: *${order.orderNumber}*`,
    `Date: ${new Date(order.createdAt).toLocaleString('en-IN')}`,
    `Guest: ${order.customerName}`,
    `--------------------------------`,
    itemLines,
    `--------------------------------`,
    order.discount > 0 ? `Discount: -₹${order.discount}` : null,
    `*Grand Total: ₹${order.grandTotal}* (${order.paymentMethod})`,
    ``,
    `Thank you for visiting Mo-Kuro! See you soon 🖤`,
  ]
    .filter(Boolean)
    .join('\n');
};

export const getWhatsAppStatus = () => ({
  connected: isConnected,
  qrDataUrl: currentQrDataUrl,
});

// Add this function inside server/src/services/whatsappService.js right below sendWhatsAppMessage:
export const sendWhatsAppPdf = async (phone, pdfBuffer, fileName, caption) => {
  if (!sock || !isConnected || !phone) return false;
  try {
    const jid = formatIndianJid(phone);
    await sock.sendMessage(jid, {
      document: pdfBuffer,
      mimetype: 'application/pdf',
      fileName,
      caption,
    });
    return true;
  } catch (error) {
    console.error('WhatsApp PDF send failed:', error.message);
    return false;
  }
};