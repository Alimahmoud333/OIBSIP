'use strict';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// SameSite cookies plus these two checks (JSON only, same origin) cover CSRF
function requireJsonBody(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    return res.status(415).json({ message: 'Requests must be sent as JSON.' });
  }
  return next();
}

function enforceSameOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return res.status(403).json({ message: 'This request was blocked for your protection.' });
  }

  const origin = req.headers.origin;
  if (origin) {
    let originHost = null;
    try {
      originHost = new URL(origin).host;
    } catch (error) {
      originHost = null;
    }
    if (originHost !== req.headers.host) {
      return res.status(403).json({ message: 'This request was blocked for your protection.' });
    }
  }
  return next();
}

module.exports = { requireJsonBody, enforceSameOrigin };
