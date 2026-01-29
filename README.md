Aura & Stone
============
A two-part app: a React storefront (luxury accessories + AI stylist prompt) and a lightweight Express/Mongo API for products and orders.

Quick start
- Prereqs: Node.js + MongoDB running locally.
- Install: `npm install`
- Env: create `.env.local` with at least
  - `GEMINI_API_KEY`
  - `MONGODB_URI` (e.g., `mongodb://localhost:27017/aura_and_stone`)
  - `PORT` (optional, default 8788)
- Run backend API: `npm run server` (seeds products on first start)
- Run frontend: `npm run dev`

API (server/index.mjs)
- `GET /api/health`
- `GET /api/products`
- `POST /api/orders`  // body: {email, items[], shipping, totals, userId?}
- `GET /api/csrf`     // issues CSRF token + cookie

Frontend highlights
- React + Vite; catalog UI, cart, checkout, profile.
- MFA enforced: first successful login triggers Google Authenticator setup; later logins require TOTP.
- CSRF helper: `services/httpClient.ts` adds token header; token is stored in SameSite=Lax cookie.

Backend security
- Helmet headers
- CORS restricted to `FRONTEND_ORIGIN` (default http://localhost:5173) with credentials
- CSRF validation (header vs cookie) on state-changing requests
- Rate limiting: global 200/15min IP; `/api/auth/*` 10/15min IP
- NoSQL injection mitigation: `express-mongo-sanitize`
- Basic payload validation on orders
- Seeded products via `server/seed-data/products.json` (auto on first start; `npm run seed` to reseed)

Auth / sessions (current state)
- Frontend stores user + TOTP secret locally; login flow enforces TOTP. No server-side sessions yet (planned).

Notes / next steps
- Add server-side auth with HttpOnly cookies and TOTP verification
- Tighten CORS to your deployed origin
- Add CSP and full schema validation (zod/joi) on all endpoints
- Integrate real payments if needed (Stripe was removed)
