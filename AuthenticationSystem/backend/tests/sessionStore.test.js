'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestDatabase, fakeSessionModule, createClock } = require('./helpers');
const { createSqliteSessionStore } = require('../src/db/sqliteSessionStore');

function promisified(store) {
  return {
    get: (sid) => new Promise((res, rej) => store.get(sid, (e, s) => (e ? rej(e) : res(s)))),
    set: (sid, s) => new Promise((res, rej) => store.set(sid, s, (e) => (e ? rej(e) : res()))),
    touch: (sid, s) => new Promise((res, rej) => store.touch(sid, s, (e) => (e ? rej(e) : res()))),
    destroy: (sid) => new Promise((res, rej) => store.destroy(sid, (e) => (e ? rej(e) : res())))
  };
}

function sessionExpiringAt(time, extra = {}) {
  return { cookie: { expires: new Date(time).toISOString(), httpOnly: true }, ...extra };
}

test('stores, reads and destroys sessions', async () => {
  const clock = createClock();
  const store = createSqliteSessionStore(fakeSessionModule, createTestDatabase(), { now: clock });
  const s = promisified(store);
  try {
    assert.equal(await s.get('abc'), null);
    await s.set('abc', sessionExpiringAt(clock() + 60_000, { userId: 7 }));
    assert.equal((await s.get('abc')).userId, 7);
    await s.destroy('abc');
    assert.equal(await s.get('abc'), null);
  } finally {
    store.close();
  }
});

test('set replaces an existing session', async () => {
  const clock = createClock();
  const store = createSqliteSessionStore(fakeSessionModule, createTestDatabase(), { now: clock });
  const s = promisified(store);
  try {
    await s.set('abc', sessionExpiringAt(clock() + 60_000, { userId: 1 }));
    await s.set('abc', sessionExpiringAt(clock() + 60_000, { userId: 2 }));
    assert.equal((await s.get('abc')).userId, 2);
  } finally {
    store.close();
  }
});

test('expired sessions are never returned', async () => {
  const clock = createClock();
  const store = createSqliteSessionStore(fakeSessionModule, createTestDatabase(), { now: clock });
  const s = promisified(store);
  try {
    await s.set('abc', sessionExpiringAt(clock() + 60_000, { userId: 7 }));
    clock.advance(59_000);
    assert.equal((await s.get('abc')).userId, 7);
    clock.advance(2_000);
    assert.equal(await s.get('abc'), null);
  } finally {
    store.close();
  }
});

test('touch extends the expiry (rolling sessions)', async () => {
  const clock = createClock();
  const store = createSqliteSessionStore(fakeSessionModule, createTestDatabase(), { now: clock });
  const s = promisified(store);
  try {
    await s.set('abc', sessionExpiringAt(clock() + 60_000, { userId: 7 }));
    clock.advance(50_000);
    await s.touch('abc', sessionExpiringAt(clock() + 60_000));
    clock.advance(50_000);
    assert.equal((await s.get('abc')).userId, 7);
    clock.advance(20_000);
    assert.equal(await s.get('abc'), null);
  } finally {
    store.close();
  }
});

test('removeExpired deletes only expired rows', async () => {
  const clock = createClock();
  const db = createTestDatabase();
  const store = createSqliteSessionStore(fakeSessionModule, db, { now: clock });
  const s = promisified(store);
  try {
    await s.set('old', sessionExpiringAt(clock() + 1_000));
    await s.set('new', sessionExpiringAt(clock() + 100_000));
    clock.advance(5_000);
    store.removeExpired();
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 1);
    assert.ok(await s.get('new'));
  } finally {
    store.close();
  }
});

test('sessions survive "a restart" (a new store on the same database)', async () => {
  const clock = createClock();
  const db = createTestDatabase();
  const first = createSqliteSessionStore(fakeSessionModule, db, { now: clock });
  await promisified(first).set('abc', sessionExpiringAt(clock() + 60_000, { userId: 3 }));
  first.close();
  const second = createSqliteSessionStore(fakeSessionModule, db, { now: clock });
  try {
    assert.equal((await promisified(second).get('abc')).userId, 3);
  } finally {
    second.close();
  }
});

test('a session without an expiry date still gets a finite lifetime', async () => {
  const clock = createClock();
  const store = createSqliteSessionStore(fakeSessionModule, createTestDatabase(), { now: clock });
  const s = promisified(store);
  try {
    await s.set('abc', { cookie: {}, userId: 1 });
    assert.ok(await s.get('abc'));
    clock.advance(25 * 60 * 60 * 1000);
    assert.equal(await s.get('abc'), null);
  } finally {
    store.close();
  }
});
