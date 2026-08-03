// pages/importUsers/importUsers.js
const cloudDataImporter = require('../../utils/cloudDataImporter.js');

Page({
  data: {
    status: '准备导入用户数据',
    progress: 0,
    logs: [],
    importedUsers: []
  },

  onLoad() {
    console.log('用户数据导入页面加载');
    this.addLog('用户数据导入页面已加载');
  },

  addLog(message) {
    const logs = this.data.logs;
    logs.push(`${new Date().toLocaleTimeString()}: ${message}`);
    this.setData({
      logs: logs.slice(-10)
    });
  },

  // 立即导入用户数据
  async importUsersNow() {
    this.setData({
      status: '正在导入用户数据...',
      progress: 30
    });
    this.addLog('开始导入用户数据');

    try {
      // 导入用户数据
      const usersData = require('../../wechat_cloud_data/users.json');
      this.addLog(`找到 ${usersData.length} 个用户数据`);
      
      const importResult = await cloudDataImporter.importUsers(usersData);
      
      if (importResult.code === 200) {
        this.setData({
          status: '用户数据导入成功！',
          progress: 100,
          importedUsers: usersData
        });
        this.addLog('✅ 用户数据导入成功');
        
        // 显示导入的用户信息
        usersData.forEach(user => {
          this.addLog(`用户: ${user.username} (${user.phone})`);
        });

        wx.showModal({
          title: '导入成功',
          content: `成功导入 ${usersData.length} 个用户数据。\n\n现在可以使用以下账号登录：\n• 用户名: root, 密码: root\n• 用户名: user001, 密码: 123456`,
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

      } else {
        throw new Error(importResult.message);
      }

    } catch (error) {
      console.error('用户数据导入失败:', error);
      this.setData({
        status: `导入失败: ${error.message}`,
        progress: 0
      });
      this.addLog(`❌ 导入失败: ${error.message}`);

      wx.showModal({
        title: '导入失败',
        content: `用户数据导入失败：${error.message}`,
        showCancel: false
      });
    }
  },

  // 测试登录
  async testLogin() {
    this.addLog('开始测试登录功能');
    
    try {
      const api = require('../../utils/api.js');

      // 测试 root 用户登录
      const result = await api.login('root', 'root');
      
      if (result.code === 200) {
        this.addLog('✅ root 用户登录测试成功');
        wx.showToast({
          title: '登录测试成功',
          icon: 'success'
        });
      } else {
        this.addLog(`❌ 登录测试失败: ${result.message}`);
        wx.showToast({
          title: '登录测试失败',
          icon: 'error'
        });
      }
      
    } catch (error) {
      this.addLog(`❌ 登录测试异常: ${error.message}`);
      wx.showToast({
        title: '测试异常',
        icon: 'error'
      });
    }
  },

  // 返回登录页面
  gotoLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    });
  }
});