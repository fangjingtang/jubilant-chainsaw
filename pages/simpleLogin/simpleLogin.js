// pages/simpleLogin/simpleLogin.js
const api = require('../../utils/api.js');

Page({
  data: {
    username: '',
    password: '',
    loading: false,
    message: ''
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  async onLogin() {
    const { username, password } = this.data;

    if (!username || !password) {
      this.setData({ message: '请输入账号和密码' });
      return;
    }

    this.setData({ loading: true, message: '登录中...' });

    try {
      console.log('开始登录:', username, password);
      
      const res = await api.login(username, password);

      if (res.code === 200) {
        this.setData({ message: '登录成功！' });
        
        // 保存登录信息
        wx.setStorageSync('token', res.data._id);
        wx.setStorageSync('userInfo', res.data);

        // 更新全局数据
        const app = getApp();
        app.globalData.token = res.data._id;
        app.globalData.userInfo = res.data;

        // 跳转到首页
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' });
        }, 1500);
      } else {
        this.setData({ message: res.message || '登录失败' });
      }
    } catch (error) {
      console.error('登录错误:', error);
      this.setData({ message: '网络错误，请重试' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 测试用户数据
  async testUserData() {
    this.setData({ loading: true, message: '测试用户数据...' });
    
    try {
      const db = wx.cloud.database({ env: 'cloud1-d8gm9vw5dff9e9082' });
      const usersRes = await db.collection('users').get();
      
      this.setData({ 
        message: `找到 ${usersRes.data.length} 个用户: ${usersRes.data.map(u => u.username).join(', ')}` 
      });
      
      console.log('用户数据:', usersRes.data);
    } catch (error) {
      console.error('测试用户数据失败:', error);
      this.setData({ message: '测试用户数据失败' });
    } finally {
      this.setData({ loading: false });
    }
  }
});
