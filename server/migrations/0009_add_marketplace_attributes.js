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

async function addIfMissing(connection, columnName, definition) {
  if (!(await columnExists(connection, 'products', columnName))) {
    await connection.query(`ALTER TABLE products ADD COLUMN \`${columnName}\` ${definition}`);
  }
}

async function up(connection) {
  await addIfMissing(connection, 'views', 'INT NOT NULL DEFAULT 0');
  await addIfMissing(connection, 'want_count', 'INT NOT NULL DEFAULT 0');
  await addIfMissing(connection, 'condition_level', "VARCHAR(20) NOT NULL DEFAULT ''");
  await addIfMissing(connection, 'location', "VARCHAR(100) NOT NULL DEFAULT ''");

  if (await columnExists(connection, 'favorites', 'product_id')) {
    await connection.query(
      `UPDATE products p
          SET p.want_count = (
            SELECT COUNT(*) FROM favorites f WHERE f.product_id = p.id
          )`
    );
  }
}

module.exports = { up };
