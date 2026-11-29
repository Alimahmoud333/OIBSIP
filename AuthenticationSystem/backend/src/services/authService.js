'use strict';

const crypto = require('node:crypto');
const { EmailAlreadyRegisteredError } = require('../repositories/userRepository');

function toPublicUser(user) {
  return { id: user.id, fullName: user.fullName, email: user.email, createdAt: user.createdAt };
}

function createAuthService({ userRepository, passwordHasher }) {
  let dummyHashPromise = null;

  // unknown emails are checked against a throwaway hash so they take as long as a wrong password
  function getDummyHash() {
    if (!dummyHashPromise) {
      dummyHashPromise = passwordHasher.hash(crypto.randomBytes(16).toString('hex'));
    }
    return dummyHashPromise;
  }

  return {
    async register({ fullName, email, password }) {
      if (userRepository.findByEmail(email)) {
        throw new EmailAlreadyRegisteredError();
      }
      const passwordHash = await passwordHasher.hash(password);

      const id = userRepository.create({ fullName, email, passwordHash });
      return toPublicUser(userRepository.findById(id));
    },

    async authenticate({ email, password }) {
      const user = userRepository.findByEmail(email);
      const hashToCheck = user ? user.passwordHash : await getDummyHash();
      const passwordMatches = await passwordHasher.verify(password, hashToCheck);
      return user && passwordMatches ? toPublicUser(user) : null;
    },

    getUserById(id) {
      const user = userRepository.findById(id);
      return user ? toPublicUser(user) : null;
    }
  };
}

module.exports = { createAuthService, toPublicUser };
