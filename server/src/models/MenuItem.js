import mongoose from 'mongoose';

const recipeIngredientSchema = new mongoose.Schema(
  {
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
    quantityRequired: { type: Number, required: true, min: 1 }, // In ingredient's baseUnit (g, ml, pcs)
  },
  { _id: false }
);

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Matcha', 'Tsumetai Kohi (Iced Coffee)', 'Hotto Kohi (Hot Coffee)', 'Bakery & Food'],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    allowFlavourAddons: { type: Boolean, default: true },
    recipe: [recipeIngredientSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', menuItemSchema);