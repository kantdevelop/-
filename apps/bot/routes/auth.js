const express = require('express');
const { prisma } = require('@viewonce/db');
const { hashPassword, verifyPassword } = require('../password');
const { createToken, consumeToken, findSession, revokeSessions } = require('../tokens');
const { sendMail } = require('../mail');
const { verificationEmail, resetEmail } = require('../mail-templates');
const { orderView } = require('../orders');
const { isNumberLinked } = require('../bot');
const config = require('../config');
const { createLimiter } = require('../ratelimit');

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const router = express.Router();

const signupLimiter = createLimiter({ windowMs: 60_000, max: 10 });
const resendLimiter = createLimiter({ windowMs: 60_000, max: 10 });
const forgotLimiter = createLimiter({ windowMs: 60_000, max: 10 });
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

async function sendVerification(account) {
  const token = await createToken('verify', account.id, DAY_MS);
  const mail = verificationEmail({ link: `${config.webUrl}/verify?token=${encodeURIComponent(token)}` });
  const sent = await sendMail({ to: account.email, ...mail });
  if (!sent.ok) console.warn(`[auth] verification mail failed for ${account.email}: ${sent.error}`);
  return sent.ok;
}

router.post('/signup', signupLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (!isEmail(email) || !isPassword(password)) {
    return res.status(400).json({ error: 'invalid_input' });
  }

  const existing = await prisma.account.findUnique({ where: { email } });
  if (existing) {
    // A previous signup may have failed to send its verification mail; retry it
    // instead of pretending success without a link.
    if (!existing.emailVerified) {
      const sent = await sendVerification(existing);
      if (!sent) return res.status(502).json({ error: 'mail_failed' });
    }
    return res.status(201).json({ ok: true });
  }

  const account = await prisma.account.create({
    data: { email, passwordHash: hashPassword(password) }
  });

  const sent = await sendVerification(account);
  if (!sent) return res.status(502).json({ error: 'mail_failed' });

  res.status(201).json({ ok: true });
}));

router.post('/verify', wrap(async (req, res) => {
  const accountId = await consumeToken(req.body?.token, 'verify');
  if (!accountId) return res.status(400).json({ error: 'invalid_token' });

  await prisma.account.update({ where: { id: accountId }, data: { emailVerified: true } });
  res.json({ ok: true });
}));

router.post('/login', loginLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  const account = isEmail(email) ? await prisma.account.findUnique({ where: { email } }) : null;
  const valid = typeof password === 'string' && verifyPassword(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !valid) {
    return res.status(401).json({ error: 'invalid_credentials' });
  }
  if (!account.emailVerified) return res.status(403).json({ error: 'verify' });

  const token = await createToken('session', account.id, 30 * DAY_MS);
  res.json({ token, account: { id: account.id, email: account.email } });
}));

router.post('/forgot', forgotLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  res.json({ ok: true });

  if (!isEmail(email)) return;
  // The response is already sent; a late failure must not try to answer again.
  try {
    const account = await prisma.account.findUnique({ where: { email } });
    if (!account) return;

    const token = await createToken('reset', account.id, HOUR_MS);
    const mail = resetEmail({ link: `${config.webUrl}/reset?token=${encodeURIComponent(token)}` });
    const sent = await sendMail({ to: account.email, ...mail });
    if (!sent.ok) console.warn(`[auth] reset mail failed for ${account.email}: ${sent.error}`);
  } catch (err) {
    console.warn('[auth] forgot failed', err);
  }
}));

router.post('/reset', wrap(async (req, res) => {
  const password = req.body?.password;
  if (!isPassword(password)) return res.status(400).json({ error: 'invalid_input' });

  const accountId = await consumeToken(req.body?.token, 'reset');
  if (!accountId) return res.status(400).json({ error: 'invalid_token' });

  await prisma.account.update({
    where: { id: accountId },
    data: { passwordHash: hashPassword(password) }
  });
  await revokeSessions(accountId);
  res.json({ ok: true });
}));

router.post('/resend', resendLimiter, wrap(async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  res.json({ ok: true });

  if (!isEmail(email)) return;
  try {
    const account = await prisma.account.findUnique({ where: { email } });
    if (!account || account.emailVerified) return;
    await sendVerification(account);
  } catch (err) {
    console.warn('[auth] resend failed', err);
  }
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
