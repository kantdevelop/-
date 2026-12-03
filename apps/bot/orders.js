const DAY_MS = 24 * 60 * 60 * 1000;
// A pending order reserves its number for this long, then stops blocking.
// shortcut: stale pending orders stay in the admin list; 7 days to outlast a slow bank.
const PENDING_TTL_MS = 7 * DAY_MS;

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

function activeByNumber(orders, now) {
  const byNumber = new Map();
  for (const order of orders) {
    if (!isActive(order, now)) continue;
    const current = byNumber.get(order.phoneNumber);
    if (!current || order.expiresAt > current.expiresAt) byNumber.set(order.phoneNumber, order);
  }
  return [...byNumber.values()];
}

function findBlocker(orders, accountId, now) {
  return orders.find((order) => order.accountId !== accountId &&
    ((order.status === 'pending' && now - new Date(order.createdAt).getTime() < PENDING_TTL_MS) ||
      isActive(order, now))) ?? null;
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

module.exports = { normalizePhone, isActive, governingOrder, activeByNumber, findBlocker, nextExpiry, orderView };
