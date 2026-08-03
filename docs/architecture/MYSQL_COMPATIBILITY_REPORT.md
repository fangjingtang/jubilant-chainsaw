# MySQL 版本兼容性修复报告

## 1. 诊断综述
通过对 `app.js`、`enhanced_schema.sql` 及 `create_user.sql` 的静态扫描，结合运行时诊断脚本 [diagnose_mysql.js](file:///d:/HotelManger/xiaochengxu/server/scripts/diagnose_mysql.js)，确认当前环境为 **MySQL 5.6.44**。原代码中使用了多项 MySQL 5.7+ 或 8.0+ 的特性，导致数据库初始化失败及后端服务崩溃。

## 2. 修复明细

### 2.1 数据类型不兼容 (JSON)
- **冲突项**: `product_history` 表的 `change_log` 字段使用了 `JSON` 类型。
- **解决方案**: 将所有 `JSON` 类型变更为 `TEXT` 类型。
- **关联文件**:
    - [app.js](file:///d:/HotelManger/xiaochengxu/server/app.js) (Line 289)
    - [enhanced_schema.sql](file:///d:/HotelManger/xiaochengxu/server/database/enhanced_schema.sql) (Line 53)

### 2.2 系统表字段不兼容 (authentication_string)
- **冲突项**: `create_user.sql` 在验证用户时使用了 `authentication_string` 字段（MySQL 5.7+）。
- **解决方案**: 移除了对密码列的显式查询，仅验证 `user` 和 `host` 的存在。
- **关联文件**: [create_user.sql](file:///d:/HotelManger/xiaochengxu/server/database/create_user.sql) (Line 16)

### 2.3 业务逻辑兼容层
- **改动点**: 由于数据库不再自动解析 JSON，后端在读取历史记录时新增了手动解析逻辑。
- **代码实现**:
  ```javascript
  const formattedHistory = history.map(item => {
    if (item.change_log) {
      try { item.change_log = JSON.parse(item.change_log); } 
      catch (e) { console.error(e); }
    }
    return item;
  });
  ```

## 3. 回滚方案
如需迁移到 MySQL 8.0+ 并利用原生性能，请执行以下操作：
1. 修改 `app.js` 中的 `TEXT` 字段回 `JSON`。
2. 移除后端代码中的手动 `JSON.parse` 逻辑。
3. 更新数据库连接配置中的 `charset` 为 `utf8mb4_0900_ai_ci`。

## 4. 自动化验证
项目已集成 [diagnose_mysql.js](file:///d:/HotelManger/xiaochengxu/server/scripts/diagnose_mysql.js)。在 CI/CD 流水线或环境部署前，建议运行：
```bash
cd server && node scripts/diagnose_mysql.js
```
确保 `[2]`, `[3]`, `[4]` 项均为“是”或预期的兼容状态。
