import mongoose from 'mongoose';

const movementSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, required: true, enum: ['in', 'sale', 'adjustment'] },
    quantity: {
      type: Number,
      required: true,
      validate: { validator: (value) => Number.isInteger(value) && value !== 0, message: 'Quantity must be a non-zero whole number.' },
    },
    unitCost: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Unit cost must be an integer number of paise.' },
    },
    unitPrice: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Unit price must be an integer number of paise.' },
    },
    taxable: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Taxable value must be an integer number of paise.' },
    },
    gst: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'GST must be an integer number of paise.' },
    },
    costRemoved: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Cost removed must be an integer number of paise.' },
    },
    profit: {
      type: Number,
      validate: { validator: Number.isInteger, message: 'Profit must be an integer number of paise.' },
    },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

movementSchema.index({ owner: 1, createdAt: -1 });
movementSchema.index({ owner: 1, product: 1, createdAt: -1 });

export default mongoose.model('Movement', movementSchema);
