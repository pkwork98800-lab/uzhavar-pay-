# Uzhavar Pay — Deployment, Environment, and Launch Guide

This document covers production deployment, environment variables, security setup, and the launch checklist for Uzhavar Pay.

---

## 1. Technology Choices & Hosting Targets

| Layer | Technology | Hosting Target |
|-------|-----------|----------------|
| Backend API | Node.js (ESM) + Express + SQLite (`better-sqlite3`) | Render (Web Service, persistent disk) |
| Customer website | React + Vite + React Router | Vercel (SPA) |
| Customer app | Expo SDK 58 + React Native (Expo Router compatible structure) | EAS Build → Google Play / Apple App Store |
| Shopper app | Expo SDK 58 + React Native | EAS Build → Google Play / Apple App Store |
| Database | SQLite (single file, WAL mode, migrations) | Render persistent disk (`/var/data`) |
| Realtime | SSE (EventSource) | Same as API |
| Auth | JWT (stateless, 7-day expiry) + bcrypt password hashing | API layer |
| Secrets | Environment variables (never in source) | Render/Vercel/EAS env |

**Database choice**: SQLite with WAL mode is used as the production datastore (not a JSON file). It supports concurrent reads, atomic writes via transactions, and is fully migrated via `/server/migrations/001_init.sql`. A single `data.json` file is no longer the production datastore.

---

## 2. Backend Deployment (Render)

### Prerequisites
- Render account
- The API source in a Git repository connected to Render

### Steps
1. Create a new **Web Service** on Render, connecting your repository.
2. Set **Root Directory** to `server`.
3. Set **Build Command**: `npm ci`
4. Set **Start Command**: `npm start`
5. Add a **Persistent Disk**:
   - Name: `uzhavar-pay-data`
   - Mount Path: `/var/data`
   - Size: 1 GB
6. Set the following **Environment Variables** (see section 3):
   - `NODE_ENV=production`
   - `DATABASE_PATH=/var/data/uzhavar-pay.db`
   - `JWT_SECRET=<generate-a-strong-random-string>`
   - `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app` (comma-separated, no `*` in production)
   - `LOG_DIR=/var/data/logs`
   - `LOG_LEVEL=info`
7. Deploy. The API will run migrations and seed the catalog automatically on first start.
8. Verify: `GET https://<your-api>.onrender.com/health` returns `{ ok: true, service: 'uzhavar-pay-api', db: 'sqlite' }`.
9. Verify catalog: `GET https://<your-api>.onrender.com/api/catalog/products` returns exactly 18 products.

---

## 3. Environment Variable Examples

### Backend (`server/`)
Create `server/.env` (never commit):

```env
NODE_ENV=production
PORT=8080
DATABASE_PATH=/var/data/uzhavar-pay.db
JWT_SECRET=<32+ random characters, e.g. openssl rand -base64 32>
ALLOWED_ORIGINS=https://uzhavarpay.vercel.app
LOG_DIR=/var/data/logs
LOG_LEVEL=info
```

### Customer Website (`web/`)
Create `web/.env` (set in Vercel project settings):

```env
VITE_API_URL=https://uzhavar-pay-api.onrender.com
```

### Customer App (`apps/customer-app/`)
Create `apps/customer-app/.env`:

```env
EXPO_PUBLIC_API_URL=https://uzhavar-pay-api.onrender.com
```

### Shopper App (`apps/shopper-app/`)
Create `apps/shopper-app/.env`:

```env
EXPO_PUBLIC_API_URL=https://uzhavar-pay-api.onrender.com
```

**Never commit real credentials.** `.env.example` files are provided with placeholder values.

---

## 4. Website Deployment (Vercel)

### Prerequisites
- Vercel account
- Deployed Render API URL

### Steps
1. Import the `web/` folder as a Vercel project.
2. Set **Root Directory** to `web`.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Add Environment Variable: `VITE_API_URL=https://<your-api>.onrender.com`
6. Deploy. After deployment, copy the generated Vercel URL.
7. Go back to Render and add that exact Vercel URL to `ALLOWED_ORIGINS` (replacing `*` if set).
8. Redeploy the API so CORS picks up the new origin.

### Verify
- Open the Vercel URL. The Uzhavar Pay launcher loads with Customer, Shopper, Store, and Admin modules.
- Sign in as admin (`admin@uzhavarpay.in` / `Admin@12345` — change on first login).
- Browse the catalog: exactly 18 vegetables, prices in ₹/kg (Lemon ₹10 each).

---

## 5. Mobile App Builds (EAS)

### Prerequisites
- Expo account (`npx eas login`)
- For store submission: Apple Developer account ($99/yr) and Google Play Console ($25 one-time)

### Build Commands
```bash
# Customer app
cd apps/customer-app
npx eas build --platform all --profile production

# Shopper app
cd apps/shopper-app
npx eas build --platform all --profile production
```

### App Identifiers
| App | Bundle ID (iOS) | Package (Android) |
|-----|----------------|-------------------|
| Customer | `com.uzhavarpay.customer` | `com.uzhavarpay.customer` |
| Shopper | `com.uzhavarpay.shopper` | `com.uzhavarpay.shopper` |

### Developer Accounts & Signing
- **Apple App Store**: Apple Developer Program membership required. EAS handles code signing and provisioning.
- **Google Play**: Google Play Console developer account required. EAS generates the AAB/APK.
- Submit via `npx eas submit --platform all` after build completes.
- **Do not claim the app is in any store until submission is approved.**

### Privacy Disclosures (required for store review)
- Data collected: email, name, phone, delivery address, order history
- Auth: JWT stored in encrypted secure store (expo-secure-store)
- Permissions: camera (proof of delivery photos), location (delivery tracking), network
- No card details are ever stored; payment is delegated to providers (UPI/card/COD)

---

## 6. Security Summary

| Control | Implementation |
|---------|---------------|
| Authentication | JWT (7-day expiry), bcrypt (cost 10), secure store on mobile, httpOnly-style localStorage on web |
| Authorization | Role-based: customer, shopper, admin. Middleware enforces per-endpoint roles |
| Rate limiting | General API (120/min), auth (20/15min), order creation (30/min) |
| Input validation | Required fields, positive numbers, unit enum (kg/each), password ≥ 8 chars |
| SQL injection | Parameterized queries via better-sqlite3 |
| CORS | Configurable `ALLOWED_ORIGINS`; no wildcard in production |
| Security headers | helmet (X-Content-Type-Options, X-Frame-Options, Referrer-Policy) |
| Secrets | Environment variables only; `.env` files in `.gitignore` |
| Audit trail | `audit_logs` table records actor, action, entity, old/new values, IP, user-agent |
| Payments | COD marked paid on delivery; online payments await provider verification (integration pending) |
| Data minimization | Rider sees customer contact only for assigned orders |
| Backups | Render persistent disk + recommended daily snapshot; export via `sqlite3 .dump` |

---

## 7. Testing

### Backend Tests
```bash
cd server
npm test
```
25 tests covering: auth registration/login, catalog (exactly 1 store, 18 products, prices), order creation, totals, shopper pickup/checkout/delivery, admin assignment, authorization boundaries, audit logs, stats.

**Result**: 25/25 passing.

### Security Check
```bash
cd server
npm audit
```
**Result**: 0 vulnerabilities.

### Frontend Build
```bash
cd web
npm run build
```
**Result**: Clean build, 0 errors, 0 warnings.

### Mobile Build
```bash
cd apps/customer-app
npx expo export --platform web
```
**Result**: Clean export.

---

## 8. Launch Checklist

### Pre-Launch (Owner Actions)
- [ ] Create Render account, deploy API, set all env vars
- [ ] Create Vercel account, deploy website, set `VITE_API_URL`
- [ ] Add Vercel URL to Render `ALLOWED_ORIGINS`, redeploy API
- [ ] Create Expo/EAS account, run `eas init` in each app folder
- [ ] Obtain Apple Developer account and Google Play Console account
- [ ] Change default admin password (`Admin@12345`) on first login
- [ ] Configure real payment provider credentials (Stripe/Razorpay) when ready for online payments
- [ ] Set up daily database backups (Render disk snapshot or `sqlite3 .dump` cron)
- [ ] Add privacy policy and terms of service links to app and website

### Verification (After Deployment)
- [ ] `GET /health` returns ok
- [ ] Catalog has exactly 1 store ("Uzhavar Pay") and 18 products with correct prices/units
- [ ] Customer can register, login, browse, add to cart, checkout (COD)
- [ ] Shopper can login, go online, accept order, pick items, deliver with proof
- [ ] Admin can login, view stats, assign shoppers, update prices/stock, view audit log
- [ ] Authorization: customer can't access another customer's order; unassigned shopper can't see order details
- [ ] Web works at phone and desktop widths; no horizontal overflow, no broken images
- [ ] Mobile web build loads without console errors

### Do NOT Claim Until Verified
- [ ] App in Apple App Store / Google Play — only after approved submission
- [ ] Website public — only after Vercel deployment URL verified
- [ ] Real payment processing — only after provider credentials configured and tested

---

## 9. Known Limitations

1. **Online payments not integrated**: COD is fully functional (marked paid on delivery). UPI/Card payment options appear in UI but are recorded as `pending` until a real payment provider (Stripe/Razorpay) is integrated. Owner must supply provider credentials before enabling online payments.
2. **SQLite single-node**: Suitable for single-instance deployment. For multi-region/high-write scale, migrate to PostgreSQL.
3. **SSE realtime**: Works on single server instance. For multiple API instances, replace with Redis/WebSockets.
4. **Mobile native build**: EAS build requires connected Expo account and store credentials; not yet submitted to any app store.
5. **Default credentials**: `admin@uzhavarpay.in / Admin@12345` must be changed on first production login.
6. **No email verification**: Registration accepts any email. Add email verification if required for production.
7. **Images use local assets**: Product images are bundled locally (no external calls). Catalog product photos for the 18 vegetables use category photography fallback since specific vegetable photos were not in the original asset set.

---

## 10. Acceptance Check Results

- [x] No "Grocart" references anywhere in the project
- [x] Exactly one store: "Uzhavar Pay"
- [x] Exactly 18 catalog items with specified prices and units (₹/kg, Lemon ₹10 each)
- [x] Add-to-cart, quantity changes, checkout totals, order creation tested (25/25 backend tests pass)
- [x] Rider assignment, order status updates, authorization boundaries tested
- [x] Website and mobile app builds compile without errors
- [x] Security audit: 0 vulnerabilities
- [x] Deployment instructions, env examples, and launch checklist provided
