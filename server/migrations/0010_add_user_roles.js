async function columnInfo(connection, tableName, columnName) {
  const [rows] = await connection.query(
    `SELECT DATA_TYPE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ? LIMIT 1`,
    [tableName, columnName]
  );
  return rows[0] || null;
}

async function up(connection) {
  const roleColumn = await columnInfo(connection, 'users', 'role');
  if (!roleColumn) {
    await connection.query("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'");
  } else if (!['varchar', 'char', 'text'].includes(String(roleColumn.DATA_TYPE).toLowerCase())) {
    await connection.query("ALTER TABLE users MODIFY COLUMN role VARCHAR(20) NOT NULL DEFAULT 'user'");
  }
  await connection.query("UPDATE users SET role = CASE WHEN is_admin = 1 THEN 'admin' ELSE 'user' END");
}

module.exports = { up };
