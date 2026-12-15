import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyInventoryHealth } from './inventoryHealthService.js';

const now = new Date('2026-12-15T12:00:00.000Z');
const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
const product = (quantity, lowStockThreshold = 5) => ({
  _id: 'product-1',
  name: 'Test item',
  sku: 'ELE-0001-9',
  quantity,
  lowStockThreshold,
});
const stockIn = (days) => ({ product: 'product-1', type: 'in', quantity: 50, createdAt: daysAgo(days) });
const sale = (days, quantity = 1) => ({ product: 'product-1', type: 'sale', quantity, createdAt: daysAgo(days) });
const classify = (item, movements) => classifyInventoryHealth([item], movements, { now }).products[0].inventoryHealth.status;

test('marks stock below its threshold very low even without sales history', () => {
  assert.equal(classify(product(2), []), 'very-low');
});

test('keeps new products with too little history in insufficient data', () => {
  assert.equal(classify(product(20), [stockIn(18)]), 'insufficient-data');
});

test('does not treat one recorded sale as sufficient demand history', () => {
  assert.equal(classify(product(20), [stockIn(100), sale(50)]), 'insufficient-data');
});

test('classifies old stock with no sales as excess only after the observation threshold', () => {
  assert.equal(classify(product(20), [stockIn(120)]), 'excess');
});

test('does not call no-sale stock excess soon after a recent restock', () => {
  assert.equal(classify(product(20), [stockIn(150), stockIn(10)]), 'insufficient-data');
});

test('classifies coverage under seven days as very low with sufficient history', () => {
  assert.equal(classify(product(2, 0), [stockIn(60), sale(45, 20), sale(30, 20), sale(15, 20)]), 'very-low');
});

test('classifies demand coverage above 90 days as excess', () => {
  assert.equal(classify(product(60, 5), [stockIn(100), sale(50, 10), sale(30, 10), sale(10, 10)]), 'excess');
});

test('classifies stock with adequate non-excess coverage as healthy', () => {
  assert.equal(classify(product(20, 5), [stockIn(100), sale(50, 10), sale(30, 10), sale(10, 10)]), 'healthy');
});
