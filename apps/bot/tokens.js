const { randomBytes, createHash } = require('node:crypto');
const { prisma } = require('@viewonce/db');

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

async function createToken(kind, accountId, ttlMs) {
  const raw = randomBytes(32).toString('base64url');
  await prisma.authToken.deleteMany({ where: { accountId, kind } });
  await prisma.authToken.create({
    data: {
      tokenHash: sha256(raw),
      kind,
      accountId,
      expiresAt: new Date(Date.now() + ttlMs)
    }
  });
  return raw;
}

async function consumeToken(rawToken, kind) {
  if (typeof rawToken !== 'string' || !rawToken) return null;
  const token = await prisma.authToken.findUnique({ where: { tokenHash: sha256(rawToken) } });
  if (!token || token.kind !== kind) return null;
  const deleted = await prisma.authToken.deleteMany({ where: { id: token.id, kind } });
  if (deleted.count === 0) return null;
  return token.expiresAt > new Date() ? token.accountId : null;
}

async function findSession(rawToken) {
  if (typeof rawToken !== 'string' || !rawToken) return null;
  const token = await prisma.authToken.findUnique({ where: { tokenHash: sha256(rawToken) } });
  if (!token || token.kind !== 'session' || token.expiresAt <= new Date()) return null;
  return { id: token.id, accountId: token.accountId };
}

async function revokeSessions(accountId) {
  await prisma.authToken.deleteMany({ where: { accountId, kind: 'session' } });
}

module.exports = { createToken, consumeToken, findSession, revokeSessions };
