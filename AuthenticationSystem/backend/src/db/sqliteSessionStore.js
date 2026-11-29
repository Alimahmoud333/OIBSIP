'use strict';

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

function createSqliteSessionStore(session, db, options = {}) {
  const now = options.now || Date.now;
  const cleanupIntervalMs = options.cleanupIntervalMs || CLEANUP_INTERVAL_MS;

  const selectSession = db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires_at > ?');
  const upsertSession = db.prepare(
    `INSERT INTO sessions (sid, data, expires_at) VALUES (?, ?, ?)
     ON CONFLICT(sid) DO UPDATE SET data = excluded.data, expires_at = excluded.expires_at`
  );
  const updateExpiry = db.prepare('UPDATE sessions SET expires_at = ? WHERE sid = ?');
  const deleteSession = db.prepare('DELETE FROM sessions WHERE sid = ?');
  const deleteExpired = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  function expiryOf(sessionData) {
    const expires = sessionData && sessionData.cookie && sessionData.cookie.expires;
    const time = expires ? new Date(expires).getTime() : NaN;
    return Number.isNaN(time) ? now() + DEFAULT_TTL_MS : time;
  }

  class SqliteSessionStore extends session.Store {
    constructor() {
      super();
      this.cleanupTimer = setInterval(() => this.removeExpired(), cleanupIntervalMs);
      // do not keep the process alive just for cleanup
      this.cleanupTimer.unref();
    }

    get(sid, callback) {
      try {
        const row = selectSession.get(sid, now());
        callback(null, row ? JSON.parse(row.data) : null);
      } catch (error) {
        callback(error);
      }
    }

    set(sid, sessionData, callback) {
      try {
        upsertSession.run(sid, JSON.stringify(sessionData), expiryOf(sessionData));
        callback(null);
      } catch (error) {
        callback(error);
      }
    }

    touch(sid, sessionData, callback) {
      try {
        updateExpiry.run(expiryOf(sessionData), sid);
        callback(null);
      } catch (error) {
        callback(error);
      }
    }

    destroy(sid, callback) {
      try {
        deleteSession.run(sid);
        callback(null);
      } catch (error) {
        callback(error);
      }
    }

    removeExpired() {
      try {
        deleteExpired.run(now());
      } catch (error) {
        console.error('Could not remove expired sessions:', error.message);
      }
    }

    close() {
      clearInterval(this.cleanupTimer);
    }
  }

  return new SqliteSessionStore();
}

module.exports = { createSqliteSessionStore };
