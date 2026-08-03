const pool = require('../config/database');
const { runMigrations } = require('../migrations/runner');

let ready = false;

async function initializeDatabase() {
  await pool.query('SELECT 1');
  await runMigrations(pool);
  ready = true;
  return pool;
}

function isReady() { return ready; }
function getPool() { return pool; }

module.exports = { initializeDatabase, isReady, getPool };
