import TableTab from '../models/TableTab.js';
import MenuItem from '../models/MenuItem.js';
import Addon from '../models/Addon.js';
import Ingredient from '../models/Ingredient.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import AuditLog from '../models/AuditLog.js';
import StoreSetting from '../models/StoreSetting.js';
import {
  sendWhatsAppPdf,
  formatInvoiceMessage,
} from '../services/whatsappService.js';
import { generateReceiptPdfBuffer } from '../utils/generateReceiptPdf.js';

const DEFAULT_LAYOUT = [
  { code: 'S1', type: 'single', capacity: 1 },
  { code: 'S2', type: 'single', capacity: 1 },
  { code: 'S3', type: 'single', capacity: 1 },
  { code: 'S4', type: 'single', capacity: 1 },
  { code: 'T1', type: 'table', capacity: 3 },
  { code: 'T2', type: 'table', capacity: 3 },
  { code: 'T3', type: 'table', capacity: 3 },
  { code: 'T4', type: 'table', capacity: 3 },
  { code: 'T5', type: 'table', capacity: 3 },
  { code: 'T6', type: 'table', capacity: 3 },
  { code: 'T7', type: 'table', capacity: 3 },
  { code: 'T8', type: 'table', capacity: 3 },
  { code: 'T9', type: 'table', capacity: 3 },
];

const ensureTablesSeeded = async () => {
  const count = await TableTab.countDocuments();
  if (count === 0) {
    await TableTab.insertMany(DEFAULT_LAYOUT);
  }
};

const calcUsage = async (items) => {
  const usageMap = new Map();
  for (const item of items) {
    // Skip custom items (no recipe/stock deduction)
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

export const getTables = async (req, res, next) => {
  try {
    await ensureTablesSeeded();
    const tables = await TableTab.find({}).sort({ code: 1 });
    res.json(tables);
  } catch (error) {
    next(error);
  }
};

export const syncTableItems = async (req, res, next) => {
  try {
    const { items = [], customerName, customerPhone } = req.body;
    const table = await TableTab.findOne({ code: req.params.code });
    if (!table) {
      res.status(404);
      throw new Error('Table not found');
    }

    const oldUsage = await calcUsage(table.items);
    const newResolvedItems = [];

    for (const it of items) {
      const qty = Math.max(0, Number(it.quantity) || 0);
      if (qty === 0) continue;

      // Custom item — no DB lookup or stock check
      if (it.isCustom || (!it.menuItemId && !it.menuItem)) {
        const basePrice = Math.max(0, Number(it.basePrice ?? it.price) || 0);
        newResolvedItems.push({
          menuItem: null,
          isCustom: true,
          name: (it.name || 'Custom Item').trim(),
          basePrice,
          addons: [],
          quantity: qty,
          itemTotal: basePrice * qty,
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

      newResolvedItems.push({
        menuItem: menuDoc._id,
        isCustom: false,
        name: menuDoc.name,
        basePrice: menuDoc.price,
        addons: resolvedAddons,
        quantity: qty,
        itemTotal: (menuDoc.price + addonsTotal) * qty,
      });
    }

    const newUsage = await calcUsage(newResolvedItems);

    const allIngIds = new Set([...oldUsage.keys(), ...newUsage.keys()]);
    const bulkOps = [];

    for (const ingId of allIngIds) {
      const diff = (newUsage.get(ingId) || 0) - (oldUsage.get(ingId) || 0);
      if (diff > 0) {
        const ingDoc = await Ingredient.findById(ingId);
        if (!ingDoc || ingDoc.currentStock < diff) {
          res.status(400);
          throw new Error(
            `Insufficient stock for ${ingDoc?.name || 'ingredient'} (Need ${diff}${ingDoc?.baseUnit || ''}, Available ${ingDoc?.currentStock || 0})`,
          );
        }
      }
      if (diff !== 0) {
        bulkOps.push({
          updateOne: {
            filter: { _id: ingId },
            update: { $inc: { currentStock: -diff } },
          },
        });
      }
    }

    if (bulkOps.length > 0) await Ingredient.bulkWrite(bulkOps);

    const oldTotal = table.subtotal;
    const newSubtotal = newResolvedItems.reduce(
      (sum, it) => sum + it.itemTotal,
      0,
    );
    if (newSubtotal < oldTotal) {
      await AuditLog.create({
        user: req.user._id,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'INVENTORY_RESTOCKED',
        target: `Table ${table.code}`,
        details: `Updated open tab (₹${oldTotal} → ₹${newSubtotal}) & restored unused stock`,
      });
    }

    table.items = newResolvedItems;
    table.subtotal = newSubtotal;
    table.status = newResolvedItems.length > 0 ? 'occupied' : 'vacant';
    if (newResolvedItems.length === 0) {
      table.customerName = '';
      table.customerPhone = '';
      table.openedAt = null;
    } else {
      if (!table.openedAt) table.openedAt = new Date();
      if (customerName !== undefined) table.customerName = customerName;
      if (customerPhone !== undefined) table.customerPhone = customerPhone;
    }

    await table.save();
    res.json(table);
  } catch (error) {
    next(error);
  }
};

export const billAndMergeTables = async (req, res, next) => {
  try {
    const {
      tableCodes = [],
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

    if (!Array.isArray(tableCodes) || tableCodes.length === 0) {
      res.status(400);
      throw new Error('Select at least one table to bill');
    }

    const tables = await TableTab.find({
      code: { $in: tableCodes },
      status: 'occupied',
    });
    if (tables.length === 0) {
      res.status(400);
      throw new Error('No occupied tables found to bill');
    }

    const combinedItems = tables.flatMap((t) => t.items);
    const subtotal = combinedItems.reduce((sum, it) => sum + it.itemTotal, 0);

    const computedDiscount =
      discountType === 'percent'
        ? Math.round(
            (subtotal *
              Math.min(100, Math.max(0, Number(discountValue) || 0))) /
              100,
          )
        : Math.max(0, Number(discount || discountValue) || 0);

    const grandTotal = Math.max(0, subtotal - computedDiscount);

    const lastOrder = await Order.findOne({}).sort({ createdAt: -1 });
    const lastNum = lastOrder
      ? parseInt(lastOrder.orderNumber.replace('MK-', ''), 10)
      : 1000;
    const orderNumber = `MK-${(isNaN(lastNum) ? 1000 : lastNum) + 1}`;
    const mergedLabel = [...tableCodes].sort().join(' + ');

    const order = await Order.create({
      orderNumber,
      channel: 'Counter',
      customerName: `${customerName.trim() || 'Guest'} (${mergedLabel})`,
      customerPhone: customerPhone.trim(),
      items: combinedItems,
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

    await TableTab.updateMany(
      { code: { $in: tableCodes } },
      {
        $set: {
          status: 'vacant',
          items: [],
          subtotal: 0,
          customerName: '',
          customerPhone: '',
          openedAt: null,
        },
      },
    );

    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length === 10) {
      await Customer.findOneAndUpdate(
        { phone: cleanPhone },
        {
          $set: {
            name: customerName.trim() || 'Mo-Kuro Guest',
            lastOrderDate: new Date(),
            favoriteItem: combinedItems[0]?.name || '',
          },
          $inc: { totalOrders: 1, totalSpent: grandTotal },
        },
        { upsert: true, new: true },
      );
    }

    if (sendWhatsapp && cleanPhone.length === 10) {
      const pdfBuffer = await generateReceiptPdfBuffer(order);
      const caption = `Hi ${customerName.trim() || 'Guest'}! ☕ Here is your Mo-Kuro receipt for *${mergedLabel}* (*${order.orderNumber}*) — *₹${order.grandTotal}*. Thank you for visiting! 🖤`;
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
      mergedTables: tableCodes,
      whatsappText: formatInvoiceMessage(order),
    });
  } catch (error) {
    next(error);
  }
};

export const getDiscountSetting = async (req, res, next) => {
  try {
    let setting = await StoreSetting.findOne({ key: 'global' });
    if (!setting) setting = await StoreSetting.create({ key: 'global' });
    res.json(setting);
  } catch (error) {
    next(error);
  }
};

export const updateDiscountSetting = async (req, res, next) => {
  try {
    const {
      defaultDiscountActive,
      defaultDiscountLabel,
      defaultDiscountType,
      defaultDiscountValue,
    } = req.body;

    const setting = await StoreSetting.findOneAndUpdate(
      { key: 'global' },
      {
        $set: {
          defaultDiscountActive: Boolean(defaultDiscountActive),
          defaultDiscountLabel: defaultDiscountLabel || '',
          defaultDiscountType:
            defaultDiscountType === 'flat' ? 'flat' : 'percent',
          defaultDiscountValue: Math.max(0, Number(defaultDiscountValue) || 0),
        },
      },
      { upsert: true, new: true },
    );
    res.json(setting);
  } catch (error) {
    next(error);
  }
};
