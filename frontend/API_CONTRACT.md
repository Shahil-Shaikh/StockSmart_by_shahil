# API contract used by the frontend

The frontend uses the backend by default. Set `VITE_USE_MOCK=true` to opt into browser-only demo mode in `src/api/mock/mockServer.js`. All routes except `/auth/*` need `Authorization: Bearer <token>`. Money is integer paise. Errors: `{ message, fields? }` where `fields` maps form field names to messages (400), 404 for a missing or someone else's product.

| Method | Endpoint | Request | Response |
|---|---|---|---|
| GET | /api/products?category=&lowStock=true&search=&health= | | `{ products: [Product] }` newest first; optional health values: `very-low`, `healthy`, `excess`, `insufficient-data` |
| POST | /api/products | `{ name, category, sku, sellingPrice, lowStockThreshold }` | 201 `{ product }` |
| GET / PUT | /api/products/:id | PUT as POST | `{ product }` |
| DELETE | /api/products/:id | | `{ message }`; also deletes its movements |
| GET | /api/products/:id/movements?type=in\|sale\|adjustment | | `{ movements: [Movement] }` newest first |
| POST | /api/products/:id/movements | `{ type, quantity, unitCost?, note? }` | 201 `{ movement, product }` |
| GET | /api/sales?from=YYYY-MM-DD&to=YYYY-MM-DD | IST dates, inclusive | `{ sales: [Sale], totals: { count, quantity, taxable, gst, profit } }` |
| GET | /api/dashboard/stats | | `{ stats: { totalProducts, totalUnits, stockValue, totalProfit, lowStock, unitsSold7d, recommendations, inventoryHealth } }` |

- **Product:** `_id, name, sku, category, sellingPrice, quantity, stockValue, lowStockThreshold, createdAt`
- **Inventory health:** returned on each listed Product as `inventoryHealth` with `status`, `averageDailySales`, `estimatedDaysRemaining`, `daysObserved`, `unitsSoldInPeriod`, `explanation`, and `recommendedAction`.
- **Movement:** `_id, product, type, quantity, note, createdAt` plus `unitCost` (in) or `unitPrice, taxable, gst, costRemoved, profit` (sale)
- **Sale:** a sale Movement with `product` populated as `{ _id, name, sku }`
- **Movement quantity:** sent exactly as typed. Positive for `in` and `sale`; `adjustment` may be negative. Sale price is the product's current `sellingPrice`.
- **Server must enforce:** SKU format and check character, SKU unique per owner, no negative stock (400), atomic sales, low stock = `quantity < lowStockThreshold`, IST day boundaries for `from`/`to` and the 7-day count.

Inventory health uses actual stock-in and sale movements in the backend, not browser demo data. Demand is calculated over up to 180 days. By default, at least 28 observed days and 3 recorded sales are needed for rate-based classification; a no-sale item is classified as excess only after more than 90 observed stock days. Configure `INVENTORY_EXCESS_DAYS`, `INVENTORY_MIN_HISTORY_DAYS`, and `INVENTORY_MIN_SALES_MOVEMENTS` in the backend environment to adjust those thresholds.

## Points the assignment leaves open
1. **Low-stock wording conflicts.** The Filtering section says "at or below its threshold", but the Business rules say strictly below (quantity 5, threshold 5 is not low). The UI follows the strict rule.
2. **Adjustment valuation is not defined.** The demo moves stock value at the current average cost (negative adjustments remove it, positive ones add it). Confirm or change this in the backend.
3. **Mongoose version:** the assignment mentions Mongoose 8, the repo pins `^9.13.5`.
