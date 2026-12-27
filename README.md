# Sawariya Tour and Travels — Full-Stack MERN Platform

**Brand Name:** Sawariya Tour and Travels  
**Domain:** https://SawariyaToursTravels.in  
**Base Location:** Jaipur, Rajasthan, India  
**Support / Dispatch:** +91 7374817474 · +91 8561997438  

A complete full-stack **MERN** (`MongoDB`, `Express`, `React + Vite`, `Node.js`) platform migrating all fleet tariffs, tour packages, state/city guides, outstation routes, centralized fare calculations, customer accounts, bookings, and guest reviews from frontend constants into MongoDB.

---

## Project Structure

- `client/` — React 18 + Vite frontend (`Vercel` deployment target), 13-language `i18next` localization (with RTL Arabic support), 9 live currencies, dynamic region themes (`stateThemes.js`), Debounced backend pricing estimator (`45s` timeout for Render cold-start resilience), Customer Booking Portal (`/my-bookings`), and RBAC-protected Admin Operations Dashboard (`/admin`).
- `server/` — Modular Node.js + Express + Mongoose backend (`Render` deployment target), strict comma-separated CORS allowlist, centralized error handler, JWT auth + role guards (`protect`, `requireRole('admin')`), centralized pricing engine, and idempotent seeders.

---

## Local Setup

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
```

Fill in `server/.env`:
| Variable | Purpose |
|---|---|
| `PORT` | Local API port (default `5000`; Render sets `PORT` automatically) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_ORIGIN` | Comma-separated allowed frontend origins (e.g. `http://localhost:5173,https://your-app.vercel.app`) |
| `MONGODB_URI` | MongoDB Atlas connection string (validated before Express starts listening) |
| `JWT_SECRET` | Long random secret used to sign JWT auth tokens |
| `JWT_EXPIRES_IN` | Optional JWT lifetime (default `7d`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial administrator credentials read by `seedAdmin.js` |
| `GOOGLE_TRANSLATE_API_KEY` | Optional Google Cloud Translation v2 key for `/api/translate` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_UPLOAD_PRESET` | Optional unsigned Cloudinary upload preset for Admin Dashboard image uploads |

### 2. Seed MongoDB Safely (Idempotent)
All seeders upsert cleanly by `slug` / unique key and **never overwrite admin-edited DB records** unless `--force` is passed.

```bash
cd server

# Preview counts without writing to MongoDB
npm run seed:dry-run

# Seed the initial Admin user from ADMIN_* env vars
npm run seed:admin

# Seed all catalog collections (vehicles, packages, moods, destinations, routes+pricing, reviews)
npm run seed:all
```

Individual dataset seed scripts:
- `npm run seed:vehicles`
- `npm run seed:packages`
- `npm run seed:moods`
- `npm run seed:destinations`
- `npm run seed:routes`
- `npm run seed:reviews`

Start the API server:
```bash
npm run dev     # development (nodemon)
npm start       # production
```

Run backend tests (`node --test`):
```bash
npm test
```

### 3. Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
```

Configure `client/.env`:
| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL including `/api` (e.g. `http://localhost:5000/api` locally, or `https://your-service.onrender.com/api` in production) |
| `VITE_SITE_URL` | Canonical site origin for SEO tags |
| `VITE_WHATSAPP_PRIMARY` | Primary WhatsApp dispatch phone (`917374817474`) |
| `VITE_CLOUDINARY_CLOUD_NAME` | Optional fallback Cloudinary cloud name |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Optional fallback unsigned Cloudinary upload preset |

Run development & production build:
```bash
npm run dev
npm run build
```

---

## Production Deployment

### Database (MongoDB Atlas)
1. Create an Atlas cluster and database user; whitelist Render outbound IPs or `0.0.0.0/0` (with strong credentials).
2. Set `MONGODB_URI` in Render environment variables and run `npm run seed:admin && npm run seed:all` once against Atlas.

### Backend (Render Web Service)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `GOOGLE_TRANSLATE_API_KEY` / `CLOUDINARY_*`.

### Frontend (Vercel)
- **Root Directory:** `client`
- **Framework Preset:** `Vite` (`npm run build`, output directory `dist`)
- **SPA Routing:** `client/vercel.json` is pre-configured with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` so deep links (`/packages/...`, `/explore/...`, `/admin`, `/my-bookings`) never return 404 on browser refresh.
- **Environment Variables:** Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api` and `VITE_SITE_URL`.

---

## Reference Documentation
- Full REST endpoint reference: [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- Data migration audit & pricing reconciliation notes: [MIGRATION_AUDIT.md](./MIGRATION_AUDIT.md)
