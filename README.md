# MangaVault

Next.js 16 manga platform with JWT auth, admin CRUD, subscription-aware chapter access, and Stripe billing.

## Setup

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Visit `http://localhost:3000`.

## Required Env Vars

```bash
DATABASE_URL=""
JWT_SECRET="your_super_secret_jwt_key_here"
JWT_EXPIRES_IN="7d"
APP_URL="http://localhost:3000"

CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""

STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
STRIPE_PREMIUM_PRICE_ID=""
```

If Stripe variables are omitted, the app still builds and falls back to local plan switching. This keeps deployment safe while billing credentials are being prepared.

## Stripe Webhook

Create a Stripe webhook pointing to:

```bash
https://your-domain.com/api/stripe/webhook
```

Recommended events:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

## Test Accounts

| Role | Email | Password | Plan |
| --- | --- | --- | --- |
| Admin | `admin@manga.com` | `Admin@123456` | PREMIUM |
| User | `user@manga.com` | `User@123456` | FREE |
| Premium | `premium@manga.com` | `Premium@123456` | PREMIUM |

## Billing Routes

```bash
# Get current subscription
curl http://localhost:3000/api/subscription \
  -H "Authorization: Bearer <token>"

# Start Stripe checkout
curl -X POST http://localhost:3000/api/subscription/checkout \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"plan":"PREMIUM"}'

# Confirm Stripe return
curl -X POST http://localhost:3000/api/subscription/confirm \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"cs_test_..."}'

# Open billing portal
curl -X POST http://localhost:3000/api/subscription/portal \
  -H "Authorization: Bearer <token>"
```

## Notes

- `proxy.ts` protects `/admin`, `/manga`, `/subscription`, and private API routes.
- Stripe webhook requests are left public intentionally.
- Admin manga and chapter edit modals are internally scrollable for long forms.
