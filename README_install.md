# Clg Prj

A JavaScript MERN starter with an Express/Mongoose backend and a React frontend powered by Vite.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB locally, or a MongoDB connection string

## Getting started

1. Install dependencies from the project root:

   ```sh
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`.

3. Start the frontend and backend:

   ```sh
   npm run dev
   ```

The frontend is available at http://localhost:5173 and the API at http://localhost:5000.
The backend health check is at `/api/health`. MongoDB connection is optional for the starter;
without `MONGODB_URI`, the API starts and reports the database as disconnected.

To create a production frontend build, run `npm run build`.

## StockSmart: inventory and sales

Set `JWT_SECRET` (and `MONGODB_URI`) in `backend/.env`. Auth needs a database, so the auth routes return 503 until MongoDB is connected.

| Method | Endpoint | Notes |
|---|---|---|
| POST | /api/auth/register | name, shopName, email, password, confirmPassword → 201 `{ token, user }` |
| POST | /api/auth/login | email, password, remember → 200 `{ token, user }`; 401 on bad credentials |
| GET | /api/auth/me | Requires `Authorization: Bearer <token>` |

Product, stock movement, sales, dashboard, replenishment, and inventory-health analysis use MongoDB. Backend inventory-health defaults require at least 28 observed days and 3 sales movements for a rate-based classification; excess stock defaults to more than 90 days of coverage. These can be adjusted with `INVENTORY_EXCESS_DAYS`, `INVENTORY_MIN_HISTORY_DAYS`, and `INVENTORY_MIN_SALES_MOVEMENTS`. Set `VITE_USE_MOCK=true` only when you specifically want browser-local demo mode.
