'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase, MIGRATIONS_DIR } = require('./helpers');
const { runMigrations } = require('../src/db/migrate');
const { createUserRepository, EmailAlreadyRegisteredError } = require('../src/repositories/userRepository');

test('migrations create the tables and are safe to run twice', () => {
  const db = createTestDatabase();
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  assert.ok(tables.includes('users') && tables.includes('sessions') && tables.includes('schema_migrations'));
  assert.deepEqual(runMigrations(db, MIGRATIONS_DIR), []);
});

test('users table has the required columns', () => {
  const db = createTestDatabase();
  const columns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  for (const name of ['id', 'full_name', 'email', 'password', 'created_at', 'updated_at']) {
    assert.ok(columns.includes(name), `missing column ${name}`);
  }
});

test('create and find users', () => {
  const repo = createUserRepository(createTestDatabase());
  const id = repo.create({ fullName: 'Ada', email: 'ada@example.com', passwordHash: 'hash' });
  assert.equal(typeof id, 'number');
  const byId = repo.findById(id);
  assert.equal(byId.fullName, 'Ada');
  assert.equal(byId.passwordHash, 'hash');
  assert.match(byId.createdAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(Object.getPrototypeOf(byId), Object.prototype);
  assert.equal(repo.findByEmail('ADA@example.com').id, id, 'lookup ignores letter case');
  assert.equal(repo.findByEmail('nobody@example.com'), null);
  assert.equal(repo.findById(9999), null);
});

test('duplicate email (any letter case) raises EmailAlreadyRegisteredError', () => {
  const repo = createUserRepository(createTestDatabase());
  repo.create({ fullName: 'Ada', email: 'ada@example.com', passwordHash: 'h' });
  assert.throws(
    () => repo.create({ fullName: 'Other', email: 'ADA@Example.com', passwordHash: 'h' }),
    EmailAlreadyRegisteredError
  );
});

test('other database errors are not disguised as duplicates', () => {
  const repo = createUserRepository(createTestDatabase());
  assert.throws(
    () => repo.create({ fullName: null, email: 'x@y.co', passwordHash: 'h' }),
    (error) => !(error instanceof EmailAlreadyRegisteredError)
  );
});

test('SQL injection text is stored and found as plain data', () => {
  const db = createTestDatabase();
  const repo = createUserRepository(db);
  const nasty = "x'); DROP TABLE users; --@evil.co";
  repo.create({ fullName: "Robert'); DROP TABLE users;--", email: nasty, passwordHash: 'h' });
  assert.equal(repo.findByEmail(nasty).email, nasty);
  assert.equal(repo.findByEmail("' OR '1'='1"), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
});

test('updated_at changes when a row is updated, created_at does not', async () => {
  const db = createTestDatabase();
  const repo = createUserRepository(db);
  const id = repo.create({ fullName: 'Ada', email: 'a@b.co', passwordHash: 'h' });
  const before = db.prepare('SELECT created_at, updated_at FROM users WHERE id = ?').get(id);
  await new Promise((resolve) => setTimeout(resolve, 10));
  db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run('Ada L', id);
  const after = db.prepare('SELECT created_at, updated_at FROM users WHERE id = ?').get(id);
  assert.equal(after.created_at, before.created_at);
  assert.notEqual(after.updated_at, before.updated_at);
});

test('a failing migration is rolled back completely', () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migrations-'));
  fs.writeFileSync(path.join(dir, '001_ok.sql'), 'CREATE TABLE ok_table (id INTEGER);');
  fs.writeFileSync(path.join(dir, '002_bad.sql'), 'CREATE TABLE half (id INTEGER); THIS IS NOT SQL;');
  const { openDatabase } = require('../src/db/connection');
  const db = openDatabase(':memory:');
  assert.throws(() => runMigrations(db, dir), /002_bad\.sql/);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  assert.ok(tables.includes('ok_table'), 'earlier migration stays applied');
  assert.ok(!tables.includes('half'), 'failed migration leaves nothing behind');
});
