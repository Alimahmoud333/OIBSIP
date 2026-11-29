'use strict';

const { loadEnvFile, loadConfig } = require('./config/env');
const { openDatabase } = require('./db/connection');
const { runMigrations } = require('./db/migrate');
const { createPasswordHasher } = require('./utils/passwordHasher');
const { createApp } = require('./app');

function start() {
  let config;
  try {
    loadEnvFile();
    config = loadConfig();
  } catch (error) {
    console.error(`Configuration error: ${error.message}`);
    process.exit(1);
  }

  const db = openDatabase(config.databasePath);
  const applied = runMigrations(db, config.paths.migrations);
  if (applied.length > 0) {
    console.log(`Database updated: ${applied.join(', ')}`);
  }

  const passwordHasher = createPasswordHasher({ rounds: config.bcryptRounds });
  const { app, sessionStore } = createApp({ config, db, passwordHasher });

  const server = app.listen(config.port, () => {
    console.log(`Gatehouse is running at http://localhost:${config.port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received, shutting down.`);
    server.close(() => {
      sessionStore.close();
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
