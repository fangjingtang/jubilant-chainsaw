const api = require('../../utils/api.js');

Page({
  data: {
    loading: true,
    saving: false,
    subscribed: false
  },

  onShow() {
    this.loadSubscription();
  },

  async loadSubscription() {
    this.setData({ loading: true });
    try {
      const res = await api.getNotificationSubscription();
      this.setData({ subscribed: Boolean(res.data?.enabled) });
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async changeSubscription(e) {
    if (this.data.saving) return;
    const subscribed = Boolean(e.detail.value);
    this.setData({ saving: true, subscribed });
    try {
      await api.updateNotificationSubscription(subscribed);
      wx.showToast({ title: subscribed ? '已订阅官方消息' : '已取消订阅', icon: 'success' });
    } catch (error) {
      this.setData({ subscribed: !subscribed });
      wx.showToast({ title: error.message || '操作失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  goToOfficialMessages() {
    wx.navigateTo({ url: '/pages/officialMessages/officialMessages' });
  }
});
