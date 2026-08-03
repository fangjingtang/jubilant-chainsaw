# goods 表迁移到 products 表执行说明

## 文件说明

1. **migrate-to-products-complete.sql** - 完整的 SQL 迁移脚本
2. **migrate-to-products.sql** - 简化的 SQL 迁移脚本

## 执行步骤

### 步骤 1: 执行迁移脚本

#### 方法 A: 使用 MySQL 命令行
```bash
mysql -h 101.201.117.194 -u sgtpdi -p sgtpdi < migrate-to-products-complete.sql
```

#### 方法 B: 使用 MySQL 客户端工具
1. 打开 MySQL 客户端（如 MySQL Workbench, Navicat, phpMyAdmin）
2. 连接到服务器：101.201.117.194，数据库：sgtpdi
3. 打开 `migrate-to-products-complete.sql` 文件
4. 执行 SQL 脚本

### 步骤 2: 验证迁移结果

执行以下 SQL 查询验证：
```sql
-- 查看迁移后的数据数量
SELECT COUNT(*) as total_products FROM products;

-- 查看迁移后的数据示例
SELECT * FROM products LIMIT 10;
```

## 小程序代码修改说明

由于您要求不修改 products 表结构，小程序代码需要进行以下修改：

### 主要字段映射：

| goods 表字段 | products 表字段 | 说明 |
|-------------|----------------|------|
| product_name | product_name | ✓ 相同 |
| category | category | ✓ 相同 |
| price | price | ✓ 相同 |
| image_url | image_url | ✓ 相同 |
| description | description | ✓ 相同 |
| address | address | ✓ 相同 |
| seller_name | seller_name | ✓ 相同 |
| create_time | create_time | ✓ 相同 |
| status | is_active | 需要转换：on_sale → 1 |
| sellerId | seller_id | 需要转换为字符串 |

## 测试小程序

### 测试步骤：

1. **执行迁移脚本**
   ```bash
   mysql -h 101.201.117.194 -u sgtpdi -p sgtpdi < migrate-to-products-complete.sql
   ```

2. **重启服务器**
   ```bash
   cd D:\HotelManger\xiaochengxu\server
   node app.js
   ```

3. **测试 API 接口**
   - 商品列表：`GET /api/goods/list`
   - 商品详情：`GET /api/goods/detail/:id`

4. **测试小程序功能**
   - 打开微信小程序
   - 浏览商品列表
   - 查看商品详情

## 注意事项

1. **数据一致性**：迁移前确保 goods 表数据完整
2. **字段差异**：products 表缺少部分字段，需要调整小程序显示
3. **状态转换**：goods.status → products.is_active 需要转换
4. **ID 类型**：goods.sellerId (int) → products.seller_id (varchar) 需要转换
