# Transport Marketplace Bangladesh (TMBD)

A working marketplace where product sellers post transport orders and transporters bid on them.
Sellers accept exactly one bid, the transporter runs the pickup → delivery lifecycle with photo
proof, and the seller confirms and reviews. Paid transporter plans are bought through a signed,
idempotent payment flow. Admin staff verify accounts, documents and vehicles.

- English / বাংলা interface (cookie-based switcher), BDT (৳), Bangladesh division/district data.
- Responsive web app, installable PWA (manifest + service worker), no native app.
- Server-enforced roles and record ownership; no demo data in dashboards.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 3, lucide-react icons |
| Database | SQLite through the built-in `node:sqlite` module (`data/app.db`) |
| Auth | Own session table + `httpOnly` cookie, bcrypt password hashes, hashed OTPs, login and OTP rate limits |
| Validation | zod + per-action field checks |
| Payments | Built-in sandbox gateway with an HMAC-signed server-to-server callback |

Requires Node.js 24 or newer (for `node:sqlite`).

## Run locally

```bash
npm install
cp .env.example .env      # change the secrets and the admin password
npm run dev               # http://localhost:3000
```

The first request creates `data/app.db`, seeds divisions/districts, categories, vehicle types,
plans, settings, FAQs, content pages and the admin account.

Default admin (override with `ADMIN_EMAIL` / `ADMIN_PASSWORD` before the first start):

```
admin@tmbd.local / Admin@12345
```

Production:

```bash
npm run build
npm start
```

## Environment variables

| Name | Default | Purpose |
| --- | --- | --- |
| `DATA_DIR` | `./data` | SQLite file and uploaded files |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` | see `.env.example` | Seeded admin account (first run only) |
| `OTP_SECRET`, `FILE_TOKEN_SECRET`, `GATEWAY_CALLBACK_SECRET` | dev values | Signing secrets — set real random values in production |
| `OTP_DELIVERY` | `screen` | `screen` prints OTP codes on the verify page (testing). `sms` hides them once a real provider is wired |
| `PAYMENT_GATEWAY` | `sandbox` | `sandbox` uses the built-in test gateway |

## Roles and flows

**Seller** — register with NID document → verify mobile + email OTP → admin review → post orders
(draft or published) → compare bids → accept one → confirm delivery → review the transporter.

**Transporter** — register with NID front/back, trade licence, vehicle papers and photos → verify →
admin review (approving the account approves its pending vehicles) → bid on matching open orders →
schedule pickup → confirm pickup with photo → start transport → mark delivered with photo and
receiver details → buy a plan.

**Admin** — dashboard, account and document verification, vehicle verification, orders, bids,
deliveries, subscriptions, payments, reports, catalog (categories, vehicle types), locations,
reviews, disputes, content, settings, admins, activity log.

### Bid rules

- One active bid per transporter per order — enforced by a partial unique index
  (`uq_one_active_bid`), so a second insert fails even under concurrency.
- Competitor prices are never shown to transporters; a transporter only sees its own bid.
- Accepting is atomic: a write transaction checks the order status, re-checks that no assignment
  exists, marks the chosen bid `accepted`, the others `not_selected`, writes the assignment and
  moves the order to `assigned`. `order_assignments.order_id` and `.bid_id` are unique.
- The lowest price never wins automatically; only the seller's explicit accept assigns the order.

### Order lifecycle

`draft → open_for_bidding → (bidding_closed) → assigned → pickup_scheduled → picked_up →
in_transit → delivered → completed`, plus `cancelled`, `expired`, `disputed`, `failed_delivery`.
Every transition is validated against `TRANSITIONS` in `lib/orders.ts` and written to
`order_status_history`; pickup and delivery status changes and their proof rows are committed in
one transaction.

## Payments

`lib/subscriptions.ts` contains the gateway adapter. The sandbox flow:

1. `buyPlanAction` creates a `pending` transaction and redirects to `/pay/<ref>`.
2. The sandbox page posts back to the server, which builds an HMAC signature and calls
   `/api/v1/payments/callback` exactly like a real gateway would.
3. `settleTransaction` verifies the signature, refuses amount/status mismatches, and settles inside
   one transaction: transaction row → subscription → invoice (one invoice per transaction, replays
   return the same result).

For a live gateway (SSLCommerz, bKash), keep the callback contract and replace only `createCheckout`
(redirect URL) and the callback payload mapping. Serve the app over HTTPS and put
`GATEWAY_CALLBACK_SECRET` in the deployment environment.

## Security notes

- Roles and ownership are checked in server components/layouts and again in every server action
  (`requireApiRole` + explicit `seller_id` / `transporter_id` filters).
- Private uploads (NID, trade licence, proofs) are stored outside `public/` and served only through
  `/api/files/<id>`, which checks the session, the role and the record ownership; admin document
  views are written to the activity log. Anonymous requests get `401`.
- Passwords are bcrypt hashes; OTPs are stored hashed with expiry and attempt limits; login and OTP
  endpoints are rate limited per key in the `rate_limits` table.
- Payment callbacks require a valid HMAC signature and are idempotent.
- Admin actions are recorded in `admin_activity_logs` (actor, action, target, note, time).
- Set a real admin password and the three secrets before going live, and keep `data/` out of Git
  (already in `.gitignore`).

## Operations

- Backup: stop writes or copy safely with SQLite tooling, then archive `data/` (database + uploads).
  `sqlite3 data/app.db ".backup 'backup.db'"` works while the app runs; copy `data/uploads/` too.
- Restore: stop the server, put the database file and uploads back in `data/`, start again.
- Reset to an empty marketplace: `npm run db:reset` and restart (re-seeds reference data + admin).

## Automated checks

No browser is needed; the scripts drive the real forms over HTTP (server actions with progressive
enhancement), so they exercise validation, permissions, transactions and the database.

```bash
npm run typecheck
npm run build
node scripts/e2e-http-1.mjs   # registration, OTP, admin approval (writes tmp/e2e-http-1.json)
node scripts/e2e-http-2.mjs   # order → bid → accept → delivery → review → subscription payment
node scripts/e2e-security.mjs # role isolation, private files, callback signature + replay
```

They create test accounts in `data/app.db`; run `npm run db:reset` afterwards for an empty install.

## Known limitations

- Upazila lists are seeded for a subset of districts; the field is optional where no list exists.
- `OTP_DELIVERY=screen` shows codes on the verify page — replace with a real SMS/email provider
  (`lib/auth.ts: issueOtp`) before launch.
- SMS/email notifications are written to the in-app notification table only.
- Admins share one permission level; there are no separate moderator roles.
- Live payment gateway credentials are not included; the sandbox gateway is the tested path.
- Freight is paid seller → transporter directly; the platform never holds the freight money.
