import Order from '../models/Order.js';
import MenuItem from '../models/MenuItem.js';
import Addon from '../models/Addon.js';
import Ingredient from '../models/Ingredient.js';
import Customer from '../models/Customer.js';
import AuditLog from '../models/AuditLog.js';
import {
  sendWhatsAppPdf,
  formatInvoiceMessage,
} from '../services/whatsappService.js';
import { generateReceiptPdfBuffer } from '../utils/generateReceiptPdf.js';

const calculateIngredientUsage = async (orderItems) => {
  const usageMap = new Map();
  for (const item of orderItems) {
    if (item.isCustom || !item.menuItem) continue;
    const menuDoc = await MenuItem.findById(item.menuItem);
    if (menuDoc) {
      for (const rec of menuDoc.recipe) {
        const key = String(rec.ingredient);
        usageMap.set(
          key,
          (usageMap.get(key) || 0) + rec.quantityRequired * item.quantity,
        );
      }
    }
    if (Array.isArray(item.addons) && item.addons.length > 0) {
      const addonIds = item.addons.map((a) => a.addonId).filter(Boolean);
      const addonDocs = await Addon.find({ _id: { $in: addonIds } });
      for (const ad of addonDocs) {
        if (ad.ingredient && ad.quantityRequired > 0) {
          const adKey = String(ad.ingredient);
          usageMap.set(
            adKey,
            (usageMap.get(adKey) || 0) + ad.quantityRequired * item.quantity,
          );
        }
      }
    }
  }
  return usageMap;
};

export const createOrder = async (req, res, next) => {
  try {
    const {
      items,
      channel = 'Counter',
      customerName = 'Walk-in Guest',
      customerPhone = '',
      discount = 0,
      discountType = 'flat',
      discountValue = 0,
      discountReason = '',
      paymentMethod = 'UPI',
      paymentBreakdown = null,
      sendWhatsapp = false,
    } = req.body;

    if (!items || items.length === 0) {
      res.status(400);
      throw new Error('Cart is empty');
    }

    const deductionMap = new Map();
    const resolvedItems = [];
    let subtotal = 0;

    for (const cartItem of items) {
      const qty = Math.max(1, Number(cartItem.quantity) || 1);

      // Custom item — no DB lookup or stock deduction
      if (cartItem.isCustom || !cartItem.menuItemId) {
        const customPrice = Math.max(
          0,
          Number(cartItem.price ?? cartItem.basePrice) || 0,
        );
        const itemTotal = customPrice * qty;
        subtotal += itemTotal;
        resolvedItems.push({
          menuItem: null,
          isCustom: true,
          name: (cartItem.name || 'Custom Item').trim(),
          basePrice: customPrice,
          addons: [],
          quantity: qty,
          itemTotal,
        });
        continue;
      }

      const menuDoc = await MenuItem.findById(cartItem.menuItemId);
      if (!menuDoc) {
        res.status(404);
        throw new Error('Menu item not found');
      }

      for (const rec of menuDoc.recipe) {
        const key = String(rec.ingredient);
        deductionMap.set(
          key,
          (deductionMap.get(key) || 0) + rec.quantityRequired * qty,
        );
      }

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
        isCustom: false,
        name: menuDoc.name,
        basePrice: menuDoc.price,
        addons: resolvedAddons,
        quantity: qty,
        itemTotal,
      });
    }

    for (const [ingId, needed] of deductionMap.entries()) {
      const ingDoc = await Ingredient.findById(ingId);
      if (!ingDoc || ingDoc.currentStock < needed) {
        res.status(400);
        throw new Error(
          `Insufficient stock for ${ingDoc ? ingDoc.name : 'an ingredient'} (Need ${needed}${ingDoc?.baseUnit || ''}, Available ${ingDoc?.currentStock || 0})`,
        );
      }
    }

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

    const lastOrder = await Order.findOne({}).sort({ createdAt: -1 });
    const lastNum = lastOrder
      ? parseInt(lastOrder.orderNumber.replace('MK-', ''), 10)
      : 1000;
    const orderNumber = `MK-${(isNaN(lastNum) ? 1000 : lastNum) + 1}`;

    const computedDiscount =
      discountType === 'percent'
        ? Math.round(
            (subtotal *
              Math.min(100, Math.max(0, Number(discountValue) || 0))) /
              100,
          )
        : Math.max(0, Number(discount || discountValue) || 0);
    const grandTotal = Math.max(0, subtotal - computedDiscount);

    const order = await Order.create({
      orderNumber,
      channel,
      customerName: customerName.trim() || 'Walk-in Guest',
      customerPhone: customerPhone.trim(),
      items: resolvedItems,
      subtotal,
      discount: computedDiscount,
      discountType,
      discountValue: Number(discountValue || discount || 0),
      discountReason: computedDiscount > 0 ? discountReason.trim() : '',
      grandTotal,
      paymentMethod,
      paymentBreakdown:
        paymentMethod === 'Split' && paymentBreakdown
          ? {
              upi: Number(paymentBreakdown.upi) || 0,
              cash: Number(paymentBreakdown.cash) || 0,
              card: Number(paymentBreakdown.card) || 0,
            }
          : undefined,
    });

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
    const orders = await Order.find({}).sort({ createdAt: -1 }).limit(150);
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

export const updateOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Invoice not found');
    }

    const oldTotal = order.grandTotal;
    const oldChannel = order.channel;
    const oldPayment = order.paymentMethod;

    const {
      customerName,
      customerPhone,
      channel,
      paymentMethod,
      discount,
      discountReason,
      items,
    } = req.body;

    if (Array.isArray(items) && items.length > 0) {
      const oldUsage = await calculateIngredientUsage(order.items);

      const newResolvedItems = [];
      let newSubtotal = 0;

      for (const it of items) {
        const qty = Math.max(1, Number(it.quantity) || 1);
        if (it.isCustom || (!it.menuItem && !it.menuItemId)) {
          const basePrice = Math.max(0, Number(it.basePrice ?? it.price) || 0);
          const itemTotal = basePrice * qty;
          newSubtotal += itemTotal;
          newResolvedItems.push({
            menuItem: null,
            isCustom: true,
            name: (it.name || 'Custom Item').trim(),
            basePrice,
            addons: [],
            quantity: qty,
            itemTotal,
          });
          continue;
        }

        const menuDoc = await MenuItem.findById(it.menuItemId || it.menuItem);
        if (!menuDoc) continue;

        const resolvedAddons = Array.isArray(it.addons) ? it.addons : [];
        const addonsTotal = resolvedAddons.reduce(
          (s, a) => s + (Number(a.price) || 0),
          0,
        );
        const itemTotal = (menuDoc.price + addonsTotal) * qty;
        newSubtotal += itemTotal;

        newResolvedItems.push({
          menuItem: menuDoc._id,
          isCustom: false,
          name: menuDoc.name,
          basePrice: menuDoc.price,
          addons: resolvedAddons,
          quantity: qty,
          itemTotal,
        });
      }

      const newUsage = await calculateIngredientUsage(newResolvedItems);

      const allIngIds = new Set([...oldUsage.keys(), ...newUsage.keys()]);
      const netDeductions = new Map();

      for (const ingId of allIngIds) {
        const diff = (newUsage.get(ingId) || 0) - (oldUsage.get(ingId) || 0);
        if (diff > 0) {
          const ingDoc = await Ingredient.findById(ingId);
          if (!ingDoc || ingDoc.currentStock < diff) {
            res.status(400);
            throw new Error(
              `Insufficient stock for ${ingDoc?.name || 'ingredient'} to increase order`,
            );
          }
        }
        if (diff !== 0) {
          netDeductions.set(ingId, diff);
        }
      }

      const bulkOps = Array.from(netDeductions.entries()).map(
        ([ingId, diff]) => ({
          updateOne: {
            filter: { _id: ingId },
            update: { $inc: { currentStock: -diff } },
          },
        }),
      );
      if (bulkOps.length > 0) {
        await Ingredient.bulkWrite(bulkOps);
      }

      order.items = newResolvedItems;
      order.subtotal = newSubtotal;
    }

    if (customerName !== undefined)
      order.customerName = customerName.trim() || 'Walk-in Guest';
    if (customerPhone !== undefined) order.customerPhone = customerPhone.trim();
    if (channel) order.channel = channel;
    if (paymentMethod) order.paymentMethod = paymentMethod;
    if (discount !== undefined) order.discount = Number(discount) || 0;
    if (discountReason !== undefined)
      order.discountReason = discountReason.trim();
    order.grandTotal = Math.max(0, order.subtotal - order.discount);

    await order.save();

    await AuditLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'INVOICE_EDITED',
      target: order.orderNumber,
      details: `Edited bill (${oldChannel}/${oldPayment} ₹${oldTotal} → ${order.channel}/${order.paymentMethod} ₹${order.grandTotal})`,
    });

    res.json(order);
  } catch (error) {
    next(error);
  }
};

export const deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Invoice not found');
    }

    const usageMap = await calculateIngredientUsage(order.items);
    const bulkOps = Array.from(usageMap.entries()).map(([ingId, qty]) => ({
      updateOne: {
        filter: { _id: ingId },
        update: { $inc: { currentStock: qty } },
      },
    }));
    if (bulkOps.length > 0) {
      await Ingredient.bulkWrite(bulkOps);
    }

    const cleanPhone = (order.customerPhone || '')
      .replace(/\D/g, '')
      .slice(-10);
    if (cleanPhone.length === 10) {
      await Customer.findOneAndUpdate(
        { phone: cleanPhone },
        { $inc: { totalOrders: -1, totalSpent: -order.grandTotal } },
      );
    }

    await Order.findByIdAndDelete(order._id);

    await AuditLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'INVOICE_DELETED',
      target: order.orderNumber,
      details: `Deleted invoice for ${order.customerName} (₹${order.grandTotal}) and restored stock`,
    });

    res.json({
      message: `Invoice ${order.orderNumber} deleted and stock restored`,
    });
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
