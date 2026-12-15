import { categoryOf } from './business.js';

const SKU_RE = /^([A-Z]{3})-(\d{4})-([0-9X])$/;

// C = (1*d1 + 2*d2 + 3*d3 + 4*d4 + 5*k) mod 11, written as X when it is 10.
export function checkChar(category, digits) {
  const { k } = categoryOf(category);
  const s = [...digits].reduce((sum, d, i) => sum + (i + 1) * Number(d), 0) + 5 * k;
  const c = s % 11;
  return c === 10 ? 'X' : String(c);
}

export const buildSku = (category, digits) => `${categoryOf(category).code}-${digits}-${checkChar(category, digits)}`;

export function validateSku(sku, category) {
  const m = SKU_RE.exec(sku);
  if (!m) return 'SKU must look like ELE-0042-3 (category code, 4 digits, check character).';
  const cat = categoryOf(category);
  if (!cat) return 'Choose a category first.';
  if (m[1] !== cat.code) return `SKU must start with ${cat.code} for ${cat.value}.`;
  const expected = checkChar(category, m[2]);
  if (m[3] !== expected) return `Wrong check character. For ${m[1]}-${m[2]} it should be ${expected}.`;
  return null;
}

// If the user typed CODE-NNNN (with or without a check char), return the corrected full SKU.
export function suggestSku(input, category) {
  const cat = categoryOf(category);
  const m = /^([A-Z]{3})-(\d{4})(-[0-9X]?)?$/.exec(input.toUpperCase());
  if (!cat || !m || m[1] !== cat.code) return null;
  const full = buildSku(category, m[2]);
  return full === input.toUpperCase() ? null : full;
}
