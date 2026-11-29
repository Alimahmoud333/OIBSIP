'use strict';

const express = require('express');
const session = require('express-session');

const { createSqliteSessionStore } = require('./db/sqliteSessionStore');
const { createUserRepository } = require('./repositories/userRepository');
const { createAuthService } = require('./services/authService');
const { createAuthController } = require('./controllers/authController');
const { createAuthRouter } = require('./routes/authRoutes');
const { createLoginLimiter, createRegisterLimiter } = require('./middleware/attemptLimiter');
const { requireJsonBody, enforceSameOrigin } = require('./middleware/requestGuards');
const { createSecurityHeaders, noStore } = require('./middleware/securityHeaders');
const { requireAuth, requireAuthPage, isSignedIn } = require('./middleware/requireAuth');
const { apiNotFound, pageNotFound, errorHandler } = require('./middleware/errorHandler');

const MAX_BODY_SIZE = '10kb';

function createApp({ config, db, passwordHasher, clock }) {
  const app = express();

  app.disable('x-powered-by');
  if (config.trustProxy) {
    app.set('trust proxy', config.trustProxy);
  }

  const userRepository = createUserRepository(db);
  const authService = createAuthService({ userRepository, passwordHasher });
  const controller = createAuthController({ authService, config });
  const loginLimiter = createLoginLimiter({ ...config.login, now: clock });
  const registerLimiter = createRegisterLimiter({ now: clock });
  const sessionStore = createSqliteSessionStore(session, db, { now: clock });

  app.use(createSecurityHeaders({ enableHsts: config.isProduction && config.cookieSecure }));

  app.use(express.static(config.paths.frontendPublic, { index: false }));

  app.use('/api', noStore);
  app.use('/api', requireJsonBody);
  app.use('/api', enforceSameOrigin);
  app.use('/api', express.json({ limit: MAX_BODY_SIZE }));

  app.use(
    session({
      name: config.sessionName,
      secret: config.sessionSecret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false, // no cookie for visitors who never sign in
      rolling: true, // each request while signed in extends the session
      unset: 'destroy',
      cookie: {
        httpOnly: true, // JavaScript on the page cannot read the cookie
        secure: config.cookieSecure,
        sameSite: config.cookieSameSite,
        maxAge: config.sessionMaxAgeMs,
        path: '/'
      }
    })
  );

  app.use('/api/auth', createAuthRouter({ controller, requireAuth, loginLimiter, registerLimiter }));

  // the dashboard sits outside the public folder, so only this guarded route can serve it
  app.get('/dashboard', noStore, requireAuthPage, (req, res) => {

    // root keeps the dotfile check to the file name, so a project inside a hidden folder still works
    res.sendFile('dashboard.html', { root: config.paths.frontendProtected });
  });

  app.get('/', (req, res) => {
    res.redirect(302, isSignedIn(req) ? '/dashboard' : '/login.html');
  });

  app.use('/api', apiNotFound);
  app.use(pageNotFound);
  app.use(errorHandler);

  return { app, sessionStore };
}

module.exports = { createApp };
