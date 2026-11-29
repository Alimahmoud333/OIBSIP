'use strict';

function createPasswordHasher({ rounds }) {
  const bcrypt = require('bcrypt');
  return {
    hash(plainPassword) {
      return bcrypt.hash(plainPassword, rounds);
    },
    verify(plainPassword, storedHash) {
      return bcrypt.compare(plainPassword, storedHash);
    }
  };
}

module.exports = { createPasswordHasher };
