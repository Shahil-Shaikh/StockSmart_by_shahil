import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Movement from '../models/Movement.js';
import { buildSku, computeSale } from '../utils/inventory.js';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const ownerEmail = process.argv[2];

const seedProducts = [
  ['Wireless Mouse', 'Electronics', 79900, 15, 48000, 210],
  ['USB-C Cable 1m', 'Accessories', 29900, 20, 11000, 260],
  ['Bluetooth Earphones', 'Electronics', 149900, 10, 70000, 180],
  ['A4 Notebook 200 pages', 'Stationery', 6000, 30, 2800, 320],
  ['Gel Pen Pack of 10', 'Stationery', 9900, 25, 4500, 300],
  ['Phone Case', 'Accessories', 39900, 18, 12000, 230],
  ['Power Bank 10000mAh', 'Electronics', 119900, 12, 62000, 160],
  ['Desk Organizer', 'Other', 24900, 15, 9000, 200],
];

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);

  const owner = ownerEmail
    ? await User.findOne({ email: ownerEmail.toLowerCase() })
    : await User.findOne();

  if (!owner) throw new Error(ownerEmail ? `User not found: ${ownerEmail}` : 'No user account exists.');

  const existingCount = await Product.countDocuments({ owner: owner._id });
  if (existingCount > 0) {
    console.log(`Skipped: ${owner.email} already has ${existingCount} product(s).`);
    await mongoose.disconnect();
    return;
  }

  for (let index = 0; index < seedProducts.length; index += 1) {
    const [name, category, sellingPrice, lowStockThreshold, unitCost, openingStock] = seedProducts[index];
    const digits = String(index + 1).padStart(4, '0');
    const sku = buildSku(category, digits);
    const product = await Product.create({
      owner: owner._id,
      name,
      sku,
      category,
      sellingPrice,
      lowStockThreshold,
      quantity: 0,
      stockValue: 0,
    });

    await Movement.create({
      owner: owner._id,
      product: product._id,
      type: 'in',
      quantity: openingStock,
      unitCost,
      note: 'Opening stock',
      createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
    });
    product.quantity = openingStock;
    product.stockValue = openingStock * unitCost;

    let sold = 0;
    for (let daysAgo = 179; daysAgo >= 0; daysAgo -= 1) {
      if (daysAgo % 3 !== index % 3) continue;
      const variation = (daysAgo + index * 7) % 5;
      const quantity = 1 + ((variation + index) % 4);

      if (sold + quantity >= openingStock) break;
      const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      createdAt.setUTCHours(10 + (index % 7), (index * 11 + daysAgo) % 60, 0, 0);

      const sale = computeSale({
        quantity,
        sellingPrice: product.sellingPrice,
        stockValue: product.stockValue,
        onHand: product.quantity,
        category: product.category,
      });

      await Movement.create({
        owner: owner._id,
        product: product._id,
        type: 'sale',
        quantity,
        unitPrice: product.sellingPrice,
        ...sale,
        note: 'Demo sales history',
        createdAt,
      });

      product.quantity -= quantity;
      product.stockValue = Math.max(0, product.stockValue - sale.costRemoved);
      sold += quantity;
    }
    await product.save();
  }

  console.log(`Seeded 8 products and six months of sales for ${owner.email}.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
