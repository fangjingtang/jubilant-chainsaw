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
  if (!(await tableExists(connection, 'goods'))) return;

  if (!(await columnExists(connection, 'products', 'legacy_goods_id'))) {
    await connection.query(
      'ALTER TABLE products ADD COLUMN legacy_goods_id INT NULL UNIQUE'
    );
  }
  if (!(await columnExists(connection, 'products', 'original_price'))) {
    await connection.query(
      'ALTER TABLE products ADD COLUMN original_price DECIMAL(10,2) NULL'
    );
  }
  if (!(await columnExists(connection, 'products', 'category_id'))) {
    await connection.query('ALTER TABLE products ADD COLUMN category_id INT NULL');
  }

  const columns = await getColumns(connection, 'goods');
  const pick = (preferred, fallback, defaultSql = 'NULL') => {
    if (columns.has(preferred)) return `\`${preferred}\``;
    if (fallback && columns.has(fallback)) return `\`${fallback}\``;
    return defaultSql;
  };
  const [goods] = await connection.query(
    `SELECT id,
            ${pick('product_name', 'title')} AS product_name,
            ${pick('category', null, "'其他'")} AS category,
            ${pick('price', null, '0')} AS price,
            ${pick('image_url', 'images')} AS image_url,
            ${pick('description')} AS description,
            ${pick('address', 'location')} AS address,
            ${pick('sellerId', 'seller_id')} AS seller_id,
            ${pick('seller_name', 'sellerName', "''")} AS seller_name,
            ${pick('status', null, "'on_sale'")} AS status,
            ${pick('create_time', 'publishTime', 'CURRENT_TIMESTAMP')} AS create_time,
            ${pick('originalPrice', 'original_price')} AS original_price
       FROM goods`
  );

  for (const item of goods) {
    await connection.query(
      `INSERT INTO products
        (product_name, category, price, original_price, image_url, description,
         address, seller_id, seller_name, create_time, is_active, legacy_goods_id)
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        FROM dual
       WHERE NOT EXISTS (
         SELECT 1 FROM products
          WHERE legacy_goods_id = ?
             OR (product_name = ? AND seller_id = ? AND price = ?)
       )`,
      [
        item.product_name,
        item.category,
        item.price,
        item.original_price,
        item.image_url,
        item.description,
        item.address,
        item.seller_id,
        item.seller_name,
        item.create_time,
        item.status === 'on_sale' ? 1 : 0,
        item.id,
        item.id,
        item.product_name,
        item.seller_id,
        item.price
      ]
    );
  }

  if (await tableExists(connection, 'enhanced_products')) {
    if (!(await columnExists(connection, 'products', 'legacy_enhanced_product_id'))) {
      await connection.query(
        'ALTER TABLE products ADD COLUMN legacy_enhanced_product_id INT NULL UNIQUE'
      );
    }

    const hasEnhancedCategories = await tableExists(connection, 'enhanced_categories');
    const categoryJoin = hasEnhancedCategories
      ? 'LEFT JOIN enhanced_categories ec ON ec.id = ep.category_id'
      : '';
    const categorySelect = hasEnhancedCategories ? "COALESCE(ec.name, '其他')" : "'其他'";
    const categoryIdSelect = hasEnhancedCategories ? 'ep.category_id' : 'NULL';
    const [enhancedProducts] = await connection.query(
      `SELECT ep.id, ep.title AS product_name, ${categorySelect} AS category,
              ${categoryIdSelect} AS category_id, ep.description, ep.price,
              ep.stock, ep.status, ep.seller_id, COALESCE(u.username, '') AS seller_name,
              ep.created_at
         FROM enhanced_products ep
         LEFT JOIN users u ON u.id = ep.seller_id
         ${categoryJoin}`
    );

    for (const item of enhancedProducts) {
      await connection.query(
        `INSERT INTO products
          (product_name, category, category_id, description, price, stock,
           seller_id, seller_name, create_time, is_active, legacy_enhanced_product_id)
         SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
          FROM dual
         WHERE NOT EXISTS (
           SELECT 1 FROM products
            WHERE legacy_enhanced_product_id = ?
               OR (product_name = ? AND seller_id = ? AND price = ?)
         )`,
        [
          item.product_name,
          item.category,
          item.category_id,
          item.description,
          item.price,
          item.stock || 1,
          item.seller_id,
          item.seller_name,
          item.created_at,
          item.status === 'on_sale' ? 1 : 0,
          item.id,
          item.id,
          item.product_name,
          item.seller_id,
          item.price
        ]
      );
    }
  }
}

module.exports = { up };
