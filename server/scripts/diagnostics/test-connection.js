// 测试数据库连接
const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
  try {
    console.log('正在尝试连接数据库...');
    console.log('主机:', process.env.DB_HOST);
    console.log('用户:', process.env.DB_USER);
    console.log('数据库:', process.env.DB_NAME);
    console.log('端口:', process.env.DB_PORT);

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ 数据库连接成功！');

    // 测试查询
    const [rows] = await connection.execute('SELECT 1 as test');
    console.log('✅ 查询测试通过:', rows[0]);

    // 显示数据库信息
    const [dbInfo] = await connection.execute('SELECT DATABASE() as db_name');
    console.log('✅ 当前数据库:', dbInfo[0].db_name);

    await connection.end();
    console.log('✅ 所有测试通过！数据库连接正常。');
    process.exit(0);
  } catch (error) {
    console.error('❌ 数据库连接失败:');
    console.error('错误信息:', error.message);
    console.error('错误代码:', error.code);
    process.exit(1);
  }
}

testConnection();
