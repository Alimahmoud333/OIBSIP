'use strict';

const express = require('express');

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function createAuthRouter({ controller, requireAuth, loginLimiter, registerLimiter }) {
  const router = express.Router();

  router.post('/register', registerLimiter.middleware, asyncHandler(controller.register));
  router.post('/login', loginLimiter.middleware, asyncHandler(controller.login));
  router.post('/logout', asyncHandler(controller.logout));
  router.get('/me', requireAuth, asyncHandler(controller.me));

  return router;
}

module.exports = { createAuthRouter, asyncHandler };
