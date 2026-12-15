import Product from '../models/Product.js';
import Movement from '../models/Movement.js';
import { AppError } from '../utils/AppError.js';
import { CATEGORIES, isLowStock, computeSale, istBounds, validateSku } from '../utils/inventory.js';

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
      const beforeSale = await Product.findOneAndUpdate(
        { _id: product._id, owner: req.user._id, quantity: { $gte: qty } },
        [{
          $set: {
            quantity: { $subtract: ['$quantity', qty] },
            stockValue: {
              $max: [
                0,
                {
                  $subtract: [
                    '$stockValue',
                    {
                      $floor: {
                        $add: [
                          { $divide: [{ $multiply: ['$stockValue', qty] }, '$quantity'] },
                          0.5,
                        ],
                      },
                    },
                  ],
                },
              ],
            },
          },
        }],
        { returnDocument: 'before', updatePipeline: true }
      );
      if (!beforeSale) throw new AppError(`Not enough stock. Only ${product.quantity} in stock, you tried to sell ${qty}.`, 400);
      const sale = computeSale({
        quantity: qty,
        sellingPrice: beforeSale.sellingPrice,
        stockValue: beforeSale.stockValue,
        onHand: beforeSale.quantity,
        category: beforeSale.category,
      });
      product = await Product.findById(beforeSale._id);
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
    const now = new Date();
    const istToday = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    const [year, month, day] = istToday.split('-').map(Number);
    const istSevenDaysAgo = new Date(Date.UTC(year, month - 1, day - 6)).toISOString().slice(0, 10);
    const { start, end } = istBounds(istSevenDaysAgo, istToday);
    const [profitTotals, sevenDaySales] = await Promise.all([
      Movement.aggregate([
        { $match: { owner: req.user._id, type: 'sale' } },
        { $group: { _id: null, profit: { $sum: '$profit' } } },
      ]),
      Movement.aggregate([
        { $match: { owner: req.user._id, type: 'sale', createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: null, quantity: { $sum: '$quantity' } } },
      ]),
    ]);

    res.json({
      stats: {
        totalProducts: products.length,
        totalUnits: products.reduce((sum, p) => sum + p.quantity, 0),
        stockValue: products.reduce((sum, p) => sum + p.stockValue, 0),
        totalProfit: profitTotals[0]?.profit || 0,
        lowStock: products.filter(isLowStock).length,
        unitsSold7d: sevenDaySales[0]?.quantity || 0,
      },
    });
  } catch (err) { next(err); }
}
