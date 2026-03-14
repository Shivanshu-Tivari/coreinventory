# CoreInventory

Full-stack Inventory Management System — **Frontend (Vercel)** + **Backend (Railway)** + **MySQL** + **Firebase Auth**.

## Quick start (local)

1. **Database:** Create a MySQL database and run `server/db/schema.sql` once.
2. **Backend:**  
   - `cd server && npm install`  
   - Copy `server/.env.example` to `server/.env` and set `DB_*`, `FIREBASE_*`, `CLIENT_URL` (e.g. `http://localhost:5173`).  
   - `npm start`
3. **Frontend:**  
   - `cd client && npm install`  
   - Copy `client/.env.example` to `client/.env` and set all `VITE_*` (Firebase config + `VITE_API_URL=http://localhost:5000`).  
   - `npm run dev`
4. Open http://localhost:5173 — sign up, then use the app.

## Deployment

- **Vercel:** Connect the `client` folder (or repo root with root directory `client`). Build: `npm run build`, output: `dist`. Add env vars from `client/.env.example`.
- **Railway:** Connect the `server` folder. Add MySQL plugin and use its `DB_*` vars. Set `CLIENT_URL` to your Vercel URL, and Firebase Admin vars. Run `server/db/schema.sql` on the Railway MySQL instance once (e.g. via Railway MySQL console or CLI).

All secrets and URLs must be set via environment variables; see `.env.example` in each folder.
