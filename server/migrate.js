const mysql = require('mysql2/promise');
require('dotenv').config();
const { runMigrations } = require('./migrations/runner');

async function main() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 2,
    multipleStatements: true
  });

  try {
    await runMigrations(pool);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('[Migration] failed:', error.message);
  process.exitCode = 1;
});
