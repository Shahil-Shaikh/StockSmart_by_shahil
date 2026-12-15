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

test('assignment SKU examples accept only matching categories and check characters', () => {
  for (const [sku, category] of [
    ['ELE-0042-3', 'Electronics'],
    ['STA-1907-2', 'Stationery'],
    ['ACC-0008-3', 'Accessories'],
    ['ELE-0016-X', 'Electronics'],
  ]) {
    assert.equal(validateSku(sku, category), null, `${sku} should be valid`);
  }
  assert.notEqual(validateSku('ELE-0042-4', 'Electronics'), null);
  assert.notEqual(validateSku('STA-0042-3', 'Stationery'), null);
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

test('worked Electronics costing example uses paise and weighted-average cost', () => {
  let quantity = 0;
  let stockValue = 0;

  quantity += 10;
  stockValue += 10 * 10000;
  assert.deepEqual({ quantity, stockValue }, { quantity: 10, stockValue: 100000 });

  quantity += 5;
  stockValue += 5 * 13000;
  assert.deepEqual({ quantity, stockValue }, { quantity: 15, stockValue: 165000 });

  const firstSale = computeSale({
    quantity: 6,
    sellingPrice: 15000,
    stockValue,
    onHand: quantity,
    category: 'Electronics',
  });
  assert.deepEqual(firstSale, { taxable: 76271, gst: 13729, costRemoved: 66000, profit: 10271 });
  quantity -= 6;
  stockValue -= firstSale.costRemoved;
  assert.deepEqual({ quantity, stockValue }, { quantity: 9, stockValue: 99000 });

  quantity += 3;
  stockValue += 3 * 12200;
  assert.deepEqual({ quantity, stockValue }, { quantity: 12, stockValue: 135600 });
});

test('IST date bounds include the complete requested calendar dates', () => {
  const { start, end } = istBounds('2026-12-15', '2026-12-15');
  assert.equal(start.toISOString(), '2026-12-14T18:30:00.000Z');
  assert.equal(end.toISOString(), '2026-12-15T18:30:00.000Z');

  const acceptedSale = new Date('2026-12-08T19:00:00Z');
  const decNinth = istBounds('2026-12-09', '2026-12-09');
  assert.equal(acceptedSale >= decNinth.start && acceptedSale < decNinth.end, true);
});
