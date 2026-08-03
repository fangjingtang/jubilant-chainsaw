// pages/quickFix/quickFix.js
const quickFix = require('../../utils/quickFix.js');

Page({
  data: {
    status: '准备修复',
    progress: 0,
    logs: []
  },

  onLoad() {
    console.log('快速修复页面加载');
    this.addLog('快速修复页面已加载');
    
    // 自动开始修复
    this.startQuickFix();
  },

  addLog(message) {
    const logs = this.data.logs;
    logs.push(`${new Date().toLocaleTimeString()}: ${message}`);
    this.setData({
      logs: logs.slice(-10)
    });
  },

  async startQuickFix() {
    this.setData({
      status: '正在检查云环境...',
      progress: 20
    });
    this.addLog('开始快速修复流程');

    try {
      // 检查云环境
      if (!wx.cloud) {
        throw new Error('微信云开发环境不可用');
      }
      this.addLog('✅ 云环境检查通过');

      this.setData({
        status: '正在初始化数据库集合...',
        progress: 40
      });
      this.addLog('开始初始化数据库集合');

      // 初始化集合
      const cloudDataImporter = require('../../utils/cloudDataImporter.js');
      const initResult = await cloudDataImporter.initializeCollections();
      
      if (initResult.code !== 200) {
        throw new Error(initResult.message);
      }
      this.addLog('✅ 数据库集合初始化成功');

      this.setData({
        status: '正在导入用户数据...',
        progress: 70
      });
      this.addLog('开始导入用户数据');

      // 导入用户数据
      const usersData = require('../../wechat_cloud_data/users.json');
      const importResult = await cloudDataImporter.importUsers(usersData);
      
      if (importResult.code !== 200) {
        throw new Error(importResult.message);
      }
      this.addLog('✅ 用户数据导入成功');

      this.setData({
        status: '修复完成！',
        progress: 100
      });
      this.addLog('快速修复完成，现在可以正常登录了');

      wx.showModal({
        title: '修复成功',
        content: '数据库集合已成功创建，现在可以使用用户名: root, 密码: root 进行登录。',
        showCancel: false,
        success: (res) => {
          if (res.confirm) {
            // 返回登录页面
            wx.navigateTo({
              url: '/pages/login/login'
            });
          }
        }
      });

    } catch (error) {
      console.error('快速修复失败:', error);
      this.setData({
        status: `修复失败: ${error.message}`,
        progress: 0
      });
      this.addLog(`❌ 修复失败: ${error.message}`);

      wx.showModal({
        title: '修复失败',
        content: `修复过程中出现错误：${error.message}\n\n请尝试使用数据导入页面进行完整的数据导入。`,
        showCancel: false
      });
    }
  },

  // 手动重试
  retryFix() {
    this.setData({
      status: '准备修复',
      progress: 0,
      logs: []
    });
    this.startQuickFix();
  },

  // 跳转到完整导入页面
  gotoFullImport() {
    wx.navigateTo({
      url: '/pages/importData/importData'
    });
  },

  // 返回登录页面
  gotoLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    });
  }
});