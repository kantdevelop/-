const test = require('node:test');
const assert = require('node:assert');
const { normalizePhone, isActive, governingOrder, activeByNumber, findBlocker, nextExpiry, orderView } = require('../orders');

const day = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-28T12:00:00Z');
const order = (over = {}) => ({ id: 'o1', accountId: 'a1', phoneNumber: '2348012345678',
  status: 'approved', expiresAt: new Date(now.getTime() + 10 * day),
  createdAt: new Date(now.getTime() - day), ...over });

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

test('a pending reservation older than the TTL stops blocking', () => {
  const stale = order({ status: 'pending', createdAt: new Date(now.getTime() - 8 * day) });
  assert.equal(findBlocker([stale], 'a2', now), null);
  const fresh = order({ status: 'pending', createdAt: new Date(now.getTime() - 6 * day) });
  assert.equal(findBlocker([fresh], 'a2', now).id, 'o1');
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

test('active sessions keep one latest order per number', () => {
  const later = order({ id: 'o2', expiresAt: new Date(now.getTime() + 40 * day) });
  const expired = order({ id: 'o3', expiresAt: new Date(now.getTime() - 1) });
  const rejected = order({ id: 'o4', status: 'rejected' });
  const other = order({ id: 'o5', phoneNumber: '2348099999999' });

  const rows = activeByNumber([order(), expired, rejected, later, other], now);
  assert.equal(rows.length, 2);
  assert.equal(rows.find((row) => row.phoneNumber === '2348012345678').id, 'o2');
  assert.equal(rows.find((row) => row.phoneNumber === '2348099999999').id, 'o5');
});
