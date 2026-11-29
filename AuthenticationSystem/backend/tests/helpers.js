'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { openDatabase } = require('../src/db/connection');
const { runMigrations } = require('../src/db/migrate');

const MIGRATIONS_DIR = path.resolve(__dirname, '..', '..', 'database', 'migrations');

function createTestDatabase() {
  const db = openDatabase(':memory:');
  runMigrations(db, MIGRATIONS_DIR);
  return db;
}

// stands in for bcrypt in tests: same two methods, built-in scrypt
function createFakeHasher() {
  const calls = { hash: 0, verify: 0 };
  return {
    calls,
    async hash(plain) {
      calls.hash += 1;
      const salt = crypto.randomBytes(8).toString('hex');
      return `fake$${salt}$${crypto.scryptSync(plain, salt, 16, { N: 16 }).toString('hex')}`;
    },
    async verify(plain, stored) {
      calls.verify += 1;
      const [, salt, digest] = String(stored).split('$');
      return crypto.scryptSync(plain, salt, 16, { N: 16 }).toString('hex') === digest;
    }
  };
}

const fakeSessionModule = { Store: EventEmitter };

function createClock(start = 1_700_000_000_000) {
  let time = start;
  const clock = () => time;
  clock.advance = (ms) => {
    time += ms;
  };
  return clock;
}

module.exports = { createTestDatabase, createFakeHasher, fakeSessionModule, createClock, MIGRATIONS_DIR };
