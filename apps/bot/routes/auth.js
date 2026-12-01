const express = require('express');
const { prisma } = require('@viewonce/db');
const { hashPassword, verifyPassword } = require('../password');
const { createToken, findSession } = require('../tokens');
const { orderView } = require('../orders');
const { isNumberLinked } = require('../bot');
const { createLimiter } = require('../ratelimit');

const DAY_MS = 24 * 60 * 60 * 1000;

const router = express.Router();

const signupLimiter = createLimiter({ windowMs: 60_000, max: 10 });
const loginLimiter = createLimiter({ windowMs: 60_000, max: 20 });

const wrap = (fn) => (req, res) => {
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'server_error' });
  });
};

const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();
const isEmail = (value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
const isPassword = (value) => typeof value === 'string' && value.length >= 8;

// Unknown emails still pay for a scrypt comparison, so response timing does not
// reveal whether an account exists.
const DUMMY_HASH = hashPassword('viewonce-not-a-real-password');

const session = async (account) => ({
  token: await createToken('session', account.id, 30 * DAY_MS),
  account: { id: account.id, email: account.email }
});

router.post('/signup', signupLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!isEmail(email) || !isPassword(password)) {
    return res.status(400).json({ error: 'invalid_input' });
  }

  const existing = await prisma.account.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'email_taken' });

  // emailVerified is kept for the schema but no longer gates anything.
  const account = await prisma.account.create({
    data: { email, passwordHash: hashPassword(password), emailVerified: true }
  });

  res.status(201).json(await session(account));
}));

router.post('/login', loginLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  const account = isEmail(email) ? await prisma.account.findUnique({ where: { email } }) : null;
  const valid = typeof password === 'string' && verifyPassword(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !valid) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }

  res.json(await session(account));
}));

async function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const raw = header.startsWith('Bearer ') ? header.slice(7) : '';
  const session = await findSession(raw).catch(() => null);
  if (!session) return res.status(401).json({ error: 'unauthorized' });
  req.accountId = session.accountId;
  next();
}

router.get('/me', requireAuth, wrap(async (req, res) => {
  const account = await prisma.account.findUnique({
    where: { id: req.accountId },
    select: { id: true, email: true, emailVerified: true, createdAt: true }
  });
  if (!account) return res.status(401).json({ error: 'unauthorized' });

  const orders = await prisma.order.findMany({
    where: { accountId: req.accountId },
    orderBy: { createdAt: 'desc' }
  });

  const byNumber = new Map();
  for (const order of orders) {
    if (!byNumber.has(order.phoneNumber)) byNumber.set(order.phoneNumber, []);
    byNumber.get(order.phoneNumber).push(order);
  }

  const now = new Date();
  const shaped = [];
  for (const order of orders) {
    shaped.push(orderView(
      order,
      byNumber.get(order.phoneNumber),
      now,
      await isNumberLinked(order.phoneNumber)
    ));
  }

  res.json({ account, orders: shaped });
}));

module.exports = { router, requireAuth, wrap };
