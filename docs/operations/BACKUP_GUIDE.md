# 数据库备份与恢复指南

本指南介绍了如何对商品发布系统的 MySQL 数据库进行备份和恢复。

## 1. 环境准备
确保系统中已安装 `mysqldump` 工具（通常随 MySQL Server 或 Client 一起安装）。

## 2. 数据库备份

### 使用命令行备份
运行以下命令将数据库导出为 `.sql` 文件：

```bash
mysqldump -u [用户名] -p [数据库名] > backup_$(date +%Y%m%d).sql
```

### 示例 (Windows)
```powershell
mysqldump -u root -p xiaochengxu > backup_20240326.sql
```

## 3. 数据库恢复

### 使用命令行恢复
在恢复之前，请确保已创建目标数据库。

```bash
mysql -u [用户名] -p [数据库名] < backup_file.sql
```

### 示例
```powershell
mysql -u root -p xiaochengxu < backup_20240326.sql
```

## 4. 自动备份脚本 (backup.bat - Windows)
您可以创建一个定时任务来运行此脚本。

```batch
@echo off
set "YMD=%date:~0,4%%date:~5,2%%date:~8,2%"
set "BACKUP_FILE=d:\HotelManger\backups\db_backup_%YMD%.sql"
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe" -u root -p123456 xiaochengxu > %BACKUP_FILE%
echo Backup completed: %BACKUP_FILE%
```

## 5. 安全性建议
1. **权限控制**：备份文件应存储在只有管理员可访问的目录中。
2. **异地备份**：建议定期将备份文件同步到云端或其他物理驱动器。
3. **敏感信息**：不要在脚本中明文存储数据库密码，建议使用 `.my.cnf` 文件或环境变量。
