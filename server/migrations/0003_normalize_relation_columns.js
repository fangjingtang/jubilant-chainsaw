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

async function tableExists(connection, tableName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.tables
      WHERE table_schema = DATABASE() AND BINARY table_name = ? LIMIT 1`,
    [tableName]
  );
  return rows.length > 0;
}

async function renameIfNeeded(connection, tableName, oldName, newName, definition) {
  const hasNew = await columnExists(connection, tableName, newName);
  const hasOld = await columnExists(connection, tableName, oldName);
  if (!hasNew && hasOld) {
    await connection.query(
      `ALTER TABLE \`${tableName}\` CHANGE COLUMN \`${oldName}\` \`${newName}\` ${definition}`
    );
  }
}

async function up(connection) {
  const renames = [
    ['orders', 'orderNo', 'order_no', 'VARCHAR(50) NOT NULL'],
    ['orders', 'goodsId', 'product_id', 'INT NOT NULL'],
    ['orders', 'buyerId', 'buyer_id', 'INT NOT NULL'],
    ['orders', 'sellerId', 'seller_id', 'INT NOT NULL'],
    ['orders', 'deliveryAddress', 'delivery_address', 'TEXT'],
    ['orders', 'deliveryPhone', 'delivery_phone', 'VARCHAR(20)'],
    ['orders', 'deliveryName', 'delivery_name', 'VARCHAR(50)'],
    ['favorites', 'userId', 'user_id', 'INT NOT NULL'],
    ['favorites', 'goodsId', 'product_id', 'INT NOT NULL'],
    ['messages', 'fromUserId', 'from_user_id', 'INT NOT NULL'],
    ['messages', 'toUserId', 'to_user_id', 'INT NOT NULL'],
    ['messages', 'goodsId', 'product_id', 'INT NULL'],
    ['messages', 'isRead', 'is_read', 'TINYINT(1) DEFAULT 0'],
    ['reviews', 'orderId', 'order_id', 'INT NOT NULL'],
    ['reviews', 'goodsId', 'product_id', 'INT NOT NULL'],
    ['reviews', 'reviewerId', 'reviewer_id', 'INT NOT NULL'],
    ['reviews', 'reviewedId', 'reviewed_id', 'INT NOT NULL']
  ];

  for (const [tableName, oldName, newName, definition] of renames) {
    await renameIfNeeded(connection, tableName, oldName, newName, definition);
  }

  if (!(await columnExists(connection, 'products', 'category_id'))) {
    await connection.query('ALTER TABLE products ADD COLUMN category_id INT NULL');
  }
  if (!(await columnExists(connection, 'products', 'original_price'))) {
    await connection.query('ALTER TABLE products ADD COLUMN original_price DECIMAL(10,2) NULL');
  }
  if (!(await columnExists(connection, 'products', 'legacy_goods_id'))) {
    await connection.query('ALTER TABLE products ADD COLUMN legacy_goods_id INT NULL UNIQUE');
  }
  if (await tableExists(connection, 'enhanced_products') && !(await columnExists(connection, 'products', 'legacy_enhanced_product_id'))) {
    await connection.query('ALTER TABLE products ADD COLUMN legacy_enhanced_product_id INT NULL UNIQUE');
  }

  if (await tableExists(connection, 'product_images')) {
    const [foreignKeys] = await connection.query(
      `SELECT DISTINCT constraint_name, referenced_table_name
         FROM information_schema.key_column_usage
        WHERE constraint_schema = DATABASE()
          AND table_name = 'product_images'
          AND referenced_table_name IS NOT NULL`
    );
    for (const foreignKey of foreignKeys) {
      if (foreignKey.referenced_table_name !== 'products') {
        await connection.query(`ALTER TABLE product_images DROP FOREIGN KEY \`${foreignKey.constraint_name}\``);
      }
    }

    if (await columnExists(connection, 'products', 'legacy_enhanced_product_id')) {
      await connection.query(
        `UPDATE product_images i
          JOIN products p ON p.legacy_enhanced_product_id = i.product_id
           SET i.product_id = p.id`
      );
    }

    const [canonicalForeignKey] = await connection.query(
      `SELECT 1 FROM information_schema.key_column_usage
        WHERE constraint_schema = DATABASE()
          AND table_name = 'product_images'
          AND referenced_table_name = 'products'
        LIMIT 1`
    );
    const [orphans] = await connection.query(
      `SELECT 1 FROM product_images i
        LEFT JOIN products p ON p.id = i.product_id
       WHERE p.id IS NULL
       LIMIT 1`
    );
    if (canonicalForeignKey.length === 0 && orphans.length === 0) {
      await connection.query(
        'ALTER TABLE product_images ADD CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE'
      );
    } else if (orphans.length > 0) {
      console.warn('[Migration] product_images contains orphan rows; foreign key repair is deferred');
    }
  }
}

module.exports = { up };
