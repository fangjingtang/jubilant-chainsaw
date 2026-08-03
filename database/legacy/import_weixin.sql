-- =====================================================
-- 微信数据库导入脚本
-- 数据库: weixin
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

USE weixin;

-- =====================================================
-- 微信用户表
-- =====================================================
CREATE TABLE IF NOT EXISTS wx_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  openid VARCHAR(100) UNIQUE NOT NULL COMMENT '微信openid',
  unionid VARCHAR(100) COMMENT '微信unionid',
  nickname VARCHAR(100) COMMENT '微信昵称',
  avatar VARCHAR(255) COMMENT '微信头像',
  phone VARCHAR(20) COMMENT '手机号',
  session_key VARCHAR(255) COMMENT '会话密钥',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 微信登录日志表
-- =====================================================
CREATE TABLE IF NOT EXISTS wx_login_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  login_type VARCHAR(20) DEFAULT 'wechat' COMMENT '登录类型',
  ip_address VARCHAR(50) COMMENT '登录IP',
  device_info VARCHAR(255) COMMENT '设备信息',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES wx_users(id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 微信订阅消息模板表
-- =====================================================
CREATE TABLE IF NOT EXISTS wx_message_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_id VARCHAR(100) NOT NULL COMMENT '模板ID',
  template_name VARCHAR(100) NOT NULL COMMENT '模板名称',
  content TEXT COMMENT '模板内容',
  status TINYINT(1) DEFAULT 1 COMMENT '状态: 0-禁用, 1-启用',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 微信小程序配置表
-- =====================================================
CREATE TABLE IF NOT EXISTS wx_config (
  id INT AUTO_INCREMENT PRIMARY KEY,
  config_key VARCHAR(50) UNIQUE NOT NULL COMMENT '配置键',
  config_value TEXT COMMENT '配置值',
  description VARCHAR(255) COMMENT '配置说明',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 插入默认配置
-- =====================================================
INSERT INTO wx_config (config_key, config_value, description) VALUES
('app_id', 'wxc00ac0bd87bbb2da', '小程序AppID'),
('app_secret', '', '小程序AppSecret'),
('token', '', '消息校验Token'),
('encoding_aes_key', '', '消息加解密Key');

-- =====================================================
-- 插入测试数据
-- =====================================================
INSERT INTO wx_users (openid, nickname, avatar) VALUES
('oABC1234567890', '测试微信用户1', 'https://example.com/avatar1.jpg'),
('oDEF1234567890', '测试微信用户2', 'https://example.com/avatar2.jpg'),
('oGHI1234567890', '测试微信用户3', 'https://example.com/avatar3.jpg');

INSERT INTO wx_message_templates (template_id, template_name, content) VALUES
('TPL001', '订单通知', '您的订单{{order_no}}已{{status}}'),
('TPL002', '商品提醒', '您关注的商品{{title}}有新动态'),
('TPL003', '系统通知', '{{content}}');

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 完成！
-- =====================================================
SELECT '✅ weixin 数据库导入完成！' AS message;
SELECT COUNT(*) AS wx_user_count FROM wx_users;
SELECT COUNT(*) AS template_count FROM wx_message_templates;
SELECT COUNT(*) AS config_count FROM wx_config;
