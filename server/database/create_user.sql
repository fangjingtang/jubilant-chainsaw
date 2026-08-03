-- 创建无密码的root用户（仅用于开发环境）
-- 注意：这仅用于本地开发，生产环境请使用强密码

-- 方法1：直接创建无密码用户
CREATE USER IF NOT EXISTS 'root'@'localhost' IDENTIFIED BY '';

-- 方法2：如果用户已存在，修改密码
ALTER USER 'root'@'localhost' IDENTIFIED BY '';

-- 授予所有权限
GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';

-- 刷新权限
FLUSH PRIVILEGES;

-- 验证用户是否创建成功 (兼容不同版本的密码列名)
SELECT user, host FROM mysql.user WHERE user = 'root';

-- 提示信息
SELECT '无密码root用户创建成功！' AS message;