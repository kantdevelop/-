const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const QRCode = require('qrcode');
const { prisma } = require('@viewonce/db');
const { normalizePhone, isActive, findBlocker, orderView } = require('../orders');
const { startBot, stopBot, isNumberLinked } = require('../bot');
const { requireAuth, wrap } = require('./auth');
const { createLimiter } = require('../ratelimit');
const config = require('../config');

const router = express.Router();
const orderLimiter = createLimiter({ windowMs: 60_000, max: 10 });

const { authDir } = config;

const product = () => ({
  id: 'viewonce',
  name: 'View Once Opener',
  price: config.price,
  currency: config.currency,
  days: config.planDays
});

async function ordersForNumber(phoneNumber) {
  return prisma.order.findMany({ where: { phoneNumber }, orderBy: { createdAt: 'desc' } });
}

async function views(orders, now) {
  const byNumber = new Map();
  for (const order of orders) {
    if (!byNumber.has(order.phoneNumber)) byNumber.set(order.phoneNumber, []);
    byNumber.get(order.phoneNumber).push(order);
  }

  const linked = new Map();
  for (const phoneNumber of byNumber.keys()) {
    linked.set(phoneNumber, await isNumberLinked(phoneNumber));
  }

  return orders.map((order) =>
    orderView(order, byNumber.get(order.phoneNumber), now, linked.get(order.phoneNumber)));
}

async function ensureUser(phoneNumber, accountId) {
  const jid = `${phoneNumber}@s.whatsapp.net`;
  let user = await prisma.user.findUnique({ where: { phoneNumber: jid } });
  if (!user) return prisma.user.create({ data: { phoneNumber: jid, ownerAccountId: accountId } });

  // Credentials created before ownership tracking belong to whoever pairs next.
  if (!user.ownerAccountId) {
    return prisma.user.update({ where: { id: user.id }, data: { ownerAccountId: accountId } });
  }
  if (user.ownerAccountId === accountId) return user;

  // The number changed hands. Never let the previous buyer's linked-device
  // credentials keep serving the feed to them.
  stopBot(user.id);
  fs.rmSync(path.join(authDir, user.id), { recursive: true, force: true });
  await prisma.session.deleteMany({ where: { userId: user.id } });
  return prisma.user.update({ where: { id: user.id }, data: { ownerAccountId: accountId } });
}

async function sessionFor(order, accountId) {
  const user = await ensureUser(order.phoneNumber, accountId);
  let session = await prisma.session.findFirst({
    where: { userId: user.id },
    orderBy: { updatedAt: 'desc' }
  });
  if (session) {
    await prisma.session.update({ where: { id: session.id }, data: { status: 'pending' } });
  } else {
    session = await prisma.session.create({
      data: {
        userId: user.id,
        sessionPath: path.join(authDir, user.id),
        status: 'pending'
      }
    });
  }
  return { user, session };
}

function readReference(body) {
  const reference = String(body?.reference ?? '').trim();
  return reference.length >= 4 ? reference : null;
}

router.get('/products', (req, res) => {
  res.json(product());
});

router.get('/config', (req, res) => {
  res.json({
    bankName: config.bankName,
    accountName: config.accountName,
    accountNumber: config.accountNumber,
    product: product()
  });
});

router.post('/orders', orderLimiter, requireAuth, wrap(async (req, res) => {
  const phoneNumber = normalizePhone(req.body?.dialCode, req.body?.nationalNumber);
  const reference = readReference(req.body);
  if (!phoneNumber) return res.status(400).json({ error: 'invalid_number' });
  if (!reference) return res.status(400).json({ error: 'invalid_reference' });

  const now = new Date();
  const siblings = await ordersForNumber(phoneNumber);
  if (findBlocker(siblings, req.accountId, now)) {
    return res.status(409).json({ error: 'number_active' });
  }

  const pending = siblings.find((order) =>
    order.accountId === req.accountId && order.status === 'pending');
  if (pending) {
    const updated = pending.reference === reference && pending.amount === config.price
      ? pending
      : await prisma.order.update({
          where: { id: pending.id },
          data: { reference, amount: config.price }
        });
    const [view] = await views([updated], now);
    return res.status(201).json(view);
  }

  const order = await prisma.order.create({
    data: { accountId: req.accountId, phoneNumber, reference, amount: config.price }
  });
  const [view] = await views([order], now);
  res.status(201).json(view);
}));

router.post('/orders/:id/renew', orderLimiter, requireAuth, wrap(async (req, res) => {
  const reference = readReference(req.body);
  if (!reference) return res.status(400).json({ error: 'invalid_reference' });

  const source = await prisma.order.findFirst({
    where: { id: req.params.id, accountId: req.accountId }
  });
  if (!source) return res.status(404).json({ error: 'not_found' });

  const now = new Date();
  const siblings = await ordersForNumber(source.phoneNumber);
  if (findBlocker(siblings, req.accountId, now)) {
    return res.status(409).json({ error: 'number_active' });
  }

  const pending = siblings.find((order) =>
    order.accountId === req.accountId && order.status === 'pending');
  if (pending) {
    const updated = pending.reference === reference && pending.amount === config.price
      ? pending
      : await prisma.order.update({
          where: { id: pending.id },
          data: { reference, amount: config.price }
        });
    const [view] = await views([updated], now);
    return res.status(201).json(view);
  }

  const order = await prisma.order.create({
    data: {
      accountId: req.accountId,
      phoneNumber: source.phoneNumber,
      reference,
      amount: config.price
    }
  });
  const [view] = await views([order], now);
  res.status(201).json(view);
}));

router.get('/orders', requireAuth, wrap(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { accountId: req.accountId },
    orderBy: { createdAt: 'desc' }
  });
  res.json(await views(orders, new Date()));
}));

router.get('/orders/:id', requireAuth, wrap(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, accountId: req.accountId }
  });
  if (!order) return res.status(404).json({ error: 'not_found' });

  const siblings = await ordersForNumber(order.phoneNumber);
  const view = (await views(siblings, new Date())).find((item) => item.id === order.id);
  res.json(view);
}));

router.post('/orders/:id/qr', requireAuth, wrap(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, accountId: req.accountId }
  });
  if (!order) return res.status(404).json({ error: 'not_found' });
  if (order.status !== 'approved') return res.status(403).json({ error: 'not_approved' });
  if (!isActive(order, new Date())) return res.status(403).json({ error: 'expired' });

  const { user, session } = await sessionFor(order, req.accountId);
  const result = await startBot(user.id, {
    requestQr: true,
    restart: req.body?.restart === true,
    sessionId: session.id
  });
  if (result.state === 'linked') return res.json({ alreadyLinked: true });
  if (result.state === 'reconnecting') return res.json({ reconnecting: true });
  if (!result.qr) return res.json({ connecting: true });
  res.json({ qr: await QRCode.toDataURL(result.qr, { margin: 1, width: 320 }) });
}));

router.post('/orders/:id/pair', orderLimiter, requireAuth, wrap(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { id: req.params.id, accountId: req.accountId }
  });
  if (!order) return res.status(404).json({ error: 'not_found' });
  if (order.status !== 'approved') return res.status(403).json({ error: 'not_approved' });
  if (!isActive(order, new Date())) return res.status(403).json({ error: 'expired' });

  const { user, session } = await sessionFor(order, req.accountId);
  const result = await startBot(user.id, { requestPairing: true, sessionId: session.id });
  if (result.state === 'linked') return res.json({ alreadyLinked: true });
  if (!result.code) return res.json({ reconnecting: true });
  res.json({ code: result.code });
}));

module.exports = { router };
