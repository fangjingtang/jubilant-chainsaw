// pages/immediateFix/immediateFix.js
const cloudDataImporter = require('../../utils/cloudDataImporter.js');

Page({
  data: {
    status: '准备立即修复',
    progress: 0,
    logs: [],
    isFixed: false
  },

  onLoad() {
    console.log('立即修复页面加载');
    this.addLog('立即修复页面已加载');

    // 自动开始修复
    this.startImmediateFix();
  },

  addLog(message) {
    const logs = this.data.logs;
    logs.push(`${new Date().toLocaleTimeString()}: ${message}`);
    this.setData({
      logs: logs.slice(-10)
    });
  },

  async startImmediateFix() {
    this.setData({
      status: '正在检查云环境...',
      progress: 10
    });
    this.addLog('开始立即修复流程');

    try {
      // 检查云环境
      if (!wx.cloud) {
        throw new Error('微信云开发环境不可用');
      }
      this.addLog('✅ 云环境检查通过');

      this.setData({
        status: '正在导入用户数据...',
        progress: 50
      });
      this.addLog('开始导入用户数据');

      // 直接定义用户数据（避免require JSON文件的问题）
      const usersData = [
        {
          "_id": "users_1",
          "_openid": "system",
          "id": 1,
          "username": "user001",
          "phone": 13800138000,
          "password": 123456,
          "campus": "主校区",
          "avatar": "",
          "created_at": "2026-03-27 08:09:23",
          "createdAt": "2026-04-16T12:38:08.649Z",
          "updatedAt": "2026-04-16T12:38:08.649Z"
        },
        {
          "_id": "users_2",
          "_openid": "system",
          "id": 2,
          "username": "root",
          "phone": 123456789,
          "password": "root",
          "campus": "主校区",
          "avatar": "",
          "created_at": "2026-03-28 08:50:12",
          "createdAt": "2026-04-16T12:38:08.649Z",
          "updatedAt": "2026-04-16T12:38:08.649Z"
        }
      ];
      this.addLog(`找到 ${usersData.length} 个用户数据`);

      const importResult = await cloudDataImporter.importUsers(usersData);

      if (importResult.code === 200) {
        this.setData({
          status: '修复完成！现在可以登录了',
          progress: 100,
          isFixed: true
        });
        this.addLog('✅ 用户数据导入成功');

        // 显示导入的用户信息
        usersData.forEach(user => {
          this.addLog(`用户: ${user.username} (密码: ${user.password})`);
        });

        wx.showModal({
          title: '修复成功',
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
      console.error('立即修复失败:', error);
      this.setData({
        status: `修复失败: ${error.message}`,
        progress: 0
      });
      this.addLog(`❌ 修复失败: ${error.message}`);

      wx.showModal({
        title: '修复失败',
        content: `修复过程中出现错误：${error.message}\n\n请检查网络连接或稍后重试。`,
        showCancel: false
      });
    }
  },

  // 立即测试登录
  async testLoginNow() {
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

  // 重新修复
  retryFix() {
    this.setData({
      status: '准备立即修复',
      progress: 0,
      logs: [],
      isFixed: false
    });
    this.startImmediateFix();
  },

  // 前往登录页面
  gotoLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    });
  }
});