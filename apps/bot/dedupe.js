// Baileys can re-deliver the same upsert after a reconnect. Remember recently
// forwarded ids so WhatsApp does not receive the same message twice.
const seen = new Set();
const LIMIT = 1000;

function claim(id) {
  if (seen.has(id)) return false;
  seen.add(id);
  if (seen.size > LIMIT) seen.delete(seen.values().next().value);
  return true;
}

function release(id) {
  seen.delete(id);
}

module.exports = { claim, release };
