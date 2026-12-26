import mongoose from 'mongoose';

const tabItemSchema = new mongoose.Schema(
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
  { _id: false }
);

const tableTabSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // S1-S4, T1-T9
    type: { type: String, enum: ['single', 'table'], required: true },
    capacity: { type: Number, default: 3 },
    status: { type: String, enum: ['vacant', 'occupied'], default: 'vacant' },
    customerName: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    items: [tabItemSchema],
    subtotal: { type: Number, default: 0 },
    openedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('TableTab', tableTabSchema);