import mongoose from 'mongoose';

const ingredientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    category: {
      type: String,
      enum: ['Coffee & Tea', 'Dairy & Alternatives', 'Syrups & Sauces', 'Packaging', 'Bakery & Food', 'Other'],
      default: 'Other',
    },
    currentStock: { type: Number, required: true, default: 0, min: 0 }, // Stored in g, ml, or pcs
    baseUnit: { type: String, enum: ['g', 'ml', 'pcs'], required: true },
    lowStockThreshold: { type: Number, default: 500 }, // Alert threshold in baseUnit
    costPerBaseUnit: { type: Number, default: 0 }, // Optional cost tracking
  },
  { timestamps: true }
);

export default mongoose.model('Ingredient', ingredientSchema);