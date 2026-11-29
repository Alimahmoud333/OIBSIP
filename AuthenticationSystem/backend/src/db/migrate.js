'use strict';

const fs = require('node:fs');
const path = require('node:path');

function runMigrations(db, migrationsDir) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);

  const alreadyApplied = new Set(
    db.prepare('SELECT name FROM schema_migrations').all().map((row) => row.name)
  );
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const newlyApplied = [];
  for (const file of files) {
    if (alreadyApplied.has(file)) {
      continue;
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.exec('BEGIN');
    try {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(file);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw new Error(`Migration ${file} failed: ${error.message}`);
    }
    newlyApplied.push(file);
  }
  return newlyApplied;
}

module.exports = { runMigrations };

if (require.main === module) {
  const { loadEnvFile } = require('../config/env');
  const { openDatabase } = require('./connection');

  loadEnvFile();

  const config = require('../config/env').loadConfig({
    ...process.env,
    SESSION_SECRET: process.env.SESSION_SECRET || 'x'.repeat(32)
  });

  const db = openDatabase(config.databasePath);
  try {
    const applied = runMigrations(db, config.paths.migrations);
    console.log(
      applied.length
        ? `Applied migrations: ${applied.join(', ')}`
        : 'Database is already up to date.'
    );
    console.log(`Database file: ${config.databasePath}`);
  } finally {
    db.close();
  }
}
