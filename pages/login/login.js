const api = require('../../utils/api.js');

Page({
  data: {
    username: '',
    password: '',
    loading: false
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
      wx.showToast({
        title: '请输入账号和密码',
        icon: 'none'
      });
      return;
    }

    this.setData({ loading: true });

    try {
      const res = await api.login(username, password);

      if (res.code === 200) {
        const token = res.data.token;
        const apiUser = res.data.userInfo || {};
        const userInfo = {
          id: apiUser.id,
          account: apiUser.username || username,
          nickname: apiUser.username || username,
          avatar: apiUser.avatar || '',
          isAdmin: !!apiUser.isAdmin,
          balance: 0
        };

        wx.setStorageSync('token', token);
        wx.setStorageSync('userInfo', userInfo);
        wx.showToast({ title: apiUser.isAdmin ? '管理员登录成功' : '登录成功', icon: 'success' });

        setTimeout(() => {
          if (apiUser.isAdmin) {
            wx.reLaunch({ url: '/pages/admin/admin' });
          } else {
            wx.switchTab({ url: '/pages/index/index' });
          }
        }, 800);
      } else {
        wx.showToast({ title: res.message || '登录失败', icon: 'none' });
      }
    } catch (error) {
      console.error('登录错误:', error);
      wx.showToast({ title: '网络错误，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onForgetPassword() {
    wx.navigateTo({ url: '/pages/forgotPassword/forgotPassword' });
  },

  onRegister() {
    wx.navigateTo({ url: '/pages/register/register' });
  },

});
