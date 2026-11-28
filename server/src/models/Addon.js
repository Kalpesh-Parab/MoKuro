import mongoose from 'mongoose';

const addonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // Vanilla, Hazelnut, Caramel, Irish, Tiramisu
    price: { type: Number, required: true, default: 40 },
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', default: null },
    quantityRequired: { type: Number, default: 15 }, // e.g. 15ml syrup deduction
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Addon', addonSchema);