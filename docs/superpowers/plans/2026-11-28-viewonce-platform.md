# View Once platform — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the open View Once bot into a paid product: email accounts, a one-product marketplace, manual bank-transfer approval, and 30-day per-number access enforced by the bot.

**Architecture:** All state and auth live in the existing Express bot on Railway (Prisma + SQLite on the volume). The Next 15 app on Vercel is a pure client that calls the bot's JSON API with a bearer token from `localStorage`. Email goes out through Nodemailer + Gmail SMTP from the bot only.

**Tech Stack:** Node 22, Express 4, Prisma 6 / SQLite, Nodemailer, Next 15 / React 19, `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-28-viewonce-platform-design.md`

## Global Constraints

- Bot stays CommonJS. No new runtime dependency except `nodemailer`.
- Node 22 in Docker (already `node:22-alpine`).
- Money is integer naira. No floats anywhere.
- Every secret comes from env. Nothing secret may be named `NEXT_PUBLIC_*`.
- CORS stays `app.use(cors())` with `*`; auth is a bearer token, never a cookie.
- Passwords: `scrypt`, stored as `scrypt$<saltHex>$<hashHex>`, compared with `timingSafeEqual`.
- Tokens: 32 random bytes base64url to the client; only `sha256` stored. Session 30 d, verify 24 h, reset 1 h.
- Plan length 30 days, price 5000 NGN, both from env with those defaults.
- Order statuses are exactly `pending`, `approved`, `rejected`.
- All timestamps are `DateTime` in the DB; comparisons in JS use `Date` objects.
- The bot is the only writer of the DB. The web never talks to SQLite.

## Review Focus

- A national number typed with a trunk zero (`08012345678`) must become `2348012345678`, never `23408012345678`.
- An unverified account must never receive a session token from `/api/auth/login`.
- Renewing an expired number whose WhatsApp credentials already exist must return `reconnecting` immediately, never wait for a QR or time out.
- A second account buying a number that already has a `pending` order must get 409 before transferring money.
- `/code` on an expired or rejected order must be refused even though credentials exist on disk.

---

### Task 1: Schema and migration

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261128000000_accounts_orders/migration.sql`

**Interfaces:**
- Produces: models `Account { id, email, passwordHash, emailVerified, createdAt }`, `AuthToken { id, tokenHash, kind, accountId, expiresAt, createdAt }`, `Order { id, accountId, phoneNumber, reference, amount, status, createdAt, approvedAt, expiresAt }`.

- [ ] **Step 1: Add the three models**

Append to `prisma/schema.prisma` exactly the models from the spec's "Data model" section, with `@@index([accountId, kind])` on `AuthToken` and `@@index([phoneNumber, status])`, `@@index([accountId])` on `Order`. `Account.email` is `@unique`.

- [ ] **Step 2: Generate the incremental migration SQL**

```bash
rm -f /tmp/opencode/cur.db
DATABASE_URL=file:/tmp/opencode/cur.db npx --yes prisma@6.0.0 migrate deploy
npx --yes prisma@6.0.0 migrate diff --from-url file:/tmp/opencode/cur.db \
  --to-schema-datamodel prisma/schema.prisma --script
```

Expected: SQL creating `Account`, `AuthToken`, `Order` and their indexes only — no `User`/`Session` statements.

- [ ] **Step 3: Save it as the new migration**

Put the output in `prisma/migrations/20261128000000_accounts_orders/migration.sql`.

- [ ] **Step 4: Verify a fresh database migrates cleanly**

```bash
rm -f /tmp/opencode/fresh.db
DATABASE_URL=file:/tmp/opencode/fresh.db npx --yes prisma@6.0.0 migrate deploy
```

Expected: both migrations applied, exit 0.

- [ ] **Step 5: Commit**

```bash
git add prisma/schema.prisma prisma/migrations
git commit -m "feat(db): add account, token and order models"
```

---

### Task 2: Password hashing

**Files:**
- Create: `apps/bot/password.js`
- Test: `apps/bot/test/password.test.js`
- Modify: `apps/bot/package.json` (add `"test": "node --test"`)

**Interfaces:**
- Produces: `hashPassword(password: string): string`, `verifyPassword(password: string, stored: string): boolean`.

- [ ] **Step 1: Write the failing test**

```js
const test = require('node:test');
const assert = require('node:assert');
const { hashPassword, verifyPassword } = require('../password');

test('round trips a password', () => {
  const stored = hashPassword('correct horse');
  assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.equal(verifyPassword('correct horse', stored), true);
});

test('rejects the wrong password and malformed hashes', () => {
  const stored = hashPassword('correct horse');
  assert.equal(verifyPassword('wrong horse', stored), false);
  assert.equal(verifyPassword('correct horse', 'not-a-hash'), false);
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test apps/bot/test/password.test.js`
Expected: FAIL, cannot find module `../password`.

- [ ] **Step 3: Implement `apps/bot/password.js`**

```js
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');

const KEYLEN = 32;

function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEYLEN);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [scheme, saltHex, keyHex] = String(stored).split('$');
  if (scheme !== 'scrypt' || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  if (expected.length !== KEYLEN) return false;
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), KEYLEN);
  return timingSafeEqual(actual, expected);
}
```

- [ ] **Step 4: Run the test**

Run: `node --test apps/bot/test/password.test.js`
Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add apps/bot/password.js apps/bot/test/password.test.js apps/bot/package.json
git commit -m "feat(auth): scrypt password hashing"
```

---

### Task 3: Phone normalisation and order rules

**Files:**
- Create: `apps/bot/orders.js`
- Test: `apps/bot/test/orders.test.js`

**Interfaces:**
- Produces: `normalizePhone(dialCode, nationalNumber): string|null`, `isActive(order, now): boolean`, `governingOrder(orders, now): Order|null`, `findBlocker(orders, accountId, now): Order|null`, `nextExpiry(orders, now, planDays): Date`, `orderView(order, orders, now, linked): { id, phoneNumber, status, createdAt, approvedAt, expiresAt, daysLeft, linked }`.

- [ ] **Step 1: Write the failing tests**

```js
const test = require('node:test');
const assert = require('node:assert');
const { normalizePhone, isActive, governingOrder, findBlocker, nextExpiry, orderView } = require('../orders');

const day = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-28T12:00:00Z');
const order = (over = {}) => ({ id: 'o1', accountId: 'a1', phoneNumber: '2348012345678',
  status: 'approved', expiresAt: new Date(now.getTime() + 10 * day), ...over });

test('joins dial code and strips the trunk zero', () => {
  assert.equal(normalizePhone('234', '08012345678'), '2348012345678');
  assert.equal(normalizePhone('234', '8012345678'), '2348012345678');
  assert.equal(normalizePhone('1', '4155552671'), '14155552671');
  assert.equal(normalizePhone('234', '123'), null);
  assert.equal(normalizePhone('', '8012345678'), null);
  assert.equal(normalizePhone('234', '8012 345 678'), '2348012345678');
});

test('active means approved and not expired', () => {
  assert.equal(isActive(order(), now), true);
  assert.equal(isActive(order({ expiresAt: new Date(now.getTime() - 1) }), now), false);
  assert.equal(isActive(order({ status: 'pending' }), now), false);
});

test('governing order is the active one with the latest expiry', () => {
  const later = order({ id: 'o2', expiresAt: new Date(now.getTime() + 40 * day) });
  assert.equal(governingOrder([order(), later], now).id, 'o2');
  assert.equal(governingOrder([order({ status: 'rejected' })], now), null);
});

test('a pending or active order from another account blocks', () => {
  assert.equal(findBlocker([order({ status: 'pending' })], 'a2', now).id, 'o1');
  assert.equal(findBlocker([order()], 'a2', now).id, 'o1');
  assert.equal(findBlocker([order()], 'a1', now), null);
  assert.equal(findBlocker([order({ expiresAt: new Date(now.getTime() - 1) })], 'a2', now), null);
});

test('renewal stacks on the current expiry', () => {
  const expiry = nextExpiry([order()], now, 30);
  assert.equal(expiry.getTime(), now.getTime() + 40 * day);
  assert.equal(nextExpiry([], now, 30).getTime(), now.getTime() + 30 * day);
});

test('only the governing order reports linked', () => {
  const active = order();
  const renewal = order({ id: 'o2', status: 'pending', expiresAt: null });
  assert.equal(orderView(active, [active, renewal], now, true).linked, true);
  assert.equal(orderView(renewal, [active, renewal], now, true).linked, false);
  assert.equal(orderView(active, [active], now, true).daysLeft, 10);
  assert.equal(orderView(active, [active], now, true).status, 'approved');
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test apps/bot/test/orders.test.js`
Expected: FAIL, cannot find module `../orders`.

- [ ] **Step 3: Implement `apps/bot/orders.js`**

```js
const DAY_MS = 24 * 60 * 60 * 1000;

function normalizePhone(dialCode, nationalNumber) {
  const dial = String(dialCode ?? '').replace(/\D/g, '');
  const national = String(nationalNumber ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (!dial || !national) return null;
  const joined = dial + national;
  return joined.length >= 8 && joined.length <= 15 ? joined : null;
}

function isActive(order, now) {
  return order.status === 'approved' && !!order.expiresAt && order.expiresAt > now;
}

function governingOrder(orders, now) {
  const active = orders.filter((order) => isActive(order, now));
  active.sort((a, b) => b.expiresAt - a.expiresAt);
  return active[0] ?? null;
}

function findBlocker(orders, accountId, now) {
  return orders.find((order) => order.accountId !== accountId &&
    (order.status === 'pending' || isActive(order, now))) ?? null;
}

function nextExpiry(orders, now, planDays) {
  const governing = governingOrder(orders, now);
  const base = governing ? governing.expiresAt : now;
  return new Date(Math.max(base.getTime(), now.getTime()) + planDays * DAY_MS);
}

function orderView(order, orders, now, linked) {
  const governing = governingOrder(orders, now);
  const expiresAt = order.expiresAt ?? null;
  return {
    id: order.id,
    phoneNumber: order.phoneNumber,
    status: order.status,
    createdAt: order.createdAt,
    approvedAt: order.approvedAt ?? null,
    expiresAt,
    daysLeft: expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / DAY_MS)) : 0,
    linked: !!linked && !!governing && governing.id === order.id
  };
}
```

- [ ] **Step 4: Run the tests**

Run: `node --test apps/bot/test/orders.test.js`
Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add apps/bot/orders.js apps/bot/test/orders.test.js
git commit -m "feat(orders): phone normalisation and reservation rules"
```

---

### Task 4: Mail transport and templates

**Files:**
- Create: `apps/bot/mail.js`, `apps/bot/mail-templates.js`
- Test: `apps/bot/test/mail.test.js`
- Modify: `apps/bot/package.json` (add `nodemailer` dependency)

**Interfaces:**
- Produces: `sendMail({ to, subject, html, text }): Promise<{ ok: boolean, error?: string }>`, `verificationEmail({ link }): { subject, html, text }`, `resetEmail({ link }): { subject, html, text }`, `escapeHtml(value): string`.

- [ ] **Step 1: Write the failing tests**

```js
const test = require('node:test');
const assert = require('node:assert');
const { escapeHtml } = require('../mail');
const { verificationEmail, resetEmail } = require('../mail-templates');

test('escapes interpolated markup', () => {
  assert.equal(escapeHtml('<a & b>'), '&lt;a &amp; b&gt;');
});

test('verification mail carries the link in html and text', () => {
  const mail = verificationEmail({ link: 'https://app.test/verify?token=abc' });
  assert.match(mail.subject, /verify/i);
  assert.ok(mail.html.includes('https://app.test/verify?token=abc'));
  assert.ok(mail.text.includes('https://app.test/verify?token=abc'));
  assert.equal(/[\r\n]/.test(mail.subject), false);
});

test('reset mail carries the link', () => {
  const mail = resetEmail({ link: 'https://app.test/reset?token=xyz' });
  assert.ok(mail.html.includes('https://app.test/reset?token=xyz'));
  assert.ok(mail.text.includes('https://app.test/reset?token=xyz'));
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node --test apps/bot/test/mail.test.js`
Expected: FAIL, cannot find module `../mail`.

- [ ] **Step 3: Implement `apps/bot/mail.js`**

Lazy singleton `nodemailer.createTransport({ service: 'gmail', auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } })`. If `GMAIL_APP_PASSWORD` is unset, `console.log` the subject and text and return `{ ok: true }`. If `GMAIL_USER` is unset, return `{ ok: false, error: 'GMAIL_USER is not set.' }`. Wrap `sendMail` in try/catch returning `{ ok: false, error }`. Export `escapeHtml` too.

- [ ] **Step 4: Implement `apps/bot/mail-templates.js`**

Two functions returning `{ subject, html, text }`. HTML is a `<table role="presentation">` with inline styles only; both links go through `escapeHtml`. Subject is a single line.

- [ ] **Step 5: Run the tests**

Run: `node --test apps/bot/test/mail.test.js`
Expected: PASS, 3 tests.

- [ ] **Step 6: Commit**

```bash
git add apps/bot/mail.js apps/bot/mail-templates.js apps/bot/test/mail.test.js apps/bot/package.json
git commit -m "feat(mail): gmail smtp transport and email templates"
```

---

### Task 5: Auth tokens

**Files:**
- Create: `apps/bot/tokens.js`

**Interfaces:**
- Consumes: `prisma` from `@viewonce/db`.
- Produces: `createToken(kind, accountId, ttlMs): Promise<string>`, `consumeToken(rawToken, kind): Promise<string|null>`, `findSession(rawToken): Promise<{ id, accountId }|null>`, `revokeSessions(accountId): Promise<void>`.

- [ ] **Step 1: Implement**

`createToken` deletes existing tokens of that kind for the account, generates `randomBytes(32).toString('base64url')`, stores `sha256` hex with `expiresAt = new Date(Date.now() + ttlMs)`, returns the raw token. `consumeToken` looks up by hash and kind, deletes it, returns `accountId` when `expiresAt > now`, else `null`. `findSession` is the same lookup without deleting, kind `session`. `revokeSessions` deletes all `session` tokens for the account.

- [ ] **Step 2: Smoke-check the module loads**

Run: `node -e "require('./apps/bot/tokens')"`
Expected: exit 0. DB-backed behaviour is exercised by the curl steps in Task 7.

- [ ] **Step 3: Commit**

```bash
git add apps/bot/tokens.js
git commit -m "feat(auth): opaque bearer tokens"
```

---

### Task 6: Extract the bot engine

**Files:**
- Create: `apps/bot/bot.js`
- Modify: `apps/bot/index.js` (import from `bot.js`, drop the moved code)

**Interfaces:**
- Produces: `startBot(userId, { requestCode }): Promise<{ state: 'linked'|'reconnecting'|'code', pairingCode?: string }>`, `stopBot(userId)`, `isLinked(userId): boolean`, `restoreSessions(): Promise<void>`, `sweepExpired(): Promise<void>`.

- [ ] **Step 1: Move the existing engine into `bot.js`**

Move `sessions`, `startBot`, `handleViewOnce` and the listeners from `index.js`. Keep `Browsers.ubuntu('Chrome')`, the 3-attempt cap for unregistered sockets, and the 20 s QR timeout.

- [ ] **Step 2: Make the three outcomes explicit**

`startBot` returns `{ state: 'linked' }` when the in-memory session is already linked (socket untouched), `{ state: 'reconnecting' }` when `creds.registered` is true (start the socket, do not wait for QR), and `{ state: 'code', pairingCode }` when it waited for the QR and requested a code.

- [ ] **Step 3: Keep `/api/status/:userId` working**

`index.js` keeps the route, now backed by `isLinked`.

- [ ] **Step 4: Smoke-test**

Run the server and `curl localhost:3100/api/status/00000000-0000-0000-0000-000000000000` → `{"linked":false}`.

- [ ] **Step 5: Commit**

```bash
git add apps/bot/bot.js apps/bot/index.js
git commit -m "refactor(bot): extract engine from http wiring"
```

---

### Task 7: Auth routes

**Files:**
- Create: `apps/bot/routes/auth.js`, `apps/bot/config.js`, `apps/bot/ratelimit.js`
- Modify: `apps/bot/index.js` (mount router)

**Interfaces:**
- Consumes: `hashPassword`/`verifyPassword` (Task 2), `createToken`/`consumeToken`/`findSession`/`revokeSessions` (Task 5), `sendMail` + templates (Task 4), `orderView` (Task 3), `isLinked` (Task 6).
- Produces: `requireAuth` middleware setting `req.accountId`; `createLimiter({ windowMs, max }): (req, res, next) => void` keyed on `req.ip`; endpoints listed in the spec.

- [ ] **Step 1: Add `apps/bot/config.js`**

Exports `{ price, currency, planDays, bankName, accountName, accountNumber, adminPassword, gmailUser, gmailAppPassword, webUrl }` read from env with the spec's defaults.

- [ ] **Step 2: Implement `apps/bot/routes/auth.js`**

`POST /signup`: lowercase email, 400 on bad email/short password, `hashPassword`, create account, `createToken('verify', id, 24h)`, `sendMail(verificationEmail({ link: \`${webUrl}/verify?token=...\` }))`, 201 `{ ok: true }`. Duplicate email returns 201 with the same body and sends nothing.

`POST /verify`: `consumeToken(token, 'verify')` → set `emailVerified = true`, 200; else 400.

`POST /login`: 401 on unknown email or bad password; 403 `{ error: 'verify' }` when `!emailVerified`; else `createToken('session', id, 30d)` and `{ token, account: { id, email } }`.

`POST /forgot`: always 200; if the account exists, `createToken('reset', id, 1h)` and send `resetEmail`.

`POST /reset`: `consumeToken(token, 'reset')` → update `passwordHash`, `revokeSessions`, 200.

`POST /resend`: same as signup's mail step, always 200.

`GET /me`: `requireAuth` → `{ account, orders }` where each order is shaped by `orderView(order, siblingOrders, now, isLinked(userId))` from Task 3.

Apply `createLimiter({ windowMs: 60_000, max: 10 })` to `signup`, `resend` and `forgot`; `login` gets `{ windowMs: 60_000, max: 20 }`.

- [ ] **Step 3: Mount and smoke-test locally**

```bash
DATABASE_URL=file:/tmp/opencode/dev.db npx --yes prisma@6.0.0 migrate deploy
PORT=3100 node apps/bot/index.js &
curl -s -X POST localhost:3100/api/auth/signup -H 'content-type: application/json' \
  -d '{"email":"a@b.co","password":"password123"}'
```

Expected: 201. Console prints the verification mail with its link (no Gmail password set).
Then: login before verify → 403 `{"error":"verify"}`; verify with the printed token → 200; login → 200 with `token`; `GET /api/auth/me` with `Authorization: Bearer <token>` → account object.

- [ ] **Step 4: Commit**

```bash
git add apps/bot/config.js apps/bot/routes/auth.js apps/bot/index.js
git commit -m "feat(auth): signup, verify, login, reset routes"
```

---

### Task 8: Order routes

**Files:**
- Create: `apps/bot/routes/orders.js`
- Modify: `apps/bot/index.js` (mount)

**Interfaces:**
- Consumes: `normalizePhone`, `governingOrder`, `findBlocker`, `nextExpiry`, `orderView` (Task 3), `startBot`, `isLinked` (Task 6), `requireAuth` (Task 7).
- Produces: `GET /api/products`, `GET /api/config`, `POST /api/orders`, `POST /api/orders/:id/renew`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/code`.

- [ ] **Step 1: Wire `orderView`**

`orderView` already exists from Task 3; the routes pass `now`, the sibling orders for that phone, and `isLinked(userIdForPhone)` from Task 6.

- [ ] **Step 2: Implement the routes**

`GET /api/products`, `GET /api/config` (public), then `POST /api/orders`, `POST /api/orders/:id/renew`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/code` behind `requireAuth`, exactly as the spec describes. `POST /api/orders` fetches all orders for the phone, runs `findBlocker`, returns 409 `{ error: 'number_active' }` on a block, reuses the caller's pending order for that phone, else creates with `amount = config.price`. `POST /api/orders/:id/renew` loads the owned order and creates a pending order with the same `phoneNumber` and `reference`, running the same blocker check.

- [ ] **Step 3: Smoke-test the flow**

With a verified account's token: create an order → 201 pending; create again same number → same id; second account creates for the same number → 409; `/code` on the pending order → 403. Approve by hand in the DB; `/code` → `{ pairingCode }` (or `{ reconnecting: true }` if credentials already exist). Then set `expiresAt` to yesterday and confirm `/code` → 403 and `GET /api/orders/:id` → `daysLeft: 0`. Reject a second order and confirm `/code` → 403. Renew an approved order → 201 pending for the same number; approve it → `daysLeft` reflects the stacked days.

- [ ] **Step 4: Commit**

```bash
git add apps/bot/routes/orders.js apps/bot/index.js
git commit -m "feat(orders): create, list, view and pairing-code routes"
```

---

### Task 9: Admin routes

**Files:**
- Create: `apps/bot/routes/admin.js`
- Modify: `apps/bot/index.js` (`app.set('trust proxy', 1)`, mount)

**Interfaces:**
- Consumes: `createLimiter` (Task 7), `findBlocker`, `nextExpiry` (Task 3).
- Produces: `requireAdmin` middleware; `GET /api/admin/orders`, `POST /api/admin/orders/:id/approve`, `POST /api/admin/orders/:id/reject`.

- [ ] **Step 1: Implement `routes/admin.js`**

`requireAdmin` compares `x-admin-password` with `timingSafeEqual` over equal-length buffers (hash both with sha256 first so lengths always match) and returns 401 otherwise, with `createLimiter({ windowMs: 60_000, max: 10 })` per IP. Routes: list by status with account email, approve (re-runs `findBlocker`, 409 if blocked, else sets `approvedAt = now` and `expiresAt = nextExpiry(siblingOrders, now, planDays)`), reject.

- [ ] **Step 2: Smoke-test**

`GET /api/admin/orders` without the header → 401; with `x-admin-password: <ADMIN_PASSWORD>` → the pending list; approve → 200; the buyer's `GET /api/orders/:id` → `approved` with `daysLeft: 30`.

- [ ] **Step 3: Commit**

```bash
git add apps/bot/routes/admin.js apps/bot/index.js
git commit -m "feat(admin): approval routes with per-ip rate limits"
```

---

### Task 10: Expiry sweep and boot restore

**Files:**
- Modify: `apps/bot/bot.js`, `apps/bot/index.js`

**Interfaces:**
- Consumes: `isActive`, `governingOrder` (Task 3).

- [ ] **Step 1: Filter restore by active order**

On boot, restore only numbers whose newest order is approved and unexpired: query approved orders with `expiresAt > now`, group by phone, find the matching `User` (`phoneNumber = '<digits>@s.whatsapp.net'`), and start each once.

- [ ] **Step 2: Add the sweep**

`setInterval(sweepExpired, 60 * 60 * 1000)` plus one run at boot. For each in-memory session, derive the bare digits from its `User.phoneNumber` (strip `@s.whatsapp.net`), look up that number's orders; if there is no active one, `stopBot` and set the newest `Session` row to `expired`.

- [ ] **Step 3: Smoke-test**

Approve an order, get a code (unlinked is fine), then set `expiresAt` to yesterday in the DB, restart: the number is not restored and `GET /api/orders/:id` reports `daysLeft: 0`.

- [ ] **Step 4: Commit**

```bash
git add apps/bot/bot.js apps/bot/index.js
git commit -m "feat(bot): enforce plan expiry"
```

---

### Task 11: Web scaffold and API client

**Files:**
- Create: `apps/web/app/layout.tsx`, `apps/web/tsconfig.json`, `apps/web/next.config.mjs`, `apps/web/lib/api.ts`
- Modify: `apps/web/package.json` (add `@types/react`, `@types/react-dom` dev deps)
- Delete: `apps/web/app/page.tsx` (replaced in Task 12)

**Interfaces:**
- Produces: `api<T>(path, { method?, body?, auth? }): Promise<T>`, `getToken()`, `setToken(token | null)`, `getAccount()`, `logout()`.

- [ ] **Step 1: Scaffold**

`layout.tsx` with `<html lang="en"><body>{children}</body></html>` and metadata title "View Once". `tsconfig.json` extending Next's defaults (`"jsx": "preserve"`, `"moduleResolution": "bundler"`, `"plugins": [{ "name": "next" }]`). `next.config.mjs` exporting `{}`. Add `@types/react` and `@types/react-dom` to `devDependencies`; `next build` fails without them.

- [ ] **Step 2: Implement `lib/api.ts`**

`BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:3000'`. Token in `localStorage` under `viewonce_token`. `api()` sets `content-type: application/json`, attaches `Authorization: Bearer` when `auth !== false`, throws `ApiError { status, code }` on non-2xx, clears the token and redirects to `/login` on 401 for authenticated calls.

- [ ] **Step 3: Build**

Run: `npm --prefix apps/web install && npm --prefix apps/web run build`
Expected: build succeeds with only the layout (page removed).

- [ ] **Step 4: Commit**

```bash
git add apps/web
git commit -m "feat(web): next scaffold and api client"
```

---

### Task 12: Web auth pages

**Files:**
- Create: `apps/web/app/page.tsx`, `apps/web/app/signup/page.tsx`, `apps/web/app/login/page.tsx`, `apps/web/app/verify/page.tsx`, `apps/web/app/forgot/page.tsx`, `apps/web/app/reset/page.tsx`

- [ ] **Step 1: Landing**

`/` explains the product, shows the price from `GET /api/config`, links to `/market` and `/login`.

- [ ] **Step 2: Signup and login**

Both client components with inline styles matching the existing page. Signup posts to `/api/auth/signup` and shows "check your email". Login stores the token via `setToken` and routes to `/orders`. Login on 403 `verify` shows "verify your email first" with a resend button (`/api/auth/resend`).

- [ ] **Step 3: Verify, forgot, reset**

`/verify` reads `?token`, posts to `/api/auth/verify`, shows success or failure and a link to `/login`. `/forgot` posts the email and always shows "if that address exists, a link is on its way". `/reset` reads `?token`, posts the new password, routes to `/login`.

- [ ] **Step 4: Build and click through**

Run: `npm --prefix apps/web run build`. With the bot on `localhost:3100`, sign up, read the link from the bot console, verify, log in.

- [ ] **Step 5: Commit**

```bash
git add apps/web/app
git commit -m "feat(web): signup, login, verify and reset pages"
```

---

### Task 13: Marketplace, buy and orders

**Files:**
- Create: `apps/web/app/market/page.tsx`, `apps/web/app/buy/page.tsx`, `apps/web/app/orders/page.tsx`, `apps/web/app/orders/[id]/page.tsx`, `apps/web/lib/countries.ts`

- [ ] **Step 1: Country list**

`countries.ts` exports `{ code, name, dial }[]` for ~40 common countries, sorted by name. Used only by the web.

- [ ] **Step 2: Market**

One card: product name, ₦5,000, "30 days", CTA to `/buy`. Redirect to `/login` when no token.

- [ ] **Step 3: Buy**

Bank details from `/api/config`; country select sets `dialCode`; national number input; reference input. On submit posts `{ dialCode, nationalNumber, reference }` to `/api/orders` and routes to `/orders/<id>`. With `?renew=<orderId>`, fetch that order, hide the number field, and submit `{ reference }` to `/api/orders/<orderId>/renew`. 409 shows "that number is already active".

- [ ] **Step 4: Orders list and detail**

`/orders` lists every number with status, days left, linked state, a Renew button and a "Buy for another number" link. `/orders/[id]` runs the state machine: pending → "waiting for approval" polling every 5 s; approved → `POST /code` once, then show the code with WhatsApp instructions, or "reconnecting…" and poll; linked → success and days left; expired or rejected → Renew.

- [ ] **Step 5: Build and walk the flow**

Run: `npm --prefix apps/web run build`. Then, with the bot local, buy → approve in the DB → page shows a code.

- [ ] **Step 6: Commit**

```bash
git add apps/web
git commit -m "feat(web): marketplace, checkout and order tracking"
```

---

### Task 14: Admin page

**Files:**
- Create: `apps/web/app/admin/page.tsx`

- [ ] **Step 1: Implement**

Password field held in component state (never `localStorage`). Tabs for pending / approved / rejected. Rows show email, number, reference, amount, created time, and Approve/Reject buttons for pending rows. Every request sends `x-admin-password`. Wrong password shows "wrong password" and keeps the input.

- [ ] **Step 2: Build and click through**

Run: `npm --prefix apps/web run build`. Approve a pending order end to end from the page.

- [ ] **Step 3: Commit**

```bash
git add apps/web/app/admin
git commit -m "feat(web): admin approval page"
```

---

### Task 15: Deploy

**Files:**
- Modify: `apps/bot/Dockerfile` (only if the build needs the new files — it copies `.` so it should not)

- [ ] **Step 1: Set Railway variables**

`ADMIN_PASSWORD`, `BANK_NAME`, `ACCOUNT_NAME`, `ACCOUNT_NUMBER`, `PRICE=5000`, `PRICE_CURRENCY=NGN`, `PLAN_DAYS=30`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `WEB_URL`. Keep existing `DATABASE_URL`, `DATA_DIR`, `NODE_ENV`.

- [ ] **Step 2: Delete the dummy test data (optional)**

The only pre-existing rows are the dummy `15555550100` user and its sessions; they have no orders, so they neither block a buyer nor get restored. If you want them gone, run the delete from a Railway shell (`railway ssh`) against `/app/data/dev.db`.

- [ ] **Step 3: Deploy and verify**

Push to `kantdevelop/main`, wait for green. Then: `GET /api/products` → one product; signup → verification mail arrives; login before verify → 403; verify → login → buy → approve in `/admin` → `/code` returns a code; restart the service and confirm `linked` survives for an approved number.

- [ ] **Step 4: Vercel**

Create the project from `kantdevelop/-` with root `apps/web`, set `NEXT_PUBLIC_BACKEND_URL=https://viewoncebot-production.up.railway.app`, deploy, then run the whole flow from the Vercel URL.

- [ ] **Step 5: Commit anything left and push**

```bash
git add -A && git commit -m "chore: deploy config" && git push kantdevelop main
```
