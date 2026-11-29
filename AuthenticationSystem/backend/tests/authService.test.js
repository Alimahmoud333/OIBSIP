'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase, createFakeHasher } = require('./helpers');
const { createUserRepository, EmailAlreadyRegisteredError } = require('../src/repositories/userRepository');
const { createAuthService } = require('../src/services/authService');

function setup() {
  const db = createTestDatabase();
  const hasher = createFakeHasher();
  const service = createAuthService({ userRepository: createUserRepository(db), passwordHasher: hasher });
  return { db, hasher, service };
}

const ada = { fullName: 'Ada Lovelace', email: 'ada@example.com', password: 'analytical1' };

test('register stores a hash, never the plain password', async () => {
  const { db, service } = setup();
  await service.register(ada);
  const row = db.prepare('SELECT password FROM users').get();
  assert.notEqual(row.password, ada.password);
  assert.ok(!row.password.includes(ada.password));
  assert.match(row.password, /^fake\$/);
});

test('register returns only public fields', async () => {
  const { service } = setup();
  const user = await service.register(ada);
  assert.deepEqual(Object.keys(user).sort(), ['createdAt', 'email', 'fullName', 'id']);
  assert.equal(JSON.stringify(user).includes('password'), false);
});

test('duplicate email is refused, in any letter case', async () => {
  const { service } = setup();
  await service.register(ada);
  await assert.rejects(service.register({ ...ada, email: 'ADA@example.com' }), EmailAlreadyRegisteredError);
});

test('authenticate accepts the right password', async () => {
  const { service } = setup();
  const created = await service.register(ada);
  const user = await service.authenticate({ email: ada.email, password: ada.password });
  assert.equal(user.id, created.id);
  assert.equal(user.email, ada.email);
});

test('authenticate rejects a wrong password and an unknown email the same way', async () => {
  const { service } = setup();
  await service.register(ada);
  assert.equal(await service.authenticate({ email: ada.email, password: 'wrong-pass1' }), null);
  assert.equal(await service.authenticate({ email: 'nobody@example.com', password: ada.password }), null);
});

test('an unknown email still costs a password check (no timing hint)', async () => {
  const { service, hasher } = setup();
  await service.authenticate({ email: 'nobody@example.com', password: 'whatever1' });
  assert.equal(hasher.calls.verify, 1);
});

test('two users with the same password get different hashes', async () => {
  const { db, service } = setup();
  await service.register(ada);
  await service.register({ ...ada, email: 'grace@example.com' });
  const hashes = db.prepare('SELECT password FROM users').all().map((r) => r.password);
  assert.notEqual(hashes[0], hashes[1]);
});

test('getUserById', async () => {
  const { service } = setup();
  const created = await service.register(ada);
  assert.equal(service.getUserById(created.id).email, ada.email);
  assert.equal(service.getUserById(12345), null);
});
