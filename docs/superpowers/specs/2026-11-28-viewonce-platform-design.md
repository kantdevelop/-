# View Once platform — design

2026-11-28 · supersedes `2026-11-28-manual-payment-gate-design.md`

## Intent

Turn the open bot into a small paid product: people sign up with email and
password, verify the email, buy a 30-day plan for one WhatsApp number by manual
bank transfer, the operator approves the transfer, and the buyer links that
number by pairing code. An account can hold several numbers at once, each on its
own clock.

## Goals

- Signup → verify → login → buy → approve → link, without the operator touching
  anything except the approval.
- Unverified accounts cannot log in; unapproved or expired numbers cannot obtain
  a pairing code, including by calling the API directly.
- An account can buy for a second number, and can renew an existing one.
- Expiry is enforced by the bot, not by hiding buttons.
- One deploy target for state (Railway bot + SQLite volume), one for UI (Vercel).

## Non-goals

- Automatic payment detection, webhooks, provider SDKs.
- Products table / multiple products. One product, defined in config.
- Firebase, Auth0, or any hosted auth. No Next API routes.
- Email for anything except verification and password reset.
- Refunds, trials, coupons, invoices, admin-created accounts.

## Anti-goals

- Plaintext passwords, or the Gmail app password reachable from the browser.
- An approval state reachable by editing a URL or replaying a request.
- Expiry enforced only in the UI while the socket keeps running.

## Constraints

- Web on Vercel (`apps/web`, Next 15), bot on Railway (`apps/bot`, Express,
  Prisma + SQLite at `/app/data/dev.db`). Vercel cannot reach the volume, so all
  state and all auth live in the bot. The browser talks to the bot directly with
  CORS (already `*`).
- No cross-site cookies: auth is a bearer token in `localStorage`.
- Price ₦5,000, plan 30 days, both configurable by env.
- `apps/web` is not deployable yet (no `layout.tsx`, `tsconfig.json`,
  `next.config`); scaffolding is part of this work. First Vercel deploy is the
  operator's step.
- Gmail SMTP limits (~500 recipients/day on a free account) are the only
  throttle; fine for verification and reset mail.

## Approaches considered

- **A. Web on Vercel, state and auth in the bot (chosen).** One source of truth,
  reuses the volume, no new deployable.
- **B. Move web to Railway, one Next app.** Loses Vercel and puts Baileys sockets
  in a process that restarts on every UI change.
- **C. Separate payments/auth service.** A third deployable for one product.

Email: Nodemailer to `smtp.gmail.com` with a Gmail account + app password,
adapted from the operator's reference implementation. Not Firebase: it would add
a third-party auth system beside the one we already need, and the reference
snippet's Firebase parts are specific to a different project.

## Data model

New models (one migration), existing `User`/`Session` unchanged:

```prisma
model Account {
  id            String      @id @default(uuid())
  email         String      @unique   // stored lowercased
  passwordHash  String                // scrypt$N$salt$hash
  emailVerified Boolean     @default(false)
  createdAt     DateTime    @default(now())
  orders        Order[]
  tokens        AuthToken[]
}

model AuthToken {
  id        String   @id @default(uuid())
  tokenHash String   @unique          // sha256 of the raw token
  kind      String                    // session | verify | reset
  accountId String
  account   Account  @relation(fields: [accountId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
  @@index([accountId, kind])
}

model Order {
  id          String    @id @default(uuid())
  accountId   String
  account     Account   @relation(fields: [accountId], references: [id], onDelete: Cascade)
  phoneNumber String                  // bare digits, e.g. 2348012345678
  reference   String                  // transfer reference typed by the buyer
  amount      Int                     // naira, copied from config
  status      String    @default("pending") // pending | approved | rejected
  createdAt   DateTime  @default(now())
  approvedAt  DateTime?
  expiresAt   DateTime?               // approvedAt + PLAN_DAYS
  @@index([phoneNumber, status])
  @@index([accountId])
}
```

`User.phoneNumber` keeps `<digits>@s.whatsapp.net`; orders store bare digits.

## Auth

Passwords: `scrypt` from `node:crypto`, 16-byte random salt, stored as
`scrypt$<saltHex>$<hashHex>`; compare with `timingSafeEqual`.

Tokens: 32 random bytes, base64url. The client holds the raw token; the DB holds
only `sha256(token)`. Session 30 days, verify 24 hours, reset 1 hour. Sending a
new token of a kind deletes the previous ones of that kind for the account.

Endpoints (all JSON, CORS):

- `POST /api/auth/signup` `{ email, password }` → 201. Password ≥ 8 chars, email
  lowercased. Duplicate email returns 201 with no hint (same body as success).
  Creates a `verify` token and emails `${WEB_URL}/verify?token=…`.
- `POST /api/auth/verify` `{ token }` → marks verified, deletes the token.
- `POST /api/auth/login` `{ email, password }` → `{ token, account }` or 401.
  Unverified → 403 `{ error: "verify" }`.
- `POST /api/auth/forgot` `{ email }` → always 200; if the account exists, sends
  `${WEB_URL}/reset?token=…`.
- `POST /api/auth/reset` `{ token, password }` → updates the hash and deletes
  every session token for that account.
- `POST /api/auth/resend` `{ email }` → new verify token, rate limited per IP.
- `GET /api/auth/me` (Bearer) → `{ account, orders }` with computed `daysLeft`
  and `linked` per order.

Bearer failures are `401`; the web clears the token and redirects to `/login`.

## Orders

Product config lives in one place in the bot:
`{ id: "viewonce", name: "View Once Opener", price: 5000, currency: "NGN", days: 30 }`,
read from `PRICE` / `PRICE_CURRENCY` / `PLAN_DAYS`.

- `GET /api/products` → the single product. Public.
- `GET /api/config` → `{ bankName, accountName, accountNumber, product }`. Public;
  these are shown to buyers.
- `POST /api/orders` (Bearer) `{ dialCode, nationalNumber, reference }`
  - `dialCode` is bare digits (`"234"`), `nationalNumber` is what the buyer typed
    (`"08012345678"`). The server strips leading zeros from the national part and
    joins: `234` + `8012345678` → `2348012345678`. Requires 8-15 digits after the
    join; reference ≥ 4 chars. The dial-code table lives in the web app; the bot
    only receives the code.
  - **Reservation:** if any other account holds a `pending` order, or an
    `approved` unexpired one, for that number → 409 `{ error: "number_active" }`.
    Pending reserves the number so two buyers cannot both transfer for it.
  - If the same account already has a pending order for that number, return it.
  - Rate limited per IP.
- `GET /api/orders` (Bearer) → own orders, newest first.
- `GET /api/orders/:id` (Bearer, owner) → `{ id, phoneNumber, status, createdAt,
  approvedAt, expiresAt, daysLeft, linked }`. `linked` is true only when this
  order is the governing active one and its number is connected; a pending
  renewal of an already-linked number reports `linked: false`.
- `POST /api/orders/:id/code` (Bearer, owner, `approved`, not expired)
  - In-memory session linked → `{ alreadyLinked: true }`, socket untouched.
  - Credentials exist but the socket is not connected (renewal after expiry, or
    restore still in flight) → start the socket and return `{ reconnecting: true }`;
    the page polls `/api/orders/:id` until `linked`. Never wait for a QR here.
  - No credentials yet → start the socket, wait for the QR handshake, request a
    pairing code, return `{ pairingCode }`. A repeat call re-issues: the old
    socket is torn down and `creds.registered` is still false.
  - Unregistered sockets stop reconnecting after 3 attempts; only `/code`
    restarts them.

Renewal is `POST /api/orders/:id/renew` (Bearer, owner) `{ reference }` → a new
`pending` order for the same number, so the web never has to split a stored
number back into dial code and national part. It runs the same reservation
check. **An early renewal stacks:** the new `expiresAt` is `max(now, current
expiresAt) + PLAN_DAYS`, so no paid days are burned. If the buyer renews after
expiry, it is simply `now + PLAN_DAYS`. Only the newest approved order for a
number governs the socket. The web's renew button calls this without showing a
number field; "buy for another number" shows the field.

## Admin

Header `x-admin-password`, compared to `ADMIN_PASSWORD` with a constant-time
compare, `app.set('trust proxy', 1)` so `req.ip` is the buyer. Wrong password is
401; attempts rate limited per IP.

- `GET /api/admin/orders?status=pending|approved|rejected` → newest first, with
  account email and days left.
- `POST /api/admin/orders/:id/approve` → re-checks the reservation (another
  account may have been approved first) and returns 409 if so; otherwise
  `approvedAt = now`, `expiresAt = max(now, any current expiry) + PLAN_DAYS`,
  status `approved`.
- `POST /api/admin/orders/:id/reject` → status `rejected`.

## Expiry

- Boot: restore only numbers that have an approved, unexpired order.
- Hourly: end sockets whose number has no approved, unexpired order, remove them
  from the map, set the `Session` row to `expired`.
- `/code` refuses expired orders. The web shows "expired" and a Renew button.
- Credentials are kept, so renewing reconnects without re-pairing.

## Email

`apps/bot/mail.js`, used only server-side:

- Lazy singleton transporter, `service: "gmail"`, `GMAIL_USER` +
  `GMAIL_APP_PASSWORD`.
- If `GMAIL_APP_PASSWORD` is unset, log the subject and text instead of sending
  (local dev) and return `{ ok: true }`.
- `sendMail` returns `{ ok, error }`; callers must check it and surface a 502.
- Templates in `apps/bot/mail-templates.js`: `verification` and `reset`, each
  returning `{ subject, html, text }`, table layout with inline styles, every
  interpolation escaped, subject whitespace collapsed (header-injection guard).
- `from` is always `GMAIL_USER`.

## Web

Next 15 app router, client components, `NEXT_PUBLIC_BACKEND_URL`, token in
`localStorage`, one small `api()` helper that attaches the Bearer and clears it
on 401.

- `/` — landing: what it does, ₦5,000 / 30 days, CTA to `/market`.
- `/market` — one product card → `/buy`.
- `/signup`, `/login`, `/verify`, `/forgot`, `/reset`.
- `/buy` — bank details from `/api/config`, country select with dial codes,
  number, reference. `?renew=<orderId>` pre-fills and hides the number field.
- `/orders` — every number on the account: status, days left, linked, renew,
  "buy for another number".
- `/orders/[id]` — status machine `pending` → `approved` (auto-fetch code once) →
  `linked`, WhatsApp instructions, days left, renew when expired/rejected.
- `/admin` — password in memory, tabs, approve/reject.

No auth cookies, no server actions, no Next API routes.

## Security notes

- Admin password and Gmail app password exist only in Railway env and the admin's
  browser memory; never in `NEXT_PUBLIC_*`.
- Order ids are UUIDs and every order endpoint checks ownership.
- Rate limits are in-memory per IP and reset on deploy; enough for v1.
- Reset invalidates all sessions for the account.
- Signup and forgot do not reveal whether an email exists.

## Env

Bot (Railway): `ADMIN_PASSWORD`, `BANK_NAME`, `ACCOUNT_NAME`, `ACCOUNT_NUMBER`,
`PRICE=5000`, `PRICE_CURRENCY=NGN`, `PLAN_DAYS=30`, `GMAIL_USER`,
`GMAIL_APP_PASSWORD`, `WEB_URL`, plus the existing `DATABASE_URL`, `DATA_DIR`,
`NODE_ENV`.

Web (Vercel): `NEXT_PUBLIC_BACKEND_URL`.

## Rollout

- `POST /api/link` is removed and `apps/web/app/page.tsx` is replaced, so the
  current free path stops working on deploy. Intended.
- There are no real customers yet: the only existing rows are the dummy
  `15555550100` user and sessions created while wiring the bot. They are deleted
  as part of this work; no backfill or grace period.
- `frontend/index.html` and `viewonce-bot/` are already dead and stay untouched.

## Left to the builder

- Country list contents and ordering.
- Copy, styling, and whether `/` and `/market` stay separate.
- Exact rate-limit numbers and the scrypt cost parameters.
- Whether the admin page shows a rejected/approved history longer than the last
  page of results.
