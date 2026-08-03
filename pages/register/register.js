const api = require('../../utils/api.js');

Page({
  data: {
    username: '',
    phone: '',
    password: '',
    confirmPassword: '',
    securityQuestion: '',
    securityAnswer: '',
    securityQuestions: [
      '你的第一所学校名称是什么？',
      '你最喜欢的校园地点是什么？',
      '你最喜欢的课程是什么？',
      '你的家乡城市是什么？'
    ],
    agreed: false,
    loading: false
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value });
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  onSecurityQuestionChange(e) {
    this.setData({ securityQuestion: this.data.securityQuestions[e.detail.value] });
  },

  onSecurityAnswerInput(e) {
    this.setData({ securityAnswer: e.detail.value });
  },

  toggleAgreement() {
    this.setData({ agreed: !this.data.agreed });
  },

  async onRegister() {
    const { username, phone, password, confirmPassword, securityQuestion, securityAnswer, agreed } = this.data;
    
    // 表单验证
    if (!username || !phone || !password || !confirmPassword) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    
    if (password.length < 8) {
      wx.showToast({ title: '密码至少8位', icon: 'none' });
      return;
    }
    
    if (password !== confirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }

    if (!securityQuestion || !securityAnswer.trim()) {
      wx.showToast({ title: '请设置安全问题和答案', icon: 'none' });
      return;
    }
    
    if (!agreed) {
      wx.showToast({ title: '请同意用户协议', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const res = await api.register({ username, phone, password, securityQuestion, securityAnswer });

      if (res.code === 200) {
        wx.showToast({ title: '注册成功', icon: 'success' });

        const token = res.data.token;
        const apiUser = res.data.userInfo || res.data;
        const userInfo = {
          id: apiUser.id,
          username: apiUser.username || username,
          nickname: apiUser.username || username,
          account: apiUser.username || username,
          avatar: apiUser.avatar || '',
          isAdmin: Boolean(apiUser.isAdmin)
        };

        wx.setStorageSync('token', token);
        wx.setStorageSync('userInfo', userInfo);

        const app = getApp();
        app.globalData.token = token;
        app.globalData.userInfo = userInfo;
        
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' });
        }, 1500);
      } else {
        wx.showToast({ title: res.message || '注册失败', icon: 'none' });
      }
    } catch (error) {
      console.error('注册错误:', error);
      wx.showToast({ title: '网络错误，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  goToLogin() {
    wx.navigateBack();
  },

  showAgreement() {
    wx.navigateTo({ url: '/pages/legal/legal?type=agreement' });
  },

  showPrivacy() {
    wx.navigateTo({ url: '/pages/legal/legal?type=privacy' });
  }
});
