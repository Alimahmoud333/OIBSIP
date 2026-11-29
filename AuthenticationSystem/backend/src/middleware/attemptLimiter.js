'use strict';

// counts live in memory and reset when the server restarts
const MAX_KEYS_PER_BUCKET = 10000;

function createAttemptLimiter({ windowMs, buckets, now = Date.now }) {
  const stores = new Map(buckets.map((bucket) => [bucket.name, new Map()]));

  function recentAttempts(store, key) {
    const cutoff = now() - windowMs;
    const recent = (store.get(key) || []).filter((time) => time > cutoff);
    if (recent.length > 0) {
      store.set(key, recent);
    } else {
      store.delete(key);
    }
    return recent;
  }

  function waitTime(attempts, max) {
    return windowMs - (now() - attempts[attempts.length - max]);
  }

  function trimStore(store) {
    while (store.size > MAX_KEYS_PER_BUCKET) {
      store.delete(store.keys().next().value);
    }
  }

  function middleware(req, res, next) {
    const active = [];
    let longestWait = 0;

    for (const bucket of buckets) {
      const key = bucket.key(req);
      if (key === null) {
        continue;
      }
      const attempts = recentAttempts(stores.get(bucket.name), key);
      if (attempts.length >= bucket.max) {
        longestWait = Math.max(longestWait, waitTime(attempts, bucket.max));
      }
      active.push({ bucket, key });
    }

    if (longestWait > 0) {
      const seconds = Math.ceil(longestWait / 1000);
      const minutes = Math.ceil(seconds / 60);
      res.setHeader('Retry-After', String(seconds));
      return res.status(429).json({
        message: `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds: seconds
      });
    }

    // counted on arrival, so parallel requests cannot all slip through
    const attemptTime = now();
    for (const { bucket, key } of active) {
      const store = stores.get(bucket.name);
      store.set(key, [...recentAttempts(store, key), attemptTime]);
      trimStore(store);
    }

    res.on('finish', () => {
      if (res.statusCode >= 400) {
        return;
      }
      for (const { bucket, key } of active) {
        const store = stores.get(bucket.name);
        if (bucket.onSuccess === 'clear') {
          store.delete(key);
        } else if (bucket.onSuccess === 'refund') {
          const remaining = recentAttempts(store, key);
          const index = remaining.indexOf(attemptTime);
          if (index !== -1) {
            remaining.splice(index, 1);
            store.set(key, remaining);
          }
        }
      }
    });

    return next();
  }

  return { middleware };
}

function createLoginLimiter({ maxFailedAttempts, lockoutMs, now }) {
  return createAttemptLimiter({
    windowMs: lockoutMs,
    now,
    buckets: [
      {
        name: 'login-account',
        max: maxFailedAttempts,
        key: (req) => `${req.ip}|${emailOf(req)}`,
        onSuccess: 'clear'
      },
      {

        name: 'login-ip',
        max: maxFailedAttempts * 4,
        key: (req) => req.ip || 'unknown',
        onSuccess: 'refund'
      }
    ]
  });
}

function createRegisterLimiter({ maxPerHour = 10, now } = {}) {
  return createAttemptLimiter({
    windowMs: 60 * 60 * 1000,
    now,
    buckets: [
      { name: 'register-ip', max: maxPerHour, key: (req) => req.ip || 'unknown', onSuccess: 'keep' }
    ]
  });
}

function emailOf(req) {
  const email = req.body && typeof req.body.email === 'string' ? req.body.email : '';
  return email.trim().toLowerCase().slice(0, 254);
}

module.exports = { createAttemptLimiter, createLoginLimiter, createRegisterLimiter };
