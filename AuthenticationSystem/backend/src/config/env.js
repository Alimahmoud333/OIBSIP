'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
const MIN_SECRET_LENGTH = 32;
const SAME_SITE_VALUES = ['lax', 'strict', 'none'];

function loadEnvFile(filePath = path.join(PROJECT_ROOT, '.env')) {
  if (fs.existsSync(filePath)) {
    process.loadEnvFile(filePath);
  }
}

function readInteger(env, name, fallback, min, max) {
  const raw = env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

function readBoolean(env, name, fallback) {
  const raw = env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} must be "true" or "false".`);
}

// only a hop count is accepted, "true" would trust spoofed X-Forwarded-For headers
function readTrustProxy(env) {
  const raw = env.TRUST_PROXY;
  if (raw === undefined || raw === '' || raw === '0') {
    return false;
  }
  return readInteger(env, 'TRUST_PROXY', false, 1, 10);
}

function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const sessionSecret = env.SESSION_SECRET || '';
  if (sessionSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      'SESSION_SECRET is missing or too short. Set a random value of at least ' +
        `${MIN_SECRET_LENGTH} characters in your .env file (see .env.example).`
    );
  }

  const cookieSameSite = (env.COOKIE_SAMESITE || 'lax').toLowerCase();
  if (!SAME_SITE_VALUES.includes(cookieSameSite)) {
    throw new Error('COOKIE_SAMESITE must be "lax", "strict" or "none".');
  }
  const cookieSecure = readBoolean(env, 'COOKIE_SECURE', isProduction);
  if (cookieSameSite === 'none' && !cookieSecure) {
    throw new Error('COOKIE_SAMESITE=none requires COOKIE_SECURE=true.');
  }

  const databasePath =
    env.DATABASE_PATH === ':memory:'
      ? ':memory:'
      : path.resolve(PROJECT_ROOT, env.DATABASE_PATH || 'database/data/auth.sqlite');

  return Object.freeze({
    nodeEnv,
    isProduction,
    port: readInteger(env, 'PORT', 3000, 1, 65535),
    sessionSecret,
    sessionName: env.SESSION_NAME || 'gatehouse.sid',
    sessionMaxAgeMs: readInteger(env, 'SESSION_MAX_AGE_MINUTES', 60, 1, 60 * 24 * 30) * 60 * 1000,
    cookieSecure,
    cookieSameSite,
    trustProxy: readTrustProxy(env),
    bcryptRounds: readInteger(env, 'BCRYPT_ROUNDS', 12, 4, 15),
    databasePath,
    login: Object.freeze({
      maxFailedAttempts: readInteger(env, 'LOGIN_MAX_FAILED_ATTEMPTS', 5, 1, 100),
      lockoutMs: readInteger(env, 'LOGIN_LOCKOUT_MINUTES', 15, 1, 24 * 60) * 60 * 1000
    }),
    paths: Object.freeze({
      projectRoot: PROJECT_ROOT,
      frontendPublic: path.join(PROJECT_ROOT, 'frontend', 'public'),
      frontendProtected: path.join(PROJECT_ROOT, 'frontend', 'protected'),
      migrations: path.join(PROJECT_ROOT, 'database', 'migrations')
    })
  });
}

module.exports = { loadEnvFile, loadConfig, MIN_SECRET_LENGTH };
