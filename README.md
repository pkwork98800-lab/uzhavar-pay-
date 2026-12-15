# Uzhavar Pay

Uzhavar Pay is a grocery ordering and delivery product with a customer experience, shopper/rider app, store portal, and admin console. It uses the approved Uzhavar Pay visual identity, English as the default language, and an English–தமிழ் switcher.

## Workspace layout

- `web/` — React web suite (customer, shopper, store, admin modules), Vite + React Router.
- `server/` — Express API with SQLite production database, JWT auth, role-based authorization, rate limiting, audit trail, SSE live updates, and migrations.
- `apps/customer-app/` — Expo / React Native customer app (Android & iOS).
- `apps/shopper-app/` — Expo / React Native shopper / rider app (Android & iOS).
- `design/` — approved logo and UI reference designs.
- `web/public/products/` — local product image assets; `product_image_sources.json` records image source/license metadata for review.

## Uzhavar Pay store menu

The customer catalog contains one store, **Uzhavar Pay**, and only these 18 items. Prices are ₹ per kg except lemon at ₹10 each: Tomato 35, Brinjal 65, Small onion 80, Big onion 70, Beetroot 60, Carrot 55, Beans 110, Potato 34, Green chilli 45, Cabbage 30, Ginger 80, Coconut 65, Lady's finger 45, Radish 35, Drumstick 90, Pumpkin 20, Ridge gourd 55, Lemon 10. The same single-store catalog is used by the customer and shopper apps and web suite.

## Run locally

```bash
# Terminal 1: API
cd server
npm ci
npm start

# Terminal 2: web suite
cd web
npm ci
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` and `/events` to the local API.

The API seeds the single Uzhavar Pay store with the 18 catalog items on first start. Default admin: `admin@uzhavarpay.in` / `Admin@12345` (change on first login).

### Expo apps on a device

Set `EXPO_PUBLIC_API_URL` to an API URL reachable from the phone, then start Expo:

```bash
cd apps/customer-app
EXPO_PUBLIC_API_URL=http://<LAN-IP>:8080 npx expo start
```

Repeat from `apps/shopper-app` for the shopper app. Expo web builds can be generated with `npx expo export --platform web` from either app folder.

## Tests

```bash
cd server
npm test
```

25 backend tests covering auth, catalog, orders, totals, rider workflow, admin assignment, and authorization boundaries.

```bash
cd server
npm audit
```

0 vulnerabilities found.

## Builds

```bash
cd web
npm run build          # production website bundle

cd apps/customer-app
npx expo export --platform web   # customer app web export

cd apps/shopper-app
npx expo export --platform web   # shopper app web export
```

Native iOS/Android builds require EAS:
```bash
cd apps/customer-app  # or apps/shopper-app
npx eas build --platform all --profile production
```

## Deployment

See **DEPLOYMENT.md** for environment variables, Render/Vercel/EAS deployment steps, security summary, and the launch checklist.

### Deployment status

The public deployment is **not live** until you:
1. Deploy the API on Render with env vars set.
2. Deploy the website on Vercel with `VITE_API_URL` set.
3. Restrict `ALLOWED_ORIGINS` to the Vercel URL and redeploy the API.
4. (Mobile) Connect an Expo/EAS account and build with `eas build`.

Do not claim the app is in the App Store/Google Play or that the website is public until those steps are verified.

### Production-readiness

The backend now uses a SQLite production database (with migrations and WAL mode), JWT authentication, role-based authorization, rate limiting, input validation, secure secret handling, audit logging, and error handling/monitoring.

Online payments (UPI/card) are **not yet integrated** — checkout shows them as options but records them as `pending` until a real payment provider is configured. COD is fully functional (marked paid on delivery). Supply provider credentials before enabling online payments for real orders.
