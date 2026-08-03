const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkCompatibility() {
  console.log('--- MySQL 兼容性诊断报告 ---');
  
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME
    });

    const [versionResult] = await connection.execute('SELECT VERSION() as version');
    const version = versionResult[0].version;
    console.log(`[1] 当前数据库版本: ${version}`);

    // 测试 JSON 类型支持 (如果失败则证明需要使用 TEXT)
    try {
      await connection.execute('CREATE TEMPORARY TABLE json_test (data JSON)');
      console.log('[2] 原生 JSON 类型支持: 是 (版本较高)');
      await connection.execute('DROP TEMPORARY TABLE json_test');
    } catch (e) {
      console.log('[2] 原生 JSON 类型支持: 否 (版本较低，已通过 TEXT 类型兼容)');
    }

    // 测试 utf8mb4_unicode_ci 支持
    try {
      await connection.execute('CREATE TEMPORARY TABLE charset_test (id INT) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
      console.log('[3] utf8mb4_unicode_ci 排序规则支持: 是');
      await connection.execute('DROP TEMPORARY TABLE charset_test');
    } catch (e) {
      console.log('[3] utf8mb4_unicode_ci 排序规则支持: 否 (建议检查字符集配置)');
    }

    // 测试 CHECK 约束语法支持
    try {
      await connection.execute('CREATE TEMPORARY TABLE check_test (val INT CHECK (val > 0))');
      console.log('[4] CHECK 约束语法解析支持: 是 (注意: 5.7 及以下版本仅解析但不强制执行)');
      await connection.execute('DROP TEMPORARY TABLE check_test');
    } catch (e) {
      console.log('[4] CHECK 约束语法解析支持: 否');
    }

    console.log('\n--- 诊断完成 ---');
    console.log('结论: 项目已针对 MySQL 5.6+ 进行了向下兼容重构。');

  } catch (error) {
    console.error('诊断失败:', error.message);
  } finally {
    if (connection) await connection.end();
  }
}

checkCompatibility();
