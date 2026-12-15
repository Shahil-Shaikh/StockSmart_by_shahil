import { roundDiv } from './money.js';

// GST rates and SKU codes for this assignment.
export const CATEGORIES = [
  { value: 'Electronics', code: 'ELE', k: 1, gst: 18 },
  { value: 'Stationery', code: 'STA', k: 2, gst: 12 },
  { value: 'Accessories', code: 'ACC', k: 3, gst: 18 },
  { value: 'Other', code: 'OTH', k: 4, gst: 5 },
];
export const categoryOf = (value) => CATEGORIES.find((c) => c.value === value);

// Low stock is STRICTLY below the threshold (quantity 5, threshold 5 is not low).
export const isLowStock = (p) => p.quantity < p.lowStockThreshold;

export function stockStatus(p) {
  if (p.quantity === 0) return { key: 'out', label: 'Out of stock' };
  if (isLowStock(p)) return { key: 'low', label: 'Low stock' };
  return { key: 'ok', label: 'In stock' };
}

// Selling price is GST-inclusive. Everything in paise.
export function computeSale({ quantity, sellingPrice, stockValue, onHand, category }) {
  const rate = categoryOf(category).gst;
  const lineTotal = quantity * sellingPrice;
  const taxable = roundDiv(lineTotal * 100, 100 + rate);
  const costRemoved = roundDiv(stockValue * quantity, onHand); // weighted average cost
  return { rate, lineTotal, taxable, gst: lineTotal - taxable, costRemoved, profit: taxable - costRemoved };
}

export const averageCost = (p) => (p.quantity > 0 ? roundDiv(p.stockValue, p.quantity) : 0);
