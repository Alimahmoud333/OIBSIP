'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../src/config/env');

const base = { SESSION_SECRET: 's'.repeat(40) };

test('refuses to start without a session secret', () => {
  assert.throws(() => loadConfig({}), /SESSION_SECRET/);
  assert.throws(() => loadConfig({ SESSION_SECRET: '' }), /SESSION_SECRET/);
});

test('refuses a short session secret', () => {
  assert.throws(() => loadConfig({ SESSION_SECRET: 'too-short' }), /SESSION_SECRET/);
});

test('sensible defaults', () => {
  const config = loadConfig(base);
  assert.equal(config.port, 3000);
  assert.equal(config.cookieSameSite, 'lax');
  assert.equal(config.cookieSecure, false);
  assert.equal(config.trustProxy, false);
  assert.equal(config.sessionMaxAgeMs, 60 * 60 * 1000);
  assert.equal(config.login.maxFailedAttempts, 5);
  assert.equal(config.login.lockoutMs, 15 * 60 * 1000);
  assert.equal(config.bcryptRounds, 12);
});

test('secure cookies are on by default in production', () => {
  assert.equal(loadConfig({ ...base, NODE_ENV: 'production' }).cookieSecure, true);
  assert.equal(loadConfig({ ...base, NODE_ENV: 'production', COOKIE_SECURE: 'false' }).cookieSecure, false);
});

test('SameSite=None requires secure cookies', () => {
  assert.throws(() => loadConfig({ ...base, COOKIE_SAMESITE: 'none' }), /COOKIE_SECURE/);
  assert.equal(loadConfig({ ...base, COOKIE_SAMESITE: 'none', COOKIE_SECURE: 'true' }).cookieSameSite, 'none');
  assert.throws(() => loadConfig({ ...base, COOKIE_SAMESITE: 'bogus' }), /COOKIE_SAMESITE/);
});

test('invalid numbers and booleans are rejected with a clear message', () => {
  assert.throws(() => loadConfig({ ...base, PORT: 'abc' }), /PORT/);
  assert.throws(() => loadConfig({ ...base, PORT: '70000' }), /PORT/);
  assert.throws(() => loadConfig({ ...base, BCRYPT_ROUNDS: '3' }), /BCRYPT_ROUNDS/);
  assert.throws(() => loadConfig({ ...base, COOKIE_SECURE: 'yes' }), /COOKIE_SECURE/);
});

test('TRUST_PROXY accepts only a hop count', () => {
  assert.equal(loadConfig({ ...base, TRUST_PROXY: '1' }).trustProxy, 1);
  assert.equal(loadConfig({ ...base, TRUST_PROXY: '0' }).trustProxy, false);
  assert.throws(() => loadConfig({ ...base, TRUST_PROXY: 'true' }), /TRUST_PROXY/);
});

test('the config object cannot be changed after loading', () => {
  const config = loadConfig(base);
  assert.throws(() => {
    'use strict';
    config.port = 1;
  }, TypeError);
});
