import Customer from '../models/Customer.js';
import { sendWhatsAppMessage } from '../services/whatsappService.js';

export const getCustomers = async (req, res, next) => {
  try {
    const customers = await Customer.find({}).sort({ totalSpent: -1 });
    res.json(customers);
  } catch (error) {
    next(error);
  }
};

export const broadcastOffer = async (req, res, next) => {
  try {
    const { phones, message } = req.body;
    if (!Array.isArray(phones) || phones.length === 0 || !message) {
      res.status(400);
      throw new Error('Select at least one customer and provide a message');
    }

    let sentCount = 0;
    for (const phone of phones) {
      const ok = await sendWhatsAppMessage(phone, message);
      if (ok) sentCount++;
      // Small delay to avoid WhatsApp rate limits
      await new Promise((r) => setTimeout(r, 800));
    }

    res.json({
      message: `Broadcast completed: ${sentCount}/${phones.length} sent via WhatsApp`,
      sentCount,
    });
  } catch (error) {
    next(error);
  }
};