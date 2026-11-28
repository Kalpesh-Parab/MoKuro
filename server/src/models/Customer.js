import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true }, // 10-digit Indian mobile number
    totalOrders: { type: Number, default: 1 },
    totalSpent: { type: Number, default: 0 },
    lastOrderDate: { type: Date, default: Date.now },
    favoriteItem: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);