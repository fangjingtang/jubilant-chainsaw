-- 创建数据库
CREATE DATABASE IF NOT EXISTS biao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE biao;

-- 创建学生表
CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id VARCHAR(20) NOT NULL UNIQUE COMMENT '学号',
    password VARCHAR(255) NOT NULL COMMENT '密码（加密存储）',
    name VARCHAR(50) NOT NULL COMMENT '姓名',
    major VARCHAR(100) COMMENT '专业',
    grade VARCHAR(20) COMMENT '年级',
    class_name VARCHAR(50) COMMENT '班级',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学生信息表';

-- 插入测试数据
-- 密码: 123456 (使用bcrypt加密后的值)
INSERT INTO students (student_id, password, name, major, grade, class_name) VALUES
('2022001001', '$2a$10$YourHashedPasswordHere', '张三', '计算机科学与技术', '2022级', '计算机1班'),
('2022001002', '$2a$10$YourHashedPasswordHere', '李四', '软件工程', '2022级', '软件1班'),
('2022001003', '$2a$10$YourHashedPasswordHere', '王五', '网络工程', '2022级', '网络1班');

-- 创建通知表
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL COMMENT '通知标题',
    content TEXT COMMENT '通知内容',
    author VARCHAR(100) COMMENT '发布部门',
    publish_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
    is_important BOOLEAN DEFAULT FALSE COMMENT '是否重要',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='通知公告表';

-- 插入测试通知数据
INSERT INTO notifications (title, content, author, publish_time) VALUES
('关于期末考试安排的通知', '本次期末考试将于2024年1月15日开始，请各位同学做好准备...', '教务处', '2024-01-01 10:00:00'),
('图书馆开放时间调整通知', '寒假期间图书馆开放时间调整为每天9:00-17:00...', '图书馆', '2024-01-02 14:30:00'),
('校园网络维护公告', '本周六凌晨0:00-6:00进行网络维护，期间网络可能不稳定...', '信息中心', '2024-01-03 09:00:00');