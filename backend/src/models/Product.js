import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    sku: { type: String, required: true, trim: true, uppercase: true },
    category: { type: String, required: true, enum: ['Electronics', 'Stationery', 'Accessories', 'Other'] },
    sellingPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, default: 0, min: 0 },
    stockValue: { type: Number, required: true, default: 0, min: 0 },
    lowStockThreshold: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true }
);

productSchema.index({ owner: 1, sku: 1 }, { unique: true });

export default mongoose.model('Product', productSchema);
