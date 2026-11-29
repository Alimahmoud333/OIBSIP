'use strict';

const fs = require('node:fs');
const path = require('node:path');
// node:sqlite ships with Node 22.13+, so there is no native add-on to build
const { DatabaseSync } = require('node:sqlite');

function openDatabase(databasePath) {
  if (databasePath !== ':memory:') {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  if (databasePath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  return db;
}

module.exports = { openDatabase };
