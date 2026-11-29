'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { validateRegistration, validateLogin } = require('../src/utils/validators');
const client = require(path.resolve(__dirname, '..', '..', 'frontend', 'public', 'js', 'validation.js'));

const names = ['Ada Lovelace', '', '   ', 'A', 'x'.repeat(101), 'Bad\u0000Name', 'Zoë Müller', '  Spaced   Out  '];
const emails = ['ada@example.com', '', '  ', 'plain', 'a@b', 'A@B.CO', 'a b@c.de', `${'a'.repeat(65)}@x.com`, `a@${'b'.repeat(250)}.com`];
const passwords = ['', 'short1', 'nodigitshere', 'exactly8', 'valid-pass-1', 'a'.repeat(71) + '1', 'a1'.repeat(37), '€'.repeat(25) + '1', '        '];

test('registration: same fields flagged with the same messages', () => {
  let compared = 0;
  for (const fullName of names) {
    for (const email of emails) {
      for (const password of passwords) {
        for (const confirmPassword of [password, 'different1', '']) {
          const input = { fullName, email, password, confirmPassword };
          assert.deepEqual(
            client.validateRegistrationForm(input),
            validateRegistration(input).errors,
            `mismatch for ${JSON.stringify(input)}`
          );
          compared += 1;
        }
      }
    }
  }
  assert.equal(compared, names.length * emails.length * passwords.length * 3);
});

test('login: the browser flags exactly the cases the server rejects', () => {
  for (const email of ['', '  ', 'a@b.co']) {
    for (const password of ['', 'x']) {
      const input = { email, password };
      assert.equal(Object.keys(client.validateLoginForm(input)).length === 0, validateLogin(input).valid);
    }
  }
});
