# StockSmart

Inventory and sales tracking for a small shop. StockSmart is a MERN app: React/Vite frontend, Express API, and MongoDB persistence. Shop owners can manage products, log stock movements, and review sales, stock value, and low-stock alerts.

## Features

- Owner registration and login with bcrypt-hashed passwords and JWT-protected API routes.
- Owner-scoped product CRUD, unique SKU per owner, product search, category and low-stock filters.
- Stock-in, sale, and adjustment movements with a newest-first history and type filter.
- Paise-based prices, weighted-average inventory cost, GST-inclusive sales, and profit calculations.
- Sales report with date filters and totals; business dates display and filter in IST.
- Dashboard with product/unit counts, stock value at cost, profit, low-stock count, and units sold in the last seven IST calendar days.
- Field validation, API errors, loading states, and responsive layouts.

The optional browser-only demo mode is enabled with `VITE_USE_MOCK=true`; normal development uses the MongoDB API.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB (a local instance or MongoDB Atlas)

## Local setup

From the repository root:

```sh
npm install
```

Create `backend/.env` from `backend/.env.example`, then set `MONGODB_URI` and replace `JWT_SECRET` with a private random secret. The example URI uses a local MongoDB database named `stocksmart`.

Optionally create `frontend/.env` from `frontend/.env.example`. The default Vite development proxy sends `/api` requests to `http://localhost:5000`, so the default frontend environment works without changes.

Start both applications:

```sh
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health check: http://localhost:5000/api/health

The backend can start without MongoDB, but authentication and inventory endpoints require a database connection. If port 5000 is already occupied, stop the existing backend process or change `PORT` and update the Vite proxy in `frontend/vite.config.js`.

### Environment variables

| Variable | Location | Purpose |
|---|---|---|
| `MONGODB_URI` | `backend/.env` | MongoDB connection string |
| `JWT_SECRET` | `backend/.env` | Secret used to sign and verify JWTs |
| `PORT` | `backend/.env` | API port; defaults to `5000` |
| `CLIENT_URL` | `backend/.env` | Optional allowed browser origin for CORS |
| `VITE_API_URL` | `frontend/.env` | Optional API origin; blank uses the Vite `/api` proxy |
| `VITE_USE_MOCK` | `frontend/.env` | Set to `true` to use browser-local demo data |

Never commit `.env` files or real credentials. `.gitignore` excludes `.env`; commit the example files instead.

## API

All inventory endpoints require `Authorization: Bearer <token>`. Money values in JSON are integer paise. Validation errors use `{ "message": "...", "fields": { "field": "..." } }`.

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register an owner; returns a token and user |
| `POST` | `/api/auth/login` | Log in; returns a token and user |
| `GET` | `/api/auth/me` | Return the authenticated owner |
| `GET`, `POST` | `/api/products` | List/filter or create products |
| `GET`, `PUT`, `DELETE` | `/api/products/:id` | Read, update, or delete an owned product and its movements |
| `GET`, `POST` | `/api/products/:id/movements` | List movements or record stock in, sale, or adjustment |
| `GET` | `/api/sales?from=YYYY-MM-DD&to=YYYY-MM-DD` | List sales and totals for inclusive IST dates |
| `GET` | `/api/dashboard/stats` | Read dashboard totals |

Product listing supports `category`, `lowStock=true`, and `search` query parameters. Movement listing supports `type=in|sale|adjustment`.

## Business rules

- Prices and inventory values are integer paise; rupees are only used for display/input. Currency formatting uses Indian digit grouping.
- SKU format is `CAT-NNNN-C`; the category prefix and check character are validated on both client and server.
- Low stock is strictly `quantity < lowStockThreshold`; equal quantity and threshold is not low stock. New products default to a threshold of five.
- Stock-in adds `quantity × unitCost` to stock value. Sales remove the rounded weighted-average cost for the sold quantity.
- Selling prices include GST: Electronics 18%, Stationery 12%, Accessories 18%, Other 5%. Sale movements store taxable value, GST, cost removed, and profit.
- Negative sales and adjustments are rejected. The sale update uses a conditional MongoDB update that only matches when enough stock remains.
- Adjustments change stock value at the current rounded average cost; this is the chosen valuation for adjustments, which the assignment leaves unspecified.
- Product and movement lookups are owner-scoped. Product deletion explicitly deletes its movements using Mongoose-supported `deleteOne` (not removed `document.remove()`).

## Verification and acceptance checks

Run the backend unit/model tests and frontend production build:

```sh
npm test --workspace backend
npm run build --workspace frontend
```

Latest local verification:

- Backend: **8 tests passed, 0 failed**. Tests cover the four required SKU examples and two invalid examples, strict low-stock comparison, the worked weighted-average/GST calculation in paise, IST date bounds (including `2026-12-08T19:00:00Z` in 9 Dec IST), product threshold default, and model integer validation.
- Frontend: **Vite production build passed**.
- Indian currency grouping was manually checked: `formatINR(123456750)` outputs `₹12,34,567.50`.
- Worked Electronics values asserted by the unit test: after stock-in, quantity/value are `10 / 100000` paise, then `15 / 165000`; sale of six at `15000` paise yields taxable `76271`, GST `13729`, cost removed `66000`, and profit `10271`; after sale and another stock-in the product is `12 / 135600`.
- Sale of 13 with 12 in stock is rejected by the backend's insufficient-stock checks. The two simultaneous sale-of-five acceptance case has **not been run against a live MongoDB instance**; the conditional quantity update is present, but this repository currently has no API integration test for it.
- The time-zone assertion checks that the specified UTC instant falls within the 9 Dec IST date range. Frontend display uses `Asia/Kolkata`.

These are local tests and code-path checks, not a deployment or end-to-end browser test. No screenshots or demo video are included yet.

## Status and known limitations

Core screens and API routes are implemented. The following still need verification/completion before submission:

- Run the API acceptance checks against MongoDB, especially simultaneous sales and cross-owner access.
- Capture screenshots at 375px and desktop widths; record and add the requested 3–5 minute demo video.
- Add API integration tests and a live deployment if pursuing those optional marks.
- A product update and its movement insert are separate database operations (as are stock-in/adjustment updates and their movement inserts). A database failure between those writes can leave product quantity/value out of sync with movement history. Sale stock decrement itself is conditional and atomic, but the full product-plus-ledger write is not transactional.
- No admin management page, CSV export, or pagination is included; these are bonus features.

## Screenshots and demo

- Screenshots: not added yet.
- Demo video: not recorded yet.
- Live deployment: not deployed.

## AI & Resources Used

- **Copilot SDK assistant in VS Code:** used to inspect the existing implementation against the assignment, run the available tests/build, add acceptance-focused unit tests, and draft this README. No outside code or complete template was copied.
- **Example of AI-assisted output changed after verification:** the filtering description says “at or below” the threshold, while the explicit business rule and example say strictly below. I kept the implementation and changed this README to follow the explicit rule (`quantity < lowStockThreshold`), so quantity 5 at threshold 5 is not low stock.
- **Other resources used for this verification:** repository source and the assignment text supplied with the project. No external sources were consulted during this task.
