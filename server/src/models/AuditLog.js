import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    userRole: { type: String, required: true },
    action: {
      type: String,
      enum: [
        'INVOICE_EDITED',
        'INVOICE_DELETED',
        'INVENTORY_ADDED',
        'INVENTORY_RESTOCKED',
        'INVENTORY_DELETED',
      ],
      required: true,
    },
    target: { type: String, required: true }, // e.g., "MK-1012" or "Full Cream Milk"
    details: { type: String, required: true },
  },
  { timestamps: true },
);

export default mongoose.model('AuditLog', auditLogSchema);
