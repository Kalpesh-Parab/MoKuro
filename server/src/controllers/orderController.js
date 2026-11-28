import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import Addon from '../models/Addon.js';
import Ingredient from '../models/Ingredient.js';
import Customer from '../models/Customer.js';
import {
  sendWhatsAppMessage,
  sendWhatsAppPdf,
  formatInvoiceMessage,
} from '../services/whatsappService.js';
import { generateReceiptPdfBuffer } from '../utils/generateReceiptPdf.js';

export const createOrder = async (req, res, next) => {
  try {
    const {
      items,
      channel = 'Counter',
      customerName = 'Walk-in Guest',
      customerPhone = '',
      discount = 0,
      paymentMethod = 'UPI',
      sendWhatsapp = false,
    } = req.body;

    if (!items || items.length === 0) {
      res.status(400);
      throw new Error('Cart is empty');
    }

    // Aggregate total ingredient requirements across all cart items & add-ons
    const deductionMap = new Map(); // ingredientId -> totalRequired
    const resolvedItems = [];
    let subtotal = 0;

    for (const cartItem of items) {
      const menuDoc = await MenuItem.findById(cartItem.menuItemId);
      if (!menuDoc) {
        res.status(404);
        throw new Error('Menu item not found');
      }

      const qty = Number(cartItem.quantity) || 1;

      // Base recipe deductions
      for (const rec of menuDoc.recipe) {
        const key = String(rec.ingredient);
        deductionMap.set(
          key,
          (deductionMap.get(key) || 0) + rec.quantityRequired * qty,
        );
      }

      // Addon deductions
      const resolvedAddons = [];
      let addonsTotal = 0;

      if (Array.isArray(cartItem.addonIds) && cartItem.addonIds.length > 0) {
        const addonDocs = await Addon.find({ _id: { $in: cartItem.addonIds } });
        for (const ad of addonDocs) {
          resolvedAddons.push({
            addonId: ad._id,
            name: ad.name,
            price: ad.price,
          });
          addonsTotal += ad.price;
          if (ad.ingredient && ad.quantityRequired > 0) {
            const adKey = String(ad.ingredient);
            deductionMap.set(
              adKey,
              (deductionMap.get(adKey) || 0) + ad.quantityRequired * qty,
            );
          }
        }
      }

      const itemTotal = (menuDoc.price + addonsTotal) * qty;
      subtotal += itemTotal;

      resolvedItems.push({
        menuItem: menuDoc._id,
        name: menuDoc.name,
        basePrice: menuDoc.price,
        addons: resolvedAddons,
        quantity: qty,
        itemTotal,
      });
    }

    // Verify stock sufficiency before deducting anything
    for (const [ingId, needed] of deductionMap.entries()) {
      const ingDoc = await Ingredient.findById(ingId);
      if (!ingDoc || ingDoc.currentStock < needed) {
        res.status(400);
        throw new Error(
          `Insufficient stock for ${ingDoc ? ingDoc.name : 'an ingredient'} (Need ${needed}${ingDoc?.baseUnit || ''}, Available ${ingDoc?.currentStock || 0})`,
        );
      }
    }

    // Perform atomic stock deductions
    const bulkOps = Array.from(deductionMap.entries()).map(
      ([ingId, needed]) => ({
        updateOne: {
          filter: { _id: ingId },
          update: { $inc: { currentStock: -needed } },
        },
      }),
    );
    if (bulkOps.length > 0) {
      await Ingredient.bulkWrite(bulkOps);
    }

    const orderCount = await Order.countDocuments();
    const orderNumber = `MK-${String(orderCount + 1001)}`;
    const grandTotal = Math.max(0, subtotal - Number(discount || 0));

    const order = await Order.create({
      orderNumber,
      channel,
      customerName: customerName.trim() || 'Walk-in Guest',
      customerPhone: customerPhone.trim(),
      items: resolvedItems,
      subtotal,
      discount: Number(discount || 0),
      grandTotal,
      paymentMethod,
    });

    // Upsert Customer CRM if phone number provided
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length === 10) {
      await Customer.findOneAndUpdate(
        { phone: cleanPhone },
        {
          $set: {
            name: customerName.trim() || 'Mo-Kuro Guest',
            lastOrderDate: new Date(),
            favoriteItem: resolvedItems[0]?.name || '',
          },
          $inc: { totalOrders: 1, totalSpent: grandTotal },
        },
        { upsert: true, new: true },
      );
    }

    // Send branded PDF invoice via Baileys WhatsApp if requested
    if (sendWhatsapp && cleanPhone.length === 10) {
      const pdfBuffer = await generateReceiptPdfBuffer(order);
      const caption = `Hi ${order.customerName}! ☕ Here is your Mo-Kuro receipt (*${order.orderNumber}*) for *₹${order.grandTotal}*. Thank you for visiting us! 🖤`;
      const sent = await sendWhatsAppPdf(
        cleanPhone,
        pdfBuffer,
        `MoKuro-${order.orderNumber}.pdf`,
        caption,
      );
      if (sent) {
        order.whatsappSent = true;
        await order.save();
      }
    }

    res.status(201).json({
      order,
      whatsappText: formatInvoiceMessage(order),
    });
  } catch (error) {
    next(error);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 }).limit(100);
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

export const downloadOrderReceiptPdf = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }
    const pdfBuffer = await generateReceiptPdfBuffer(order);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="MoKuro-${order.orderNumber}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};
