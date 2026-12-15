import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSku, computeSale, isLowStock, istBounds, validateSku } from './inventory.js';

test('low stock uses a strict less-than comparison', () => {
  assert.equal(isLowStock({ quantity: 4, lowStockThreshold: 5 }), true);
  assert.equal(isLowStock({ quantity: 5, lowStockThreshold: 5 }), false);
});

test('SKU generation and validation preserve the category check character', () => {
  const sku = buildSku('Electronics', '0001');
  assert.equal(sku, 'ELE-0001-9');
  assert.equal(validateSku(sku, 'Electronics'), null);
  assert.match(validateSku('ELE-0001-4', 'Electronics'), /Wrong check character/);
});

test('sales split GST-inclusive price and subtract weighted-average cost in paise', () => {
  const sale = computeSale({
    quantity: 1,
    sellingPrice: 11800,
    stockValue: 5000,
    onHand: 1,
    category: 'Electronics',
  });

  assert.deepEqual(sale, { taxable: 10000, gst: 1800, costRemoved: 5000, profit: 5000 });
});

test('IST date bounds include the complete requested calendar dates', () => {
  const { start, end } = istBounds('2026-12-15', '2026-12-15');
  assert.equal(start.toISOString(), '2026-12-14T18:30:00.000Z');
  assert.equal(end.toISOString(), '2026-12-15T18:30:00.000Z');
});
