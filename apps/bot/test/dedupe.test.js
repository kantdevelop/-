const test = require('node:test');
const assert = require('node:assert');
const { claim, release } = require('../dedupe');

test('claims a message id only once', () => {
  assert.equal(claim('msg-1'), true);
  assert.equal(claim('msg-1'), false);
  assert.equal(claim('msg-2'), true);
});

test('a released id can be retried', () => {
  assert.equal(claim('msg-3'), true);
  release('msg-3');
  assert.equal(claim('msg-3'), true);
});

test('forgets the oldest id past the limit', () => {
  for (let i = 0; i < 1000; i++) claim(`old-${i}`);
  assert.equal(claim('old-0'), false);
  assert.equal(claim('overflow'), true);
  assert.equal(claim('old-0'), true);
});
