import Product from '../models/Product.js';
import Movement from '../models/Movement.js';
import { AppError } from '../utils/AppError.js';
import { CATEGORIES, isLowStock, computeSale, istBounds, validateSku } from '../utils/inventory.js';
import { getInventoryHealth } from '../services/inventoryHealthService.js';

const integer = (value) => Number.isInteger(value);
const cleanProduct = async (req, body, productId) => {
  const fields = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const sku = typeof body.sku === 'string' ? body.sku.trim().toUpperCase() : '';
  const category = body.category;

  if (!name) fields.name = 'Name is required.';
  else if (name.length > 100) fields.name = 'Name must be 100 characters or fewer.';
  if (!CATEGORIES[category]) fields.category = 'Choose a category.';
  else {
    const skuError = validateSku(sku, category);
    if (skuError) fields.sku = skuError;
  }
  if (!integer(body.sellingPrice) || body.sellingPrice < 0)
    fields.sellingPrice = 'Selling price must be 0 or more.';
  if (!integer(body.lowStockThreshold) || body.lowStockThreshold < 0)
    fields.lowStockThreshold = 'Threshold must be a whole number, 0 or more.';

  if (Object.keys(fields).length) throw new AppError('Please fix the highlighted fields.', 400, fields);
  if (await Product.exists({ owner: req.user._id, sku, ...(productId && { _id: { $ne: productId } }) }))
    throw new AppError('Please fix the highlighted fields.', 400, { sku: 'You already have a product with this SKU.' });

  return { name, sku, category, sellingPrice: body.sellingPrice, lowStockThreshold: body.lowStockThreshold };
};

export async function listProducts(req, res, next) {
  try {
    const query = { owner: req.user._id };
    if (req.query.category) query.category = req.query.category;
    if (req.query.search) {
      const search = String(req.query.search).trim();
      query.$or = [
        { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
        { sku: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
      ];
    }
    let products = await Product.find(query).sort({ createdAt: -1 });
    if (req.query.lowStock === 'true') products = products.filter(isLowStock);
    const health = await getInventoryHealth(req.user._id, products);
    products = health.products;
    if (['very-low', 'healthy', 'excess', 'insufficient-data'].includes(req.query.health)) {
      products = products.filter((product) => product.inventoryHealth.status === req.query.health);
    }
    res.json({ products });
  } catch (err) { next(err); }
}

export async function createProduct(req, res, next) {
  try {
    const values = await cleanProduct(req, req.body, null);
    const product = await Product.create({ owner: req.user._id, ...values, quantity: 0, stockValue: 0 });
    res.status(201).json({ product });
  } catch (err) { next(err); }
}

async function ownedProduct(req) {
  const product = await Product.findOne({ _id: req.params.id, owner: req.user._id });
  if (!product) throw new AppError('Product not found.', 404);
  return product;
}

export async function getProduct(req, res, next) {
  try { res.json({ product: await ownedProduct(req) }); } catch (err) { next(err); }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await ownedProduct(req);
    const values = await cleanProduct(req, req.body, product._id);
    Object.assign(product, values);
    await product.save();
    res.json({ product });
  } catch (err) { next(err); }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await ownedProduct(req);
    await Movement.deleteMany({ owner: req.user._id, product: product._id });
    await product.deleteOne();
    res.json({ message: 'Product and its movements deleted.' });
  } catch (err) { next(err); }
}

export async function listMovements(req, res, next) {
  try {
    await ownedProduct(req);
    const query = { owner: req.user._id, product: req.params.id };
    if (['in', 'sale', 'adjustment'].includes(req.query.type)) query.type = req.query.type;
    const movements = await Movement.find(query).sort({ createdAt: -1 });
    res.json({ movements });
  } catch (err) { next(err); }
}

export async function createMovement(req, res, next) {
  try {
    const { type, quantity: qty, note = '' } = req.body;
    const fields = {};
    if (!['in', 'sale', 'adjustment'].includes(type)) fields.type = 'Choose a movement type.';
    if (!integer(qty) || qty === 0) fields.quantity = 'Quantity must be a whole number and not zero.';
    else if (type !== 'adjustment' && qty < 0) fields.quantity = 'Quantity must be greater than zero.';
    if (type === 'in' && (!integer(req.body.unitCost) || req.body.unitCost < 0))
      fields.unitCost = 'Unit cost must be 0 or more.';
    if (typeof note !== 'string' || note.length > 200) fields.note = 'Note must be 200 characters or fewer.';
    if (Object.keys(fields).length) throw new AppError('Please fix the highlighted fields.', 400, fields);

    let movement;
    let product;
    product = await ownedProduct(req);

    if (type === 'in') {
      product.quantity += qty;
      product.stockValue += qty * req.body.unitCost;
      await product.save();
      [movement] = await Movement.create([{ owner: req.user._id, product: product._id, type, quantity: qty, unitCost: req.body.unitCost, note: note.trim() }]);
    } else if (type === 'sale') {
      if (qty > product.quantity)
        throw new AppError(`Not enough stock. Only ${product.quantity} in stock, you tried to sell ${qty}.`, 400);
      const sale = computeSale({ quantity: qty, sellingPrice: product.sellingPrice, stockValue: product.stockValue, onHand: product.quantity, category: product.category });
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, owner: req.user._id, quantity: { $gte: qty } },
        { $set: { quantity: product.quantity - qty, stockValue: Math.max(0, product.stockValue - sale.costRemoved) } },
        { new: true }
      );
      if (!updated) throw new AppError(`Not enough stock. Only ${product.quantity} in stock, you tried to sell ${qty}.`, 400);
      product = updated;
      [movement] = await Movement.create([{ owner: req.user._id, product: product._id, type, quantity: qty, unitPrice: product.sellingPrice, ...sale, note: note.trim() }]);
    } else {
      if (product.quantity + qty < 0)
        throw new AppError(`Adjustment would make stock negative. Only ${product.quantity} in stock.`, 400);
      const average = product.quantity > 0 ? Math.round(product.stockValue / product.quantity) : 0;
      const valueChange = average * Math.abs(qty);
      product.stockValue = Math.max(0, product.stockValue + (qty > 0 ? valueChange : -valueChange));
      product.quantity += qty;
      await product.save();
      [movement] = await Movement.create([{ owner: req.user._id, product: product._id, type, quantity: qty, note: note.trim() }]);
    }
    res.status(201).json({ movement, product });
  } catch (err) { next(err); }
}

export async function listSales(req, res, next) {
  try {
    if (req.query.from && req.query.to && req.query.from > req.query.to)
      throw new AppError('"From" date must not be after "To" date.', 400);
    const { start, end } = istBounds(req.query.from, req.query.to);
    const query = { owner: req.user._id, type: 'sale' };
    if (start || end) query.createdAt = {};
    if (start) query.createdAt.$gte = start;
    if (end) query.createdAt.$lt = end;

    const sales = await Movement.find(query).populate('product', '_id name sku').sort({ createdAt: -1 });
    const totals = sales.reduce((sum, sale) => {
      sum.count += 1;
      sum.quantity += sale.quantity;
      sum.taxable += sale.taxable || 0;
      sum.gst += sale.gst || 0;
      sum.profit += sale.profit || 0;
      return sum;
    }, { count: 0, quantity: 0, taxable: 0, gst: 0, profit: 0 });
    res.json({ sales, totals });
  } catch (err) { next(err); }
}

export async function dashboardStats(req, res, next) {
  try {
    const products = await Product.find({ owner: req.user._id });
    const inventoryHealth = await getInventoryHealth(req.user._id, products);
    const now = new Date();
    const sevenAgo = new Date(now);
    sevenAgo.setUTCHours(0, 0, 0, 0);
    sevenAgo.setUTCDate(sevenAgo.getUTCDate() - 6);
    const thirtyAgo = new Date(now);
    thirtyAgo.setUTCDate(thirtyAgo.getUTCDate() - 29);
    const sales = await Movement.find({ owner: req.user._id, type: 'sale', createdAt: { $gte: thirtyAgo } }).lean();
    const allProfit = await Movement.aggregate([
      { $match: { owner: req.user._id, type: 'sale' } },
      { $group: { _id: null, profit: { $sum: '$profit' } } },
    ]);
    const unitsSold7d = sales.filter((sale) => sale.createdAt >= sevenAgo).reduce((sum, sale) => sum + sale.quantity, 0);

    const recentByProduct = sales.reduce((map, sale) => {
      const id = String(sale.product);
      map[id] = (map[id] || 0) + sale.quantity;
      return map;
    }, {});
    const recommendations = products.map((product) => {
      const sold30d = recentByProduct[String(product._id)] || 0;
      const dailyVelocity = sold30d / 30;
      const daysRemaining = dailyVelocity > 0 ? Math.floor(product.quantity / dailyVelocity) : null;
      const targetStock = Math.ceil(dailyVelocity * 14);
      const reorderQuantity = Math.max(0, targetStock - product.quantity);
      return {
        product: { _id: product._id, name: product.name, sku: product.sku },
        quantity: product.quantity,
        threshold: product.lowStockThreshold,
        sold30d,
        dailyVelocity: Math.round(dailyVelocity * 100) / 100,
        daysRemaining,
        reorderQuantity,
        reason: isLowStock(product) ? 'Below low-stock threshold'
          : reorderQuantity > 0 ? 'Recent 30-day demand suggests a replenishment'
          : 'Stock level is sufficient',
      };
    }).filter((item) => item.reorderQuantity > 0 || item.quantity < item.threshold)
      .sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));

    res.json({
      stats: {
        totalProducts: products.length,
        totalUnits: products.reduce((sum, p) => sum + p.quantity, 0),
        stockValue: products.reduce((sum, p) => sum + p.stockValue, 0),
        totalProfit: allProfit[0]?.profit || 0,
        lowStock: products.filter(isLowStock).length,
        unitsSold7d,
        recommendations,
        inventoryHealth,
      },
    });
  } catch (err) { next(err); }
}
