const crypto = require('node:crypto');
const express = require('express');
const { prisma } = require('@viewonce/db');
const { findBlocker, nextExpiry, activeByNumber } = require('../orders');
const { isLinked, unlinkNumber } = require('../bot');
const { wrap } = require('./auth');
const config = require('../config');

const router = express.Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const STATUSES = ['pending', 'approved', 'rejected'];

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

// Throttle wrong passwords only: successful admin work must never lock the operator out.
const WINDOW_MS = 60_000;
const MAX_FAILURES = 10;
const failures = new Map();

function requireAdmin(req, res, next) {
  const now = Date.now();
  const recent = (failures.get(req.ip) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_FAILURES) return res.status(429).json({ error: 'rate_limited' });

  const given = digest(req.get('x-admin-password') || '');
  const expected = digest(config.adminPassword);
  if (!config.adminPassword || !crypto.timingSafeEqual(given, expected)) {
    recent.push(now);
    failures.set(req.ip, recent);
    return res.status(401).json({ error: 'unauthorized' });
  }
  failures.delete(req.ip);
  next();
}

const daysLeft = (expiresAt, now) =>
  expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / DAY_MS)) : 0;

function present(order, now) {
  return {
    id: order.id,
    phoneNumber: order.phoneNumber,
    reference: order.reference,
    amount: order.amount,
    status: order.status,
    createdAt: order.createdAt,
    approvedAt: order.approvedAt,
    expiresAt: order.expiresAt,
    daysLeft: daysLeft(order.expiresAt, now),
    accountEmail: order.account.email
  };
}

router.use(requireAdmin);

router.get('/sessions', wrap(async (req, res) => {
  const now = new Date();
  const active = await prisma.order.findMany({
    where: { status: 'approved', expiresAt: { gt: now } },
    include: { account: { select: { email: true } } }
  });
  const rows = activeByNumber(active, now);

  const users = await prisma.user.findMany({
    where: { phoneNumber: { in: rows.map((order) => `${order.phoneNumber}@s.whatsapp.net`) } },
    select: { id: true, phoneNumber: true }
  });
  const userIds = new Map(users.map((user) => [user.phoneNumber, user.id]));

  res.json(rows.map((order) => ({
    orderId: order.id,
    phoneNumber: order.phoneNumber,
    accountEmail: order.account.email,
    approvedAt: order.approvedAt,
    expiresAt: order.expiresAt,
    daysLeft: daysLeft(order.expiresAt, now),
    linked: isLinked(userIds.get(`${order.phoneNumber}@s.whatsapp.net`))
  })));
}));

router.post('/orders/:id/terminate', wrap(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ error: 'not_found' });
  if (order.status !== 'approved' || !order.expiresAt || order.expiresAt <= new Date()) {
    return res.status(409).json({ error: 'not_active' });
  }

  const now = new Date();
  const ended = await prisma.order.updateMany({
    where: { phoneNumber: order.phoneNumber, status: 'approved', expiresAt: { gt: now } },
    data: { expiresAt: now }
  });
  const unlinked = await unlinkNumber(order.phoneNumber);
  res.json({ ok: true, ended: ended.count, unlinked });
}));

router.get('/orders', wrap(async (req, res) => {
  const status = req.query.status;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: 'invalid_status' });
  }

  const orders = await prisma.order.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { account: { select: { email: true } } }
  });

  const now = new Date();
  res.json(orders.map((order) => present(order, now)));
}));

router.post('/orders/:id/approve', wrap(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ error: 'not_found' });
  if (order.status !== 'pending') return res.status(409).json({ error: 'not_pending' });

  const now = new Date();
  const siblings = await prisma.order.findMany({ where: { phoneNumber: order.phoneNumber } });
  if (findBlocker(siblings, order.accountId, now)) {
    return res.status(409).json({ error: 'number_active' });
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: 'approved',
      approvedAt: now,
      expiresAt: nextExpiry(siblings, now, config.planDays)
    },
    include: { account: { select: { email: true } } }
  });

  res.json(present(updated, now));
}));

router.post('/orders/:id/reject', wrap(async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) return res.status(404).json({ error: 'not_found' });
  if (order.status !== 'pending') return res.status(409).json({ error: 'not_pending' });

  await prisma.order.update({ where: { id: order.id }, data: { status: 'rejected' } });
  res.json({ ok: true });
}));

module.exports = { router, requireAdmin };
