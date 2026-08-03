async function getLegacyTables(connection) {
  const [rows] = await connection.query(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = DATABASE()
        AND BINARY table_name IN ('goods', 'Products', 'Users')`
  );
  return rows.map((row) => row.table_name).filter((name) => !['products', 'users'].includes(name));
}

async function triggerExists(connection, triggerName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.triggers
      WHERE trigger_schema = DATABASE() AND trigger_name = ? LIMIT 1`,
    [triggerName]
  );
  return rows.length > 0;
}

async function createGuard(connection, tableName, operation) {
  const safeTable = tableName.replace(/[^A-Za-z0-9_]/g, '_');
  const triggerName = `trg_readonly_${safeTable}_${operation.toLowerCase()}`;
  if (await triggerExists(connection, triggerName)) return;
  await connection.query(
    `CREATE TRIGGER \`${triggerName}\`
     BEFORE ${operation} ON \`${tableName}\`
     FOR EACH ROW
     SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Legacy table is read-only'`
  );
}

async function up(connection) {
  for (const tableName of await getLegacyTables(connection)) {
    for (const operation of ['INSERT', 'UPDATE', 'DELETE']) {
      await createGuard(connection, tableName, operation);
    }
  }
}

module.exports = { up };
