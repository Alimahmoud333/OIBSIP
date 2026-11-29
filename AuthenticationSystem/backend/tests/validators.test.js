'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRegistration, validateLogin } = require('../src/utils/validators');

const good = {
  fullName: 'Ada Lovelace',
  email: 'Ada@Example.com ',
  password: 'analytical1',
  confirmPassword: 'analytical1'
};

test('a valid registration passes and values are normalised', () => {
  const result = validateRegistration({ ...good, fullName: '  Ada   Lovelace ' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.values.fullName, 'Ada Lovelace');
  assert.equal(result.values.email, 'ada@example.com');
});

test('every required field is reported when the body is empty', () => {
  const result = validateRegistration({});
  assert.equal(result.valid, false);
  assert.deepEqual(Object.keys(result.errors).sort(), ['email', 'fullName', 'password']);
});

test('non-object bodies are rejected, not crashed on', () => {
  for (const body of [undefined, null, 'text', 42, [], true]) {
    assert.equal(validateRegistration(body).valid, false);
    assert.equal(validateLogin(body).valid, false);
  }
});

test('non-string field values are rejected', () => {
  const result = validateRegistration({ fullName: { a: 1 }, email: ['x@y.z'], password: 12345678, confirmPassword: 1 });
  assert.equal(result.valid, false);
  assert.ok(result.errors.fullName && result.errors.email && result.errors.password);
});

test('email format', () => {
  for (const email of ['plain', 'a@b', '@b.co', 'a@.co', 'a b@c.de', 'a@@b.co']) {
    assert.ok(validateRegistration({ ...good, email }).errors.email, `should reject ${email}`);
  }
  for (const email of ['a@b.co', 'first.last+tag@sub.example.org']) {
    assert.equal(validateRegistration({ ...good, email }).errors.email, undefined, `should accept ${email}`);
  }
  assert.ok(validateRegistration({ ...good, email: `${'a'.repeat(65)}@example.com` }).errors.email);
});

test('password: at least 8 characters and at least one number', () => {
  assert.ok(validateRegistration({ ...good, password: 'short1', confirmPassword: 'short1' }).errors.password);
  assert.match(
    validateRegistration({ ...good, password: 'nodigitshere', confirmPassword: 'nodigitshere' }).errors.password,
    /number/i
  );
  assert.equal(validateRegistration({ ...good, password: 'exactly8', confirmPassword: 'exactly8' }).errors.password, undefined);
  assert.equal(validateRegistration({ ...good, password: 'sevenn7', confirmPassword: 'sevenn7' }).errors.password !== undefined, true);
});

test('password is never trimmed or altered', () => {
  const result = validateRegistration({ ...good, password: ' spaced pass1 ', confirmPassword: ' spaced pass1 ' });
  assert.equal(result.valid, true);
  assert.equal(result.values.password, ' spaced pass1 ');
});

test('password longer than bcrypt can use (72 bytes) is rejected', () => {
  const longPassword = 'a1'.repeat(37);
  assert.ok(validateRegistration({ ...good, password: longPassword, confirmPassword: longPassword }).errors.password);
  const multibyte = '€'.repeat(25) + '1';
  assert.ok(validateRegistration({ ...good, password: multibyte, confirmPassword: multibyte }).errors.password);
  const fine = 'a'.repeat(71) + '1';
  assert.equal(validateRegistration({ ...good, password: fine, confirmPassword: fine }).errors.password, undefined);
});

test('confirmation must match', () => {
  assert.match(validateRegistration({ ...good, confirmPassword: 'different1' }).errors.confirmPassword, /match/i);
  assert.ok(validateRegistration({ ...good, confirmPassword: '' }).errors.confirmPassword);
  assert.ok(validateRegistration({ ...good, confirmPassword: undefined }).errors.confirmPassword);
});

test('name rules', () => {
  assert.ok(validateRegistration({ ...good, fullName: '   ' }).errors.fullName);
  assert.ok(validateRegistration({ ...good, fullName: 'A' }).errors.fullName);
  assert.ok(validateRegistration({ ...good, fullName: 'x'.repeat(101) }).errors.fullName);
  assert.ok(validateRegistration({ ...good, fullName: 'Bad\u0000Name' }).errors.fullName);
  assert.equal(validateRegistration({ ...good, fullName: 'Zoë Müller-Åström' }).errors.fullName, undefined);
});

test('login validation only requires both fields', () => {
  assert.equal(validateLogin({ email: 'a@b.co', password: 'x' }).valid, true);
  assert.equal(validateLogin({ email: '', password: 'x' }).valid, false);
  assert.equal(validateLogin({ email: 'a@b.co', password: '' }).valid, false);
  assert.equal(validateLogin({ email: ' A@B.co ', password: 'x' }).values.email, 'a@b.co');
});
