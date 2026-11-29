'use strict';

const { validateRegistration, validateLogin } = require('../utils/validators');
const { EmailAlreadyRegisteredError } = require('../repositories/userRepository');

function callbackToPromise(action) {
  return new Promise((resolve, reject) => {
    action((error) => (error ? reject(error) : resolve()));
  });
}

function createAuthController({ authService, config }) {
  const cookieClearOptions = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/'
  };

  async function endSession(req, res) {
    if (req.session) {
      await callbackToPromise((done) => req.session.destroy(done));
    }
    res.clearCookie(config.sessionName, cookieClearOptions);
  }

  return {
    async register(req, res) {
      const result = validateRegistration(req.body);
      if (!result.valid) {
        return res.status(400).json({
          message: 'Please correct the highlighted fields.',
          errors: result.errors
        });
      }

      try {
        const user = await authService.register(result.values);
        return res.status(201).json({ message: 'Account created. You can now sign in.', user });
      } catch (error) {
        if (error instanceof EmailAlreadyRegisteredError) {
          return res.status(409).json({
            message: 'Please correct the highlighted fields.',
            errors: { email: 'An account with this email already exists.' }
          });
        }
        throw error;
      }
    },

    async login(req, res) {
      const result = validateLogin(req.body);
      if (!result.valid) {
        return res.status(400).json({ message: 'Enter your email and password.' });
      }

      const user = await authService.authenticate(result.values);
      if (!user) {

        // same message for an unknown email and a wrong password
        return res.status(401).json({ message: 'Incorrect email or password.' });
      }

      // new session id on every login (stops session fixation)
      await callbackToPromise((done) => req.session.regenerate(done));
      req.session.userId = user.id;
      await callbackToPromise((done) => req.session.save(done));

      return res.status(200).json({ message: 'Signed in.', user });
    },

    async logout(req, res) {
      await endSession(req, res);
      return res.status(200).json({ message: 'You have been signed out.' });
    },

    async me(req, res) {
      const user = authService.getUserById(req.session.userId);
      if (!user) {

        await endSession(req, res);
        return res.status(401).json({
          message: 'Your session is no longer valid. Please sign in again.',
          code: 'UNAUTHENTICATED'
        });
      }
      return res.status(200).json({ user });
    }
  };
}

module.exports = { createAuthController };
