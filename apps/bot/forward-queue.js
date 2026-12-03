// One forward chain per account. A burst of incoming view-once messages is
// resent with a human-like gap instead of all at once.
const queues = new Map();

function enqueue(userId, task, { minDelayMs = 1500, maxDelayMs = 4000 } = {}) {
  const previous = queues.get(userId) || Promise.resolve();

  const run = previous.catch(() => {}).then(async () => {
    const wait = minDelayMs + Math.random() * (maxDelayMs - minDelayMs);
    await new Promise((resolve) => setTimeout(resolve, wait));
    return task();
  });

  queues.set(userId, run);
  const done = () => {
    if (queues.get(userId) === run) queues.delete(userId);
  };
  run.then(done, done);
  return run;
}

module.exports = { enqueue };
