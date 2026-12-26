import mongoose from 'mongoose';

const storeSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    defaultDiscountActive: { type: Boolean, default: false },
    defaultDiscountLabel: { type: String, default: '' }, // e.g., "Weekend Special"
    defaultDiscountType: { type: String, enum: ['flat', 'percent'], default: 'percent' },
    defaultDiscountValue: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('StoreSetting', storeSettingSchema);