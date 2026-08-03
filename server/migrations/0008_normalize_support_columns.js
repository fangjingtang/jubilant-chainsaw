async function columnExists(connection, tableName, columnName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE()
        AND BINARY table_name = ?
        AND BINARY column_name = ?
      LIMIT 1`,
    [tableName, columnName]
  );
  return rows.length > 0;
}

async function renameIfNeeded(connection, tableName, oldName, newName, definition) {
  if (!(await columnExists(connection, tableName, newName)) && await columnExists(connection, tableName, oldName)) {
    await connection.query(
      `ALTER TABLE \`${tableName}\` CHANGE COLUMN \`${oldName}\` \`${newName}\` ${definition}`
    );
  }
}

async function addIfMissing(connection, tableName, columnName, definition) {
  if (!(await columnExists(connection, tableName, columnName))) {
    await connection.query(
      `ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${definition}`
    );
  }
}

async function up(connection) {
  await renameIfNeeded(connection, 'user_behavior', 'goods_id', 'product_id', 'INT NULL');
  await renameIfNeeded(connection, 'price_history', 'goods_id', 'product_id', 'INT NOT NULL');
  await renameIfNeeded(connection, 'reports', 'reporterId', 'reporter_id', 'INT NOT NULL');
  await addIfMissing(connection, 'notifications', 'status', "VARCHAR(20) NOT NULL DEFAULT 'published'");
  await addIfMissing(connection, 'notifications', 'created_by', 'INT NULL');
  await addIfMissing(connection, 'notifications', 'updated_at', 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
}

module.exports = { up };
