import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Movement from './Movement.js';
import Product from './Product.js';

test('products default to a threshold of five and reject fractional paise', async () => {
  const product = new Product({
    owner: new mongoose.Types.ObjectId(),
    name: 'Test product',
    sku: 'ELE-0042-3',
    category: 'Electronics',
    sellingPrice: 100.5,
  });

  assert.equal(product.lowStockThreshold, 5);
  const error = await product.validate().then(() => null, (validationError) => validationError);
  assert.equal(error.errors.sellingPrice.message, 'Selling price must be an integer number of paise.');
});

test('movement quantities are non-zero whole numbers and money fields are paise integers', async () => {
  const movement = new Movement({
    owner: new mongoose.Types.ObjectId(),
    product: new mongoose.Types.ObjectId(),
    type: 'in',
    quantity: 1.5,
    unitCost: 100.5,
  });

  const error = await movement.validate().then(() => null, (validationError) => validationError);
  assert.equal(error.errors.quantity.message, 'Quantity must be a non-zero whole number.');
  assert.equal(error.errors.unitCost.message, 'Unit cost must be an integer number of paise.');
});
