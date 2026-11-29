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
