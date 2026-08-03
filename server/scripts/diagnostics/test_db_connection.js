const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
  console.log('=== 远程数据库连接测试 ===\n');
  console.log('连接配置:');
  console.log(`  主机：${process.env.DB_HOST}`);
  console.log(`  用户：${process.env.DB_USER}`);
  console.log(`  数据库：${process.env.DB_NAME}`);
  console.log(`  端口：${process.env.DB_PORT || 3306}\n`);

  try {
    console.log('正在连接远程数据库...');
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: parseInt(process.env.DB_PORT) || 3306
    });

    console.log('✅ 连接成功！\n');

    // 测试查询
    console.log('执行测试查询...');
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ 查询成功:', rows[0]);

    // 获取数据库信息
    console.log('\n数据库信息:');
    const [dbInfo] = await connection.execute('SELECT DATABASE() as db, VERSION() as version, USER() as user');
    console.log(`  当前数据库：${dbInfo[0].db}`);
    console.log(`  MySQL 版本：${dbInfo[0].version}`);
    console.log(`  连接用户：${dbInfo[0].user}`);

    // 获取表列表
    console.log('\n数据库表列表:');
    const [tables] = await connection.execute('SHOW TABLES');
    tables.forEach((table, index) => {
      const tableName = Object.values(table)[0];
      console.log(`  ${index + 1}. ${tableName}`);
    });

    // 检查 products 表结构
    console.log('\nproducts 表结构:');
    const [columns] = await connection.execute('DESCRIBE products');
    columns.forEach(col => {
      console.log(`  - ${col.Field} (${col.Type})`);
    });

    // 检查 products 表数据
    console.log('\nproducts 表数据:');
    const [products] = await connection.execute('SELECT id, product_name, price, seller_name FROM products LIMIT 5');
    if (products.length > 0) {
      products.forEach(p => {
        console.log(`  - ID: ${p.id}, 名称：${p.product_name}, 价格：${p.price}, 卖家：${p.seller_name}`);
      });
    } else {
      console.log('  (无数据)');
    }

    await connection.end();
    console.log('\n✅ 连接测试完成！');

  } catch (error) {
    console.error('❌ 连接失败:', error.message);
    console.error('错误详情:', {
      code: error.code,
      errno: error.errno,
      sqlMessage: error.sqlMessage
    });
    process.exit(1);
  }
}

testConnection();
