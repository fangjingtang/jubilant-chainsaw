-- =====================================================
-- 本地数据库完整设置脚本
-- 项目: 闲鱼校园（二手交易平台）
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =====================================================
-- 创建数据库
-- =====================================================
CREATE DATABASE IF NOT EXISTS sgtpdi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sgtpdi;

-- =====================================================
-- 用户表
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(255),
  username VARCHAR(50),
  password VARCHAR(255) NOT NULL,
  nickname VARCHAR(100),
  phone VARCHAR(20),
  campus VARCHAR(50) DEFAULT '滁州学院会峰校区',
  faculties VARCHAR(255) DEFAULT '计算机与信息工程学院',
  professional VARCHAR(255) DEFAULT '软件工程',
  class_name VARCHAR(255) DEFAULT '软件232',
  avatar VARCHAR(255),
  qq VARCHAR(11),
  bio TEXT,
  is_admin TINYINT(1) DEFAULT 0,
  role INT DEFAULT 0 COMMENT '角色: 0-普通用户, 1-管理员',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  update_at DATETIME,
  status VARCHAR(20) DEFAULT 'active',
  balance DECIMAL(10,2) DEFAULT 0.00
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 商品表 (products)
-- =====================================================
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  originalPrice DECIMAL(10,2),
  image_url TEXT,
  images TEXT COMMENT '图片列表JSON',
  description TEXT,
  address TEXT,
  seller_id INT NOT NULL,
  seller_name VARCHAR(50) NOT NULL,
  create_time DATE NOT NULL,
  update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_active INT DEFAULT 1,
  stock INT DEFAULT 1,
  favorite_count INT DEFAULT 0,
  delivery_method INT DEFAULT 0,
  trade_type INT DEFAULT 0 COMMENT '交易类型: 0-线下, 1-线上',
  trade_address VARCHAR(255),
  condition_item VARCHAR(50) COMMENT '商品成色',
  status VARCHAR(20) DEFAULT 'on_sale' COMMENT '状态: on_sale, sold_out, removed',
  views INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 收藏表
-- =====================================================
CREATE TABLE IF NOT EXISTS favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  goodsId INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY (userId, goodsId)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 订单表
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orderNo VARCHAR(50) UNIQUE NOT NULL,
  goodsId INT NOT NULL,
  buyerId INT NOT NULL,
  sellerId INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, paid, shipped, completed, cancelled',
  deliveryAddress TEXT,
  deliveryPhone VARCHAR(20),
  deliveryName VARCHAR(50),
  remark TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 通知表
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  author VARCHAR(50) NOT NULL,
  publish_time DATETIME NOT NULL,
  is_important BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 消息表
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  fromUserId INT NOT NULL,
  toUserId INT NOT NULL,
  content TEXT NOT NULL,
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (fromUserId) REFERENCES users(id),
  FOREIGN KEY (toUserId) REFERENCES users(id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 举报表
-- =====================================================
CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reporterId INT NOT NULL,
  targetType VARCHAR(20) NOT NULL COMMENT 'goods, user',
  targetId INT NOT NULL,
  reason VARCHAR(100) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'pending' COMMENT 'pending, processed, rejected',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporterId) REFERENCES users(id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- =====================================================
-- 插入测试数据
-- =====================================================

-- 插入测试用户（密码: 123456 的 MD5 值）
INSERT INTO users (username, password, nickname, phone, is_admin, role) VALUES
('admin', 'e10adc3949ba59abbe56e057f20f883e', '管理员', '13800138000', 1, 1),
('testuser', 'e10adc3949ba59abbe56e057f20f883e', '测试用户', '13800138001', 0, 0),
('zhangsan', 'e10adc3949ba59abbe56e057f20f883e', '张三', '13800138002', 0, 0),
('lisi', 'e10adc3949ba59abbe56e057f20f883e', '李四', '13800138003', 0, 0),
('wangwu', 'e10adc3949ba59abbe56e057f20f883e', '王五', '13800138004', 0, 0);

-- 插入测试商品
INSERT INTO products (product_name, category, price, originalPrice, image_url, description, seller_id, seller_name, create_time, status) VALUES
('iPhone 14 Pro 256G 暗紫色', '数码电子', 5999.00, 8999.00, '/images/default-goods.png', '自用iPhone 14 Pro，电池健康度95%，无磕碰，配件齐全', 2, '测试用户', CURDATE(), 'on_sale'),
('MacBook Pro 2023 M3芯片', '数码电子', 12999.00, 16999.00, '/images/default-goods.png', '公司发的电脑，没怎么用，成色很新', 2, '测试用户', CURDATE(), 'on_sale'),
('高等数学同济第七版', '图书教材', 15.00, 45.00, '/images/default-goods.png', '大一用过，有少量笔记，不影响使用', 3, '张三', CURDATE(), 'on_sale'),
('耐克Air Force 1 白色 42码', '服装鞋帽', 299.00, 799.00, '/images/default-goods.png', '穿了两次，有点小，出给有缘人', 3, '张三', CURDATE(), 'on_sale'),
('小米空气净化器Pro', '生活用品', 399.00, 899.00, '/images/default-goods.png', '毕业了带不走，滤芯刚换的', 4, '李四', CURDATE(), 'on_sale'),
('Switch OLED 塞尔达限定', '数码电子', 1899.00, 2599.00, '/images/default-goods.png', '吃灰很久了，带两个游戏', 4, '李四', CURDATE(), 'on_sale'),
('篮球 斯伯丁标准7号', '运动户外', 45.00, 129.00, '/images/default-goods.png', '打了半年，气很足', 5, '王五', CURDATE(), 'on_sale'),
('台灯 护眼LED灯', '生活用品', 59.00, 159.00, '/images/default-goods.png', '宿舍用的，三档调光', 5, '王五', CURDATE(), 'on_sale');

-- 插入测试通知
INSERT INTO notifications (title, content, author, publish_time, is_important) VALUES
('欢迎使用闲鱼校园', '这是一个校园二手交易平台，可以在这里买卖闲置物品', '系统管理员', NOW(), true),
('交易安全提醒', '请在校园内进行面对面交易，注意人身安全', '系统管理员', NOW(), false),
('平台规则更新', '请遵守平台规则，发布合法合规的商品信息', '系统管理员', NOW(), false);

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 完成 sgtpdi 数据库！
-- =====================================================
SELECT 'sgtpdi 数据库创建完成！' AS message;
SELECT COUNT(*) AS user_count FROM users;
SELECT COUNT(*) AS product_count FROM products;

-- =====================================================
-- =====================================================
-- 数据库: weixin（微信相关数据）
-- =====================================================
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS weixin CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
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
-- 完成 weixin 数据库！
-- =====================================================
SELECT 'weixin 数据库创建完成！' AS message;
SELECT COUNT(*) AS wx_user_count FROM wx_users;
SELECT COUNT(*) AS template_count FROM wx_message_templates;
