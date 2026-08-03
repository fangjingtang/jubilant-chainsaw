async function columnExists(connection, columnName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE()
        AND BINARY table_name = 'users'
        AND BINARY column_name = ?
      LIMIT 1`,
    [columnName]
  );
  return rows.length > 0;
}

async function up(connection) {
  if (!(await columnExists(connection, 'security_question'))) {
    await connection.query('ALTER TABLE users ADD COLUMN security_question VARCHAR(100) NULL');
  }
  if (!(await columnExists(connection, 'security_answer_hash'))) {
    await connection.query('ALTER TABLE users ADD COLUMN security_answer_hash VARCHAR(255) NULL');
  }
}

module.exports = { up };
