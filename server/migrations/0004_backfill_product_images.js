async function tableExists(connection, tableName) {
  const [rows] = await connection.query(
    `SELECT 1 FROM information_schema.tables
      WHERE table_schema = DATABASE() AND BINARY table_name = ? LIMIT 1`,
    [tableName]
  );
  return rows.length > 0;
}

async function up(connection) {
  if (!(await tableExists(connection, 'products'))) return;

  await connection.query(
    `INSERT INTO product_images (product_id, url, sort_order)
     SELECT p.id, TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(p.image_url, ',', seq.n), ',', -1)), seq.n - 1
       FROM products p
       JOIN (
         SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4
         UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8
         UNION ALL SELECT 9 UNION ALL SELECT 10
       ) seq
         ON p.image_url IS NOT NULL
        AND p.image_url <> ''
        AND seq.n <= 1 + LENGTH(p.image_url) - LENGTH(REPLACE(p.image_url, ',', ''))
      WHERE TRIM(SUBSTRING_INDEX(SUBSTRING_INDEX(p.image_url, ',', seq.n), ',', -1)) <> ''
        AND NOT EXISTS (
          SELECT 1 FROM product_images i
           WHERE i.product_id = p.id
        )`
  );

  if (await tableExists(connection, 'enhanced_product_images')) {
    await connection.query(
      `INSERT INTO product_images (product_id, url, sort_order)
       SELECT p.id, e.url, e.sort_order
         FROM enhanced_product_images e
         JOIN products p ON p.legacy_enhanced_product_id = e.product_id
        WHERE NOT EXISTS (
          SELECT 1 FROM product_images i
           WHERE i.product_id = p.id AND i.url = e.url
        )`
    );
  }
}

module.exports = { up };
