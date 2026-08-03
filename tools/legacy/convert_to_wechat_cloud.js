const fs = require('fs');
const path = require('path');

// 读取SQL文件
const sqlFilePath = path.join(__dirname, 'xiaochengxu.sql');
const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

// 解析SQL文件，提取表结构和数据
function parseSQL(sql) {
  const tables = {};
  const lines = sql.split('\n');
  let currentTable = null;
  let inCreateTable = false;
  let inInsertData = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // 检测表创建语句
    if (line.startsWith('CREATE TABLE')) {
      const tableNameMatch = line.match(/CREATE TABLE `?(\w+)`?/);
      if (tableNameMatch) {
        currentTable = tableNameMatch[1];
        tables[currentTable] = {
          fields: [],
          data: []
        };
        inCreateTable = true;
      }
    }
    
    // 检测字段定义
    if (inCreateTable && line.includes('`')) {
      const fieldMatch = line.match(/`(\w+)`\s+(\w+)/);
      if (fieldMatch && !line.includes('PRIMARY KEY') && !line.includes('KEY')) {
        tables[currentTable].fields.push({
          name: fieldMatch[1],
          type: fieldMatch[2]
        });
      }
    }
    
    // 检测INSERT语句
    if (line.startsWith('INSERT INTO')) {
      const tableNameMatch = line.match(/INSERT INTO `?(\w+)`?/);
      if (tableNameMatch) {
        currentTable = tableNameMatch[1];
        inInsertData = true;
        
        // 提取数据
        const valuesMatch = line.match(/\(([^)]+)\)/g);
        if (valuesMatch) {
          valuesMatch.forEach(values => {
            const data = values.replace(/[\(\)]/g, '').split(',').map(v => {
              v = v.trim().replace(/^'|'$/g, '');
              // 尝试转换为数字
              if (!isNaN(v) && v !== '') {
                return Number(v);
              }
              return v;
            });
            
            if (tables[currentTable]) {
              tables[currentTable].data.push(data);
            }
          });
        }
      }
    }
    
    // 结束表创建
    if (line.startsWith(')') && inCreateTable) {
      inCreateTable = false;
    }
  }
  
  return tables;
}

// 转换为微信云数据库格式
function convertToWechatCloud(tables) {
  const collections = {};
  
  Object.keys(tables).forEach(tableName => {
    const table = tables[tableName];
    collections[tableName] = [];
    
    table.data.forEach((rowData, index) => {
      const doc = {
        _id: `${tableName}_${index + 1}`,
        _openid: 'system' // 系统导入的数据
      };
      
      // 将字段名和值对应起来
      table.fields.forEach((field, fieldIndex) => {
        if (rowData[fieldIndex] !== undefined) {
          doc[field.name] = rowData[fieldIndex];
        }
      });
      
      // 添加时间戳
      doc.createdAt = new Date();
      doc.updatedAt = new Date();
      
      collections[tableName].push(doc);
    });
  });
  
  return collections;
}

// 主函数
function main() {
  try {
    console.log('开始解析SQL文件...');
    const tables = parseSQL(sqlContent);
    
    console.log('转换为微信云数据库格式...');
    const wechatCollections = convertToWechatCloud(tables);
    
    // 生成导入文件
    const outputDir = path.join(__dirname, 'wechat_cloud_data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir);
    }
    
    Object.keys(wechatCollections).forEach(collectionName => {
      const fileName = path.join(outputDir, `${collectionName}.json`);
      fs.writeFileSync(fileName, JSON.stringify(wechatCollections[collectionName], null, 2));
      console.log(`生成文件: ${fileName}`);
    });
    
    // 生成导入指南
    const guide = generateImportGuide(wechatCollections);
    fs.writeFileSync(path.join(outputDir, 'IMPORT_GUIDE.md'), guide);
    
    console.log('✅ 数据转换完成！');
    console.log('📁 生成的文件位于: wechat_cloud_data/ 目录');
    
  } catch (error) {
    console.error('❌ 转换失败:', error);
  }
}

// 生成导入指南
function generateImportGuide(collections) {
  let guide = '# 微信云数据库导入指南\n\n';
  guide += '## 环境信息\n';
  guide += '- 云环境ID: cloud1-d8gm9vw5dff9e9082\n';
  guide += '- 数据库类型: 微信云开发数据库\n\n';
  
  guide += '## 集合列表\n';
  Object.keys(collections).forEach(collectionName => {
    guide += `- ${collectionName}: ${collections[collectionName].length} 条记录\n`;
  });
  
  guide += '\n## 导入步骤\n';
  guide += '1. 登录微信开发者工具\n';
  guide += '2. 打开云开发控制台\n';
  guide += '3. 选择数据库标签页\n';
  guide += '4. 创建对应的集合（如果不存在）\n';
  guide += '5. 点击"导入"按钮\n';
  guide += '6. 选择对应的JSON文件\n';
  guide += '7. 确认导入\n\n';
  
  guide += '## 注意事项\n';
  guide += '- 导入前请备份现有数据\n';
  guide += '- 确保集合名称与文件名一致\n';
  guide += '- 导入后检查数据完整性\n';
  
  return guide;
}

// 执行转换
main();