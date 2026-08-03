const api = require('../../utils/api.js');

Page({
  data: {
    account: '',
    phone: '',
    question: '',
    securityAnswer: '',
    newPassword: '',
    confirmPassword: '',
    loadingQuestion: false,
    resetting: false
  },

  onAccountInput(e) { this.setData({ account: e.detail.value, question: '' }); },
  onPhoneInput(e) { this.setData({ phone: e.detail.value }); },
  onAnswerInput(e) { this.setData({ securityAnswer: e.detail.value }); },
  onNewPasswordInput(e) { this.setData({ newPassword: e.detail.value }); },
  onConfirmPasswordInput(e) { this.setData({ confirmPassword: e.detail.value }); },

  async loadQuestion() {
    const account = this.data.account.trim();
    if (!account) {
      wx.showToast({ title: '请输入用户名或手机号', icon: 'none' });
      return;
    }
    this.setData({ loadingQuestion: true });
    try {
      const res = await api.getPasswordRecoveryQuestion(account);
      const question = res.data?.question || '';
      this.setData({ question });
      if (!question) wx.showToast({ title: '该账号尚未设置找回问题，请联系管理员', icon: 'none' });
    } catch (error) {
      wx.showToast({ title: error.message || '查询失败，请稍后重试', icon: 'none' });
    } finally {
      this.setData({ loadingQuestion: false });
    }
  },

  async resetPassword() {
    const { account, phone, question, securityAnswer, newPassword, confirmPassword } = this.data;
    if (!question) {
      wx.showToast({ title: '请先获取安全问题', icon: 'none' });
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({ title: '请输入注册时绑定的手机号', icon: 'none' });
      return;
    }
    if (!securityAnswer.trim()) {
      wx.showToast({ title: '请输入安全答案', icon: 'none' });
      return;
    }
    if (newPassword.length < 8) {
      wx.showToast({ title: '新密码至少8位', icon: 'none' });
      return;
    }
    if (newPassword !== confirmPassword) {
      wx.showToast({ title: '两次输入的新密码不一致', icon: 'none' });
      return;
    }
    this.setData({ resetting: true });
    try {
      await api.resetPassword({ account, phone, securityAnswer, newPassword });
      wx.showToast({ title: '密码重置成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (error) {
      wx.showToast({ title: error.message || '重置失败，请检查信息', icon: 'none' });
    } finally {
      this.setData({ resetting: false });
    }
  }
});
