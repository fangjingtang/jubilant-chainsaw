INSERT INTO categories (code, name, icon, sort)
VALUES
  ('electronics', '数码电子', '电子', 1),
  ('books', '图书教材', '图书', 2),
  ('clothes', '服装鞋帽', '服装', 3),
  ('sports', '运动户外', '运动', 4),
  ('daily', '生活用品', '生活', 5),
  ('others', '其他', '其他', 6)
ON DUPLICATE KEY UPDATE
  name = VALUES(name), icon = VALUES(icon), sort = VALUES(sort);
