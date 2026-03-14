# CoreInventory — Full-stack Inventory Management System

Deployed online: **Frontend** on Vercel, **Backend** on Railway.  
All secrets and URLs use environment variables (`process.env` on backend, `import.meta.env` on frontend).  
Backend CORS is configured to allow the Vercel frontend domain.

## Stack

- **Frontend:** React + TailwindCSS (Vite) → Vercel  
- **Backend:** Node.js + Express → Railway  
- **Database:** MySQL → Railway MySQL plugin  
- **Auth:** Firebase Authentication (Email/Password)

## Project structure

- `client/` — React frontend (Vercel)
- `server/` — Express API (Railway)
- Database schema: `server/db/schema.sql`
- Seed: `server/db/seed.js` (runs on startup if tables are empty)

## Environment variables

See `client/.env.example` and `server/.env.example`.  
Never hardcode API keys, database credentials, or URLs.

## Deployment

- **Vercel:** Build command `npm run build`, output `dist`. Set all `VITE_*` and `VITE_API_URL` in dashboard.
- **Railway:** Add MySQL plugin, set `DB_*`, `FIREBASE_*`, `CLIENT_URL` (Vercel app URL). Run `schema.sql` once on MySQL if needed; seed runs automatically on first start.

## API

All routes under `/api`, protected by Firebase token except `GET /api/health`.  
See backend `routes/` and `controllers/` for full list (dashboard, products, categories, warehouses, stock, receipts, deliveries, transfers, adjustments, history, users).

## Auth flow

1. Sign up → Firebase → `POST /api/users` with name, email, firebase_uid.  
2. Login → Firebase ID token sent as `Authorization: Bearer <token>` on every request.  
3. Backend verifies token with Firebase Admin before allowing access.
