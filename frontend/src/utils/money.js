// Money is always integer paise. Never use floats for rupees.

// Round half up for non-negative integers: round(num / den).
export const roundDiv = (num, den) => Math.floor((2 * num + den) / (2 * den));

// Indian digit grouping: 1234567 -> 12,34,567
export function groupIndian(intStr) {
  const last3 = intStr.slice(-3);
  const rest = intStr.slice(0, -3);
  return rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
}

export function formatINR(paise) {
  const abs = Math.abs(Math.round(paise));
  const rupees = groupIndian(String(Math.floor(abs / 100)));
  return `${paise < 0 ? '-' : ''}₹${rupees}.${String(abs % 100).padStart(2, '0')}`;
}

export const formatNumber = (n) => `${n < 0 ? '-' : ''}${groupIndian(String(Math.abs(n)))}`;

// "799", "799.5", "₹1,299.50" -> paise integer, or null when invalid. No floating point involved.
export function parseRupees(input) {
  const s = String(input).replace(/[₹,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [r, p = ''] = s.split('.');
  return Number(r) * 100 + Number(p.padEnd(2, '0'));
}

export const toRupeesInput = (paise) => `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
