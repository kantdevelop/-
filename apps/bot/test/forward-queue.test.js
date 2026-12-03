const test = require('node:test');
const assert = require('node:assert');
const { enqueue } = require('../forward-queue');

test('forwards one account at a time with a delay between them', async () => {
  const starts = [];
  const order = [];
  const task = (name) => async () => {
    starts.push([name, Date.now()]);
    order.push(`${name}:start`);
    await new Promise((resolve) => setTimeout(resolve, 5));
    order.push(`${name}:end`);
  };

  const first = enqueue('user-1', task('a'), { minDelayMs: 20, maxDelayMs: 25 });
  const second = enqueue('user-1', task('b'), { minDelayMs: 20, maxDelayMs: 25 });
  await Promise.all([first, second]);

  assert.deepEqual(order, ['a:start', 'a:end', 'b:start', 'b:end']);
  const gap = starts[1][1] - starts[0][1];
  assert.ok(gap >= 20, `expected at least 20ms gap, got ${gap}`);
});

test('different accounts are independent', async () => {
  const order = [];
  const task = (name) => async () => order.push(name);

  await Promise.all([
    enqueue('user-a', task('a'), { minDelayMs: 5, maxDelayMs: 6 }),
    enqueue('user-b', task('b'), { minDelayMs: 5, maxDelayMs: 6 })
  ]);

  assert.deepEqual(order.sort(), ['a', 'b']);
});

test('a failed forward does not block the next one', async () => {
  const sent = [];
  const failed = enqueue('user-2', async () => { throw new Error('boom'); }, { minDelayMs: 1, maxDelayMs: 2 });
  await assert.rejects(failed, /boom/);

  await enqueue('user-2', async () => sent.push('ok'), { minDelayMs: 1, maxDelayMs: 2 });
  assert.deepEqual(sent, ['ok']);
});
