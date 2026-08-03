async function tableExists(connection, tableName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.tables
      WHERE table_schema = DATABASE() AND BINARY table_name = ? LIMIT 1`,
    [tableName]
  );
  return rows.length > 0;
}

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

async function getColumns(connection, tableName) {
  const [rows] = await connection.query(
    `SELECT column_name FROM information_schema.columns
      WHERE table_schema = DATABASE() AND BINARY table_name = ?`,
    [tableName]
  );
  return new Set(rows.map((row) => row.column_name));
}

async function up(connection) {
  if (await tableExists(connection, 'Users')) {
    const columns = await getColumns(connection, 'Users');
    const [legacyUsers] = await connection.query('SELECT * FROM `Users`');
    for (const user of legacyUsers) {
      const [existing] = await connection.query('SELECT id FROM users WHERE id = ? LIMIT 1', [user.id]);
      if (existing.length > 0) continue;

      await connection.query(
        `INSERT INTO users (id, username, password, phone, campus, avatar, bio, is_admin)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          columns.has('username') ? user.username : '',
          columns.has('password') ? user.password : '',
          columns.has('phone') ? user.phone : null,
          columns.has('campus') ? user.campus : null,
          columns.has('avatar') ? user.avatar : null,
          columns.has('bio') ? user.bio : null,
          columns.has('is_admin') ? user.is_admin : 0
        ]
      );
    }
  }

  if (!(await tableExists(connection, 'Products'))) return;
  if (!(await columnExists(connection, 'products', 'legacy_case_products_id'))) {
    await connection.query(
      'ALTER TABLE products ADD COLUMN legacy_case_products_id INT NULL UNIQUE'
    );
  }

  const columns = await getColumns(connection, 'Products');
  const pick = (preferred, fallback, defaultSql = 'NULL') => {
    if (columns.has(preferred)) return `\`${preferred}\``;
    if (fallback && columns.has(fallback)) return `\`${fallback}\``;
    return defaultSql;
  };
  const [legacyProducts] = await connection.query(
    `SELECT id,
            ${pick('product_name', 'title', "''")} AS product_name,
            ${pick('category', null, "'其他'")} AS category,
            ${pick('price', null, '0')} AS price,
            ${pick('image_url', 'images')} AS image_url,
            ${pick('description')} AS description,
            ${pick('address', 'location')} AS address,
            ${pick('seller_id', 'sellerId', '0')} AS seller_id,
            ${pick('seller_name', 'sellerName', "''")} AS seller_name,
            ${pick('create_time', 'created_at', 'CURRENT_TIMESTAMP')} AS create_time,
            ${pick('is_active', null, '1')} AS is_active
       FROM \`Products\``
  );

  for (const product of legacyProducts) {
    await connection.query(
      `INSERT INTO products
        (product_name, category, price, image_url, description, address,
         seller_id, seller_name, create_time, is_active, legacy_case_products_id)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        FROM dual
       WHERE NOT EXISTS (
         SELECT 1 FROM products
          WHERE legacy_case_products_id = ?
             OR (product_name = ? AND seller_id = ? AND price = ?)
       )`,
      [
        product.product_name,
        product.category,
        product.price,
        product.image_url,
        product.description,
        product.address,
        product.seller_id,
        product.seller_name,
        product.create_time,
        product.is_active,
        product.id,
        product.id,
        product.product_name,
        product.seller_id,
        product.price
      ]
    );
  }
}

module.exports = { up };
