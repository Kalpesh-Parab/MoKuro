import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: false,
      default: null,
    },
    isCustom: { type: Boolean, default: false },
    name: { type: String, required: true },
    basePrice: { type: Number, required: true },
    addons: [
      {
        addonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Addon' },
        name: String,
        price: Number,
      },
    ],
    quantity: { type: Number, required: true, min: 1 },
    itemTotal: { type: Number, required: true },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    channel: {
      type: String,
      enum: ['Counter', 'Takeaway', 'Zomato', 'Swiggy'],
      default: 'Counter',
    },
    customerName: { type: String, trim: true, default: 'Walk-in Guest' },
    customerPhone: { type: String, trim: true, default: '' },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    discountType: { type: String, enum: ['flat', 'percent'], default: 'flat' },
    discountValue: { type: Number, default: 0 },
    discountReason: { type: String, trim: true, default: '' },
    grandTotal: { type: Number, required: true },
    paymentBreakdown: {
      upi: { type: Number, default: 0 },
      cash: { type: Number, default: 0 },
      card: { type: Number, default: 0 },
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Card', 'Online Platform', 'Split'],
      default: 'UPI',
    },
    whatsappSent: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('Order', orderSchema);
