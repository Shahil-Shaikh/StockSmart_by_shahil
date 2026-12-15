import Movement from '../models/Movement.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_EXCESS_COVERAGE_DAYS = 90;
const DEFAULT_MINIMUM_HISTORY_DAYS = 28;
const DEFAULT_MINIMUM_SALES_MOVEMENTS = 3;
const HISTORY_WINDOW_DAYS = 180;
const UNDERSTOCK_DAYS = 7;

const positiveConfig = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const ageInDays = (date, now) => Math.max(0, Math.floor((now - date) / DAY_MS));

function classifyProduct(product, movements, now, config) {
  const stockIns = movements.filter((movement) => movement.type === 'in');
  const firstStockIn = stockIns[0]?.createdAt;
  const daysObserved = firstStockIn
    ? Math.min(config.historyWindowDays, ageInDays(firstStockIn, now))
    : 0;
  const daysSinceLatestStockIn = stockIns.length
    ? Math.min(config.historyWindowDays, ageInDays(stockIns[stockIns.length - 1].createdAt, now))
    : 0;
  const salesInWindow = movements.filter((movement) =>
    movement.type === 'sale'
      && movement.createdAt <= now
      && now - movement.createdAt <= config.historyWindowDays * DAY_MS
  );
  const unitsSold = salesInWindow.reduce((sum, movement) => sum + movement.quantity, 0);
  const enoughRecordedSales = salesInWindow.length >= config.minimumSalesMovements;
  const enoughNoSalesObservation = salesInWindow.length === 0
    && daysSinceLatestStockIn > config.excessCoverageDays;
  const sufficientHistory = daysObserved >= config.minimumHistoryDays
    && (enoughRecordedSales || enoughNoSalesObservation);
  const averageDailySales = sufficientHistory && daysObserved > 0 ? unitsSold / daysObserved : null;
  const estimatedDaysRemaining = averageDailySales > 0
    ? Math.floor(product.quantity / averageDailySales)
    : null;

  let status;
  let explanation;
  let recommendedAction;

  // The explicit low-stock threshold is useful even for new items whose sales history is not mature.
  if (product.quantity < product.lowStockThreshold
    || (sufficientHistory && estimatedDaysRemaining !== null && estimatedDaysRemaining < UNDERSTOCK_DAYS)) {
    status = 'very-low';
    explanation = product.quantity < product.lowStockThreshold
      ? 'Available stock is below the product’s low-stock threshold.'
      : `At the current sales rate, stock may last less than ${UNDERSTOCK_DAYS} days.`;
    recommendedAction = 'Reorder soon and review the next supplier delivery.';
  } else if (!sufficientHistory) {
    status = 'insufficient-data';
    explanation = `At least ${config.minimumHistoryDays} observed days and ${config.minimumSalesMovements} recorded sales are needed for a reliable estimate.`;
    recommendedAction = 'Continue recording stock movements and sales; review again when more history is available.';
  } else if (averageDailySales === 0
    ? product.quantity > 0 && daysObserved > config.excessCoverageDays
    : estimatedDaysRemaining > config.excessCoverageDays) {
    status = 'excess';
    explanation = averageDailySales === 0
      ? `No sales were recorded for more than ${config.excessCoverageDays} days since the latest stock-in.`
      : `Estimated coverage exceeds the ${config.excessCoverageDays}-day excess-stock threshold.`;
    recommendedAction = 'Pause or reduce reordering and consider a promotion for this stock.';
  } else {
    status = 'healthy';
    explanation = 'Available stock is within the expected demand range.';
    recommendedAction = 'Maintain the current reorder schedule.';
  }

  return {
    product: { _id: product._id, name: product.name, sku: product.sku },
    quantity: product.quantity,
    status,
    averageDailySales: averageDailySales === null ? null : Math.round(averageDailySales * 100) / 100,
    estimatedDaysRemaining,
    daysObserved,
    unitsSoldInPeriod: unitsSold,
    explanation,
    recommendedAction,
  };
}

/**
 * Classify inventory from recorded stock-in and sale movements only.
 * The 180-day demand window smooths short-term fluctuations; products need
 * 28 days of observed stock history and three recorded sales before a rate-based
 * category is assigned. Zero sales are considered excess only after more than
 * 90 observed stock days, so newer/no-sale products remain in the data-needed group.
 */
export function classifyInventoryHealth(products, movements, {
  now = new Date(),
  excessCoverageDays = positiveConfig(process.env.INVENTORY_EXCESS_DAYS, DEFAULT_EXCESS_COVERAGE_DAYS),
  minimumHistoryDays = positiveConfig(process.env.INVENTORY_MIN_HISTORY_DAYS, DEFAULT_MINIMUM_HISTORY_DAYS),
  minimumSalesMovements = positiveConfig(process.env.INVENTORY_MIN_SALES_MOVEMENTS, DEFAULT_MINIMUM_SALES_MOVEMENTS),
  historyWindowDays = HISTORY_WINDOW_DAYS,
} = {}) {
  const config = { excessCoverageDays, minimumHistoryDays, minimumSalesMovements, historyWindowDays };
  const byProduct = new Map();
  for (const movement of movements) {
    const id = String(movement.product);
    if (!byProduct.has(id)) byProduct.set(id, []);
    byProduct.get(id).push({ ...movement, createdAt: new Date(movement.createdAt) });
  }

  const rows = products.map((product) => {
    const productData = product.toObject ? product.toObject() : product;
    const health = classifyProduct(
      productData,
      byProduct.get(String(productData._id)) || [],
      now,
      config
    );
    return { ...productData, inventoryHealth: health };
  });

  const categories = [
    { key: 'very-low', label: 'Very Low Stock' },
    { key: 'healthy', label: 'Healthy Stock' },
    { key: 'excess', label: 'Excess Stock' },
    { key: 'insufficient-data', label: 'Insufficient Sales Data' },
  ].map((category) => ({
    ...category,
    count: rows.filter((product) => product.inventoryHealth.status === category.key).length,
  }));

  return { products: rows, categories, excessCoverageDays, minimumHistoryDays };
}

export async function getInventoryHealth(ownerId, products, options) {
  if (products.length === 0) {
    return classifyInventoryHealth(products, [], options);
  }
  const productIds = products.map((product) => product._id);
  const movements = await Movement.find({
    owner: ownerId,
    product: { $in: productIds },
    type: { $in: ['in', 'sale'] },
  }).select('product type quantity createdAt').sort({ createdAt: 1 }).lean();
  return classifyInventoryHealth(products, movements, options);
}
