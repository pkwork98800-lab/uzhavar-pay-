# Uzhavar Pay launch status

Current catalog: one store named Uzhavar Pay with exactly the 18 user-specified produce entries and prices. The customer web/app catalog and shopper order catalog use the same list. Lemon is configured at ₹10 each; all other items are ₹/kg.

## Prepared in this workspace

- Vercel SPA config: `web/vercel.json` (deploy project with root directory `web`).
- Render API blueprint: repository-root `render.yaml` (service root `server`, persistent disk, `/health`).
- Web API base env example: `web/.env.example` (`VITE_API_URL`).
- Expo API env examples: `.env.example` in each app (`EXPO_PUBLIC_API_URL`).
- EAS production profiles: `eas.json` in each Expo app; bundle/package IDs are set to `com.uzhavarpay.customer` and `com.uzhavarpay.shopper`.

## Still needed to publish

- A connected Vercel account/repository and its generated deployment URL.
- Deploy the API on Render, then set the exact deployed Vercel origin in `ALLOWED_ORIGINS` and set `VITE_API_URL` in Vercel.
- An Expo/EAS account and project initialization for native Android/iOS builds; app-store submissions also require Apple and Google developer accounts.

Arena has no Render or GitHub deployment connector connected/available in this session. Vercel is not connected. No public deployment URL or native APK/AAB/IPA has been produced.

## Production blockers (not safe for real customer orders yet)

This codebase remains a functional demo. The API has no identity/authentication or role-based authorization; checkout records a demo payment method but does not process UPI/card payments; order, dispatch, shopper and admin routes are unauthenticated. The JSON-backed store is suitable for demo use, not transactional multi-user production. Before accepting real orders, add authentication/authorization, a transactional database, payment-provider integration, secrets/backup/monitoring, and legal/privacy review. Keep any immediate public deployment explicitly marked as a demo until then.
