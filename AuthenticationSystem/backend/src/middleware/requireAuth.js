'use strict';

function isSignedIn(req) {
  return Boolean(req.session && req.session.userId);
}

function requireAuth(req, res, next) {
  if (isSignedIn(req)) {
    return next();
  }
  return res.status(401).json({
    message: 'You need to sign in to continue.',
    code: 'UNAUTHENTICATED'
  });
}

function requireAuthPage(req, res, next) {
  if (isSignedIn(req)) {
    return next();
  }
  return res.redirect(302, '/login.html?reason=signin');
}

module.exports = { requireAuth, requireAuthPage, isSignedIn };
