'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { createLoginLimiter, createRegisterLimiter } = require('../src/middleware/attemptLimiter');
const { createClock } = require('./helpers');

function fakeRequest(ip, email) {
  return { ip, body: { email } };
}

function run(limiter, req, finalStatus) {
  const res = new EventEmitter();
  res.statusCode = 200;
  res.headers = {};
  res.setHeader = (name, value) => {
    res.headers[name] = value;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  let passedThrough = false;
  limiter.middleware(req, res, () => {
    passedThrough = true;
  });
  if (passedThrough) {
    res.statusCode = finalStatus;
    res.emit('finish');
  }
  return { blocked: !passedThrough, status: res.statusCode, headers: res.headers, body: res.body };
}

const options = { maxFailedAttempts: 3, lockoutMs: 10 * 60 * 1000 };

test('blocks an email after the maximum number of failed sign-ins', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  for (let i = 0; i < 3; i++) {
    assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401).blocked, false);
  }
  const fourth = run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  assert.equal(fourth.blocked, true);
  assert.equal(fourth.status, 429);
  assert.equal(fourth.body.code, 'RATE_LIMITED');
  assert.ok(Number(fourth.headers['Retry-After']) > 0);
});

test('blocking is per IP and email: others are unaffected', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  for (let i = 0; i < 3; i++) run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401).blocked, true);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'other@b.co'), 401).blocked, false);
  assert.equal(run(limiter, fakeRequest('2.2.2.2', 'a@b.co'), 401).blocked, false);
});

test('email matching ignores letter case and spaces', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  run(limiter, fakeRequest('1.1.1.1', 'A@B.co'), 401);
  run(limiter, fakeRequest('1.1.1.1', ' a@b.CO '), 401);
  run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@B.co'), 401).blocked, true);
});

test('a successful sign-in forgets earlier failures for that account', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 200).blocked, false);
  for (let i = 0; i < 3; i++) {
    assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401).blocked, false);
  }
});

test('the block lifts after the window passes', () => {
  const clock = createClock();
  const limiter = createLoginLimiter({ ...options, now: clock });
  for (let i = 0; i < 3; i++) run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401).blocked, true);
  clock.advance(10 * 60 * 1000 + 1000);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 401).blocked, false);
});

test('one IP trying many different emails is blocked (4x the per-email limit)', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  for (let i = 0; i < 12; i++) {
    assert.equal(run(limiter, fakeRequest('9.9.9.9', `user${i}@b.co`), 401).blocked, false);
  }
  const next = run(limiter, fakeRequest('9.9.9.9', 'user99@b.co'), 401);
  assert.equal(next.blocked, true);
});

test('attempts are counted on arrival, so a burst of simultaneous requests is stopped', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  const results = [];
  for (let i = 0; i < 6; i++) {
    const res = new EventEmitter();
    res.setHeader = () => {};
    res.status = (c) => {
      res.statusCode = c;
      return res;
    };
    res.json = () => res;
    let passed = false;
    limiter.middleware(fakeRequest('3.3.3.3', 'a@b.co'), res, () => {
      passed = true;
    });
    results.push(passed);
  }
  assert.deepEqual(results, [true, true, true, false, false, false]);
});

test('sign-up limiter counts every attempt, even successful ones', () => {
  const limiter = createRegisterLimiter({ maxPerHour: 2, now: createClock() });
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'a@b.co'), 201).blocked, false);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'b@b.co'), 201).blocked, false);
  assert.equal(run(limiter, fakeRequest('1.1.1.1', 'c@b.co'), 201).blocked, true);
  assert.equal(run(limiter, fakeRequest('2.2.2.2', 'c@b.co'), 201).blocked, false);
});

test('requests with a missing body do not crash the limiter', () => {
  const limiter = createLoginLimiter({ ...options, now: createClock() });
  assert.equal(run(limiter, { ip: '1.1.1.1' }, 400).blocked, false);
  assert.equal(run(limiter, { ip: '1.1.1.1', body: { email: { x: 1 } } }, 400).blocked, false);
});
