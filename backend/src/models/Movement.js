import mongoose from 'mongoose';

const movementSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, required: true, enum: ['in', 'sale', 'adjustment'] },
    quantity: { type: Number, required: true },
    unitCost: { type: Number, min: 0 },
    unitPrice: { type: Number, min: 0 },
    taxable: { type: Number, min: 0 },
    gst: { type: Number, min: 0 },
    costRemoved: { type: Number, min: 0 },
    profit: { type: Number },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

movementSchema.index({ owner: 1, createdAt: -1 });
movementSchema.index({ owner: 1, product: 1, createdAt: -1 });

export default mongoose.model('Movement', movementSchema);
