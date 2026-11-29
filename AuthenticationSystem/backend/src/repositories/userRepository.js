'use strict';

const SQLITE_CONSTRAINT_UNIQUE = 2067;

class EmailAlreadyRegisteredError extends Error {
  constructor() {
    super('An account with this email already exists.');
    this.name = 'EmailAlreadyRegisteredError';
  }
}

function isUniqueViolation(error) {
  return (
    error &&
    (error.errcode === SQLITE_CONSTRAINT_UNIQUE ||
      /UNIQUE constraint failed/i.test(String(error.message)))
  );
}

function toUserRecord(row) {
  if (!row) {
    return null;
  }
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password,
    createdAt: row.created_at
  };
}

function createUserRepository(db) {
  const insertUser = db.prepare('INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)');
  const selectByEmail = db.prepare(
    'SELECT id, full_name, email, password, created_at FROM users WHERE email = ?'
  );
  const selectById = db.prepare(
    'SELECT id, full_name, email, password, created_at FROM users WHERE id = ?'
  );

  return {

    create({ fullName, email, passwordHash }) {
      try {
        const result = insertUser.run(fullName, email, passwordHash);
        return Number(result.lastInsertRowid);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new EmailAlreadyRegisteredError();
        }
        throw error;
      }
    },

    findByEmail(email) {
      return toUserRecord(selectByEmail.get(email));
    },

    findById(id) {
      return toUserRecord(selectById.get(id));
    }
  };
}

module.exports = { createUserRepository, EmailAlreadyRegisteredError };
