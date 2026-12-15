export const CATEGORIES = {
  Electronics: { code: 'ELE', k: 1, gst: 18 },
  Stationery: { code: 'STA', k: 2, gst: 12 },
  Accessories: { code: 'ACC', k: 3, gst: 18 },
  Other: { code: 'OTH', k: 4, gst: 5 },
};

export const SKU_RE = /^([A-Z]{3})-(\d{4})-([0-9X])$/;
export const roundDiv = (n, d) => d === 0 ? 0 : Math.round(n / d);

export function checkChar(category, digits) {
  const sum = [...digits].reduce((total, digit, index) => total + (index + 1) * Number(digit), 0)
    + 5 * CATEGORIES[category].k;
  const value = sum % 11;
  return value === 10 ? 'X' : String(value);
}

export function buildSku(category, digits) {
  const value = String(digits).padStart(4, '0');
  return `${CATEGORIES[category].code}-${value}-${checkChar(category, value)}`;
}

export function validateSku(sku, category) {
  const match = SKU_RE.exec(sku);
  if (!match) return 'SKU must look like ELE-0042-3 (category code, 4 digits, check character).';
  if (!CATEGORIES[category]) return 'Choose a valid category.';
  if (match[1] !== CATEGORIES[category].code)
    return `SKU must start with ${CATEGORIES[category].code} for ${category}.`;
  const expected = checkChar(category, match[2]);
  if (match[3] !== expected)
    return `Wrong check character. For ${match[1]}-${match[2]} it should be ${expected}.`;
  return null;
}

export function isLowStock(product) {
  return product.quantity < product.lowStockThreshold;
}

export function computeSale({ quantity, sellingPrice, stockValue, onHand, category }) {
  const rate = CATEGORIES[category].gst;
  const lineTotal = quantity * sellingPrice;
  const taxable = roundDiv(lineTotal * 100, 100 + rate);
  const costRemoved = roundDiv(stockValue * quantity, onHand);
  return {
    taxable,
    gst: lineTotal - taxable,
    costRemoved,
    profit: taxable - costRemoved,
  };
}

export function istBounds(from, to) {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const start = from ? new Date(`${from}T00:00:00.000Z`).getTime() - IST_OFFSET_MS : null;
  const end = to ? new Date(`${to}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000 - IST_OFFSET_MS : null;
  return { start: start === null ? null : new Date(start), end: end === null ? null : new Date(end) };
}
