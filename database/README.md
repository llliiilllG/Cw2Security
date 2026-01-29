# MongoDB setup for Aura & Stone

This folder contains mongosh scripts to create the database, collections, validators, and indexes for the current app scope.
The database name used is `aura_and_stone`.

## Collections
- `products`: catalog items from `constants.ts`
- `users`: customer/admin accounts, profile, and security fields
- `auth_sessions`: session tokens with expiry
- `login_attempts`: brute-force lockout tracking
- `carts`: active carts for users or guest sessions
- `orders`: checkout orders with shipping, totals, and payment snapshot
- `activity_logs`: audit log entries from `loggerService`
- `ai_sessions`: AI stylist chat history

## Usage
1. Start MongoDB locally or use a hosted MongoDB URI.
2. Initialize collections and indexes:

```bash
mongosh "mongodb://localhost:27017" database/init.mjs
```

3. Seed the product catalog:

```bash
mongosh "mongodb://localhost:27017" database/seed-products.mjs
```

## Notes
- Validators follow the shapes used in `types.ts` and the checkout/auth flows.
- TTL indexes are included for `auth_sessions` (expires at `expiresAt`) and `login_attempts` (24 hours after `updatedAt`).
- Field names mirror the frontend data structures to minimize mapping overhead.
