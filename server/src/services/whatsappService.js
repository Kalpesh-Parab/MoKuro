import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import fs from 'fs';

let sock = null;
let isConnected = false;
let currentQrDataUrl = null;
let lastError = null;
let isInitializing = false;

export const initWhatsApp = async () => {
  if (isInitializing) return;
  isInitializing = true;
  lastError = null;

  try {
    const { state, saveCreds } = await useMultiFileAuthState('baileys_auth');
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: 'silent' }),
      browser: ['Mo-Kuro POS', 'Chrome', '1.0.0'],
      printQRInTerminal: false,
      connectTimeoutMs: 20000,
      qrTimeout: 40000,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        currentQrDataUrl = await QRCode.toDataURL(qr);
        console.log('[Mo-Kuro WhatsApp] Fresh QR generated for Web UI');
      }

      if (connection === 'close') {
        isConnected = false;
        currentQrDataUrl = null;
        isInitializing = false;

        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const reasonMsg = lastDisconnect?.error?.message || 'Connection closed';
        lastError = `${reasonMsg} (${statusCode || 'unknown'})`;
        console.log('[Mo-Kuro WhatsApp] Closed:', lastError);

        if (statusCode === DisconnectReason.loggedOut) {
          fs.rmSync('baileys_auth', { recursive: true, force: true });
          setTimeout(initWhatsApp, 2000);
        } else {
          setTimeout(initWhatsApp, 4000);
        }
      } else if (connection === 'open') {
        isConnected = true;
        currentQrDataUrl = null;
        lastError = null;
        isInitializing = false;
        console.log('[Mo-Kuro WhatsApp] Connected via Web UI!');
      }
    });
  } catch (err) {
    isInitializing = false;
    lastError = err.message;
    console.error('WhatsApp init error:', err.message);
    setTimeout(initWhatsApp, 5000);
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
  isInitializing = false;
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
  lastError,
});
