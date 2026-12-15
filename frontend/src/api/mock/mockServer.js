// Browser-only stand-in for the future backend. Same endpoints, same response shapes,
// same business rules. Data lives in localStorage, separately for each logged-in owner.
import { ApiError } from '../errors.js';
import { categoryOf, computeSale, isLowStock } from '../../utils/business.js';
import { roundDiv } from '../../utils/money.js';
import { buildSku, validateSku } from '../../utils/sku.js';
import { addDays, istDate } from '../../utils/dates.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (message, status = 400, fields) => { throw new ApiError(message, status, fields); };

const ownerId = (token) => {
  try { return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).id; } catch { return 'anon'; }
};
const storeKey = (id) => `ss_mock_${id}`;
const load = (id) => JSON.parse(localStorage.getItem(storeKey(id)) || 'null') || { products: [], movements: [], seq: 1 };
const save = (id, db) => localStorage.setItem(storeKey(id), JSON.stringify(db));
export const clearDemoData = (token) => localStorage.removeItem(storeKey(ownerId(token)));

/* ---------- products ---------- */
function cleanProduct(b, db, selfId) {
  const f = {};
  const name = String(b.name || '').trim();
  const sku = String(b.sku || '').trim().toUpperCase();
  if (!name) f.name = 'Name is required.';
  if (!categoryOf(b.category)) f.category = 'Choose a category.';
  else {
    const skuErr = validateSku(sku, b.category);
    if (skuErr) f.sku = skuErr;
    else if (db.products.some((p) => p.sku === sku && p._id !== selfId)) f.sku = 'You already have a product with this SKU.';
  }
  if (!Number.isInteger(b.sellingPrice) || b.sellingPrice < 0) f.sellingPrice = 'Selling price must be 0 or more.';
  if (!Number.isInteger(b.lowStockThreshold) || b.lowStockThreshold < 0) f.lowStockThreshold = 'Threshold must be a whole number, 0 or more.';
  if (Object.keys(f).length) fail('Please fix the highlighted fields.', 400, f);
  return { name, sku, category: b.category, sellingPrice: b.sellingPrice, lowStockThreshold: b.lowStockThreshold };
}

function createProduct(db, b) {
  const p = { _id: `p${db.seq++}`, ...cleanProduct(b, db), quantity: 0, stockValue: 0, createdAt: new Date().toISOString() };
  db.products.push(p);
  return p;
}

const findProduct = (db, id) => db.products.find((p) => p._id === id) || fail('Product not found.', 404);

/* ---------- movements (weighted average cost) ---------- */
function recordMovement(db, p, b) {
  const f = {};
  const { type, quantity: qty } = b;
  if (!['in', 'sale', 'adjustment'].includes(type)) f.type = 'Choose a movement type.';
  if (!Number.isInteger(qty) || qty === 0) f.quantity = 'Quantity must be a whole number and not zero.';
  else if (type !== 'adjustment' && qty < 0) f.quantity = 'Quantity must be greater than zero.';
  if (type === 'in' && (!Number.isInteger(b.unitCost) || b.unitCost < 0)) f.unitCost = 'Unit cost must be 0 or more.';
  if (String(b.note || '').length > 200) f.note = 'Note must be 200 characters or fewer.';
  if (Object.keys(f).length) fail('Please fix the highlighted fields.', 400, f);

  const m = { _id: `m${db.seq++}`, product: p._id, type, quantity: qty, note: String(b.note || '').trim(), createdAt: new Date().toISOString() };

  if (type === 'in') {
    m.unitCost = b.unitCost;
    p.quantity += qty;
    p.stockValue += qty * b.unitCost;
  } else if (type === 'sale') {
    if (qty > p.quantity) fail(`Not enough stock. Only ${p.quantity} in stock, you tried to sell ${qty}.`);
    const s = computeSale({ quantity: qty, sellingPrice: p.sellingPrice, stockValue: p.stockValue, onHand: p.quantity, category: p.category });
    Object.assign(m, { unitPrice: p.sellingPrice, taxable: s.taxable, gst: s.gst, costRemoved: s.costRemoved, profit: s.profit });
    p.quantity -= qty;
    p.stockValue -= s.costRemoved;
  } else {
    if (p.quantity + qty < 0) fail(`Adjustment would make stock negative. Only ${p.quantity} in stock.`);
    // Not defined by the brief: adjustments move stock value at the current average cost.
    const value = p.quantity > 0 ? roundDiv(p.stockValue * Math.abs(qty), p.quantity) : 0;
    p.stockValue += qty > 0 ? value : -value;
    p.quantity += qty;
  }
  db.movements.push(m);
  return m;
}

const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt) || b._id.localeCompare(a._id, undefined, { numeric: true });

/* ---------- router ---------- */
function route(db, method, pathname, q, body) {
  if (pathname === '/products' && method === 'GET') {
    let list = db.products;
    if (q.category) list = list.filter((p) => p.category === q.category);
    if (q.lowStock === 'true') list = list.filter(isLowStock);
    if (q.search) {
      const s = q.search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s));
    }
    return { products: [...list].sort(newestFirst) };
  }
  if (pathname === '/products' && method === 'POST') return { product: createProduct(db, body || {}) };

  const m = pathname.match(/^\/products\/([^/]+)(\/movements)?$/);
  if (m) {
    const p = findProduct(db, m[1]);
    if (!m[2]) {
      if (method === 'GET') return { product: p };
      if (method === 'PUT') return { product: Object.assign(p, cleanProduct(body || {}, db, p._id)) };
      if (method === 'DELETE') {
        db.products = db.products.filter((x) => x._id !== p._id);
        db.movements = db.movements.filter((x) => x.product !== p._id); // cascade
        return { message: 'Product and its movements deleted.' };
      }
    } else {
      if (method === 'GET') {
        const list = db.movements.filter((x) => x.product === p._id && (!q.type || x.type === q.type));
        return { movements: list.sort(newestFirst) };
      }
      if (method === 'POST') return { movement: recordMovement(db, p, body || {}), product: p };
    }
  }

  const sales = () => db.movements.filter((x) => x.type === 'sale');

  if (pathname === '/sales' && method === 'GET') {
    if (q.from && q.to && q.from > q.to) fail('"From" date must not be after "To" date.');
    const rows = sales()
      .filter((x) => { const d = istDate(x.createdAt); return (!q.from || d >= q.from) && (!q.to || d <= q.to); })
      .sort(newestFirst)
      .map((x) => { const p = db.products.find((pp) => pp._id === x.product); return { ...x, product: { _id: p._id, name: p.name, sku: p.sku } }; });
    const sum = (k) => rows.reduce((t, r) => t + r[k], 0);
    return { sales: rows, totals: { count: rows.length, quantity: sum('quantity'), taxable: sum('taxable'), gst: sum('gst'), profit: sum('profit') } };
  }

  if (pathname === '/dashboard/stats' && method === 'GET') {
    const today = istDate();
    const from = addDays(today, -6); // 7 calendar days including today, in IST
    const thirtyFrom = addDays(today, -29);
    const recentSales = sales().filter((x) => { const d = istDate(x.createdAt); return d >= thirtyFrom && d <= today; });
    const sold30d = recentSales.reduce((map, sale) => {
      map[sale.product] = (map[sale.product] || 0) + sale.quantity;
      return map;
    }, {});
    const recommendations = db.products.map((p) => {
      const amount30d = sold30d[p._id] || 0;
      const velocity = amount30d / 30;
      const target = Math.ceil(velocity * 14);
      const reorderQuantity = Math.max(0, target - p.quantity);
      return {
        product: { _id: p._id, name: p.name, sku: p.sku },
        quantity: p.quantity,
        threshold: p.lowStockThreshold,
        sold30d: amount30d,
        dailyVelocity: Math.round(velocity * 100) / 100,
        daysRemaining: velocity > 0 ? Math.floor(p.quantity / velocity) : null,
        reorderQuantity,
        reason: isLowStock(p) ? 'Below low-stock threshold'
          : reorderQuantity > 0 ? 'Recent 30-day demand suggests a replenishment'
          : 'Stock level is sufficient',
      };
    }).filter((item) => item.reorderQuantity > 0 || item.quantity < item.threshold)
      .sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));
    return {
      stats: {
        totalProducts: db.products.length,
        totalUnits: db.products.reduce((t, p) => t + p.quantity, 0),
        stockValue: db.products.reduce((t, p) => t + p.stockValue, 0),
        totalProfit: sales().reduce((t, x) => t + x.profit, 0),
        lowStock: db.products.filter(isLowStock).length,
        unitsSold7d: sales().filter((x) => { const d = istDate(x.createdAt); return d >= from && d <= today; }).reduce((t, x) => t + x.quantity, 0),
        recommendations,
      },
    };
  }
  return fail('Route not found.', 404);
}

export async function mockRequest(path, { method = 'GET', body } = {}, token) {
  await delay(220);
  const [pathname, query = ''] = path.split('?');
  const id = ownerId(token);
  const db = load(id);
  const result = route(db, method, pathname, Object.fromEntries(new URLSearchParams(query)), body);
  save(id, db);
  return structuredClone(result);
}

/* ---------- demo data (built through the same rules as real input) ---------- */
const DEMO = [
  ['Wireless Mouse', 'Electronics', '0101', 79900, 5, [[12, 48000]], 4],
  ['USB-C Cable 1m', 'Accessories', '0102', 29900, 10, [[20, 11000]], 14],
  ['Bluetooth Earphones', 'Electronics', '0103', 149900, 5, [[10, 70000]], 3],
  ['A4 Notebook 200 pages', 'Stationery', '0201', 6000, 20, [[60, 2800]], 15],
  ['Gel Pen Pack of 10', 'Stationery', '0202', 9900, 15, [[30, 4500]], 20],
  ['Phone Case', 'Accessories', '0301', 39900, 8, [[8, 12000]], 8],
  ['Power Bank 10000mAh', 'Electronics', '0104', 119900, 4, [[6, 62000]], 0],
  ['Desk Organizer', 'Other', '0401', 24900, 5, [[4, 9000]], 0],
];

export function seedDemoData(token) {
  const id = ownerId(token);
  const db = load(id);
  for (const [name, category, digits, price, thr, lots, sold] of DEMO) {
    const sku = buildSku(category, digits);
    if (db.products.some((p) => p.sku === sku)) continue;
    const p = createProduct(db, { name, category, sku, sellingPrice: price, lowStockThreshold: thr });
    lots.forEach(([quantity, unitCost]) => recordMovement(db, p, { type: 'in', quantity, unitCost, note: 'Opening stock' }));
    if (sold) recordMovement(db, p, { type: 'sale', quantity: sold });
  }
  save(id, db);
}
