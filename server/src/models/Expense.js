import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Inventory Restock', 'Rent & Utilities', 'Staff Salary', 'Equipment & Maintenance', 'Marketing', 'Other'],
      default: 'Inventory Restock',
    },
    amount: { type: Number, required: true, min: 0 },
    paymentMode: { type: String, enum: ['Cash', 'UPI', 'Bank Transfer'], default: 'UPI' },
    date: { type: Date, default: Date.now },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Expense', expenseSchema);