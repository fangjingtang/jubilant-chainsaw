const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = __dirname;

function getMigrationFiles() {
  return fs.readdirSync(MIGRATIONS_DIR)
    .filter((name) => /^\d+_.+\.(sql|js)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

async function tableExists(connection, tableName) {
  const [rows] = await connection.query(
    `SELECT 1
       FROM information_schema.tables
      WHERE table_schema = DATABASE()
        AND BINARY table_name = ?
      LIMIT 1`,
    [tableName]
  );
  return rows.length > 0;
}

async function runMigration(connection, fileName) {
  const fullPath = path.join(MIGRATIONS_DIR, fileName);
  if (fileName.toLowerCase().endsWith('.sql')) {
    const sql = fs.readFileSync(fullPath, 'utf8').trim();
    if (!sql) return;
    // mysql2 不会自动执行多条 SQL；迁移文件包含建表语句时逐条执行。
    const statements = sql.split(/;\s*(?:\r?\n|$)/).map(statement => statement.trim()).filter(Boolean);
    for (const statement of statements) await connection.query(statement);
    return;
  }

  const migration = require(fullPath);
  if (!migration || typeof migration.up !== 'function') {
    throw new Error(`Migration ${fileName} must export an up(connection) function`);
  }
  await migration.up(connection);
}

async function runMigrations(pool) {
  const connection = await pool.getConnection();
  try {
    const files = getMigrationFiles();
    if (files.length === 0) {
      throw new Error('No numbered migrations found in server/migrations');
    }

    let hasMigrationTable = await tableExists(connection, 'schema_migrations');
    for (const fileName of files) {
      const [version] = fileName.split('_', 1);
      if (hasMigrationTable) {
        const [applied] = await connection.query(
          'SELECT 1 FROM schema_migrations WHERE version = ? LIMIT 1',
          [fileName]
        );
        if (applied.length > 0) continue;
      }

      console.log(`[Migration] applying ${fileName}`);
      await runMigration(connection, fileName);

      if (!hasMigrationTable) {
        hasMigrationTable = await tableExists(connection, 'schema_migrations');
      }
      if (!hasMigrationTable) {
        throw new Error(`${fileName} must create schema_migrations before it can be recorded`);
      }
      await connection.query(
        'INSERT INTO schema_migrations (version) VALUES (?)',
        [fileName]
      );
      console.log(`[Migration] applied ${version}`);
    }
  } finally {
    connection.release();
  }
}

module.exports = { runMigrations };
