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

async function findSession(rawToken) {
  if (typeof rawToken !== 'string' || !rawToken) return null;
  const token = await prisma.authToken.findUnique({ where: { tokenHash: sha256(rawToken) } });
  if (!token || token.kind !== 'session' || token.expiresAt <= new Date()) return null;
  return { id: token.id, accountId: token.accountId };
}

module.exports = { createToken, findSession };
