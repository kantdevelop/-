function createLimiter({ windowMs, max }) {
  const hits = new Map();

  return function limit(req, res, next) {
    const now = Date.now();
    const key = req.ip;
    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);

    if (recent.length >= max) {
      hits.set(key, recent);
      return res.status(429).json({ error: 'rate_limited' });
    }

    recent.push(now);
    hits.set(key, recent);

    // Keep the map from growing without bound on a long-lived process.
    if (hits.size > 5000) {
      for (const [ip, times] of hits) {
        if (!times.some((time) => now - time < windowMs)) hits.delete(ip);
      }
    }

    next();
  };
}

module.exports = { createLimiter };
