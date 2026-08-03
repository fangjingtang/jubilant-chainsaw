// 快速修复脚本 - 立即初始化数据库集合
const cloudDataImporter = require('./cloudDataImporter.js');

async function quickFix() {
    console.log('🚀 开始快速修复数据库集合问题...');
    
    try {
        // 1. 检查云环境
        if (!wx.cloud) {
            console.error('❌ 微信云开发环境不可用');
            return;
        }
        
        console.log('✅ 云环境检查通过');
        
        // 2. 初始化数据库集合
        console.log('📦 开始初始化数据库集合...');
        const initResult = await cloudDataImporter.initializeCollections();
        
        if (initResult.code === 200) {
            console.log('✅ 数据库集合初始化成功');
            
            // 3. 导入用户数据
            console.log('👥 开始导入用户数据...');
            const usersData = require('../wechat_cloud_data/users.json');
            const importResult = await cloudDataImporter.importUsers(usersData);
            
            if (importResult.code === 200) {
                console.log('✅ 用户数据导入成功');
                
                wx.showModal({
                    title: '修复完成',
                    content: '数据库集合已成功创建，现在可以正常登录了！',
                    showCancel: false,
                    success: function(res) {
                        if (res.confirm) {
                            // 返回登录页面
                            wx.navigateTo({
                                url: '/pages/login/login'
                            });
                        }
                    }
                });
                
            } else {
                throw new Error(importResult.message);
            }
            
        } else {
            throw new Error(initResult.message);
        }
        
    } catch (error) {
        console.error('❌ 快速修复失败:', error);
        
        wx.showModal({
            title: '修复失败',
            content: `修复过程中出现错误：${error.message}\n\n请尝试使用数据导入页面进行完整的数据导入。`,
            showCancel: false
        });
    }
}

// 导出修复函数
module.exports = {
    quickFix
};