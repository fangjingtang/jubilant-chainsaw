CREATE TABLE IF NOT EXISTS official_site_content (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_key VARCHAR(80) NOT NULL,
  content_type ENUM('text', 'richtext', 'url') NOT NULL DEFAULT 'text',
  title VARCHAR(255) NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_official_site_content_key (content_key),
  KEY idx_official_site_content_published (is_published, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO official_site_content (content_key, content_type, title, content, sort_order)
VALUES
  ('hero.eyebrow', 'text', '首屏眉题', '校园二手交易平台', 10),
  ('hero.title', 'text', '首屏标题', '让每一件闲置，在校园重新被需要。', 20),
  ('hero.summary', 'text', '首屏说明', '同校好物、附近见面、轻松成交。闲享校园把买卖这件小事，做得更安心、更有温度。', 30),
  ('campus.cooperation', 'richtext', '校园合作', '面向社团、学生组织与校园服务团队，提供活动物资流转、毕业季闲置回收和校内互助交易入口。', 40),
  ('app.name', 'text', '小程序名称', '闲享校园', 50)
ON DUPLICATE KEY UPDATE
  content_type = VALUES(content_type),
  title = VALUES(title),
  content = VALUES(content),
  sort_order = VALUES(sort_order),
  is_published = 1,
  updated_at = CURRENT_TIMESTAMP;
