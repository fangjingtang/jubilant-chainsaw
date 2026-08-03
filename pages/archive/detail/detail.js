const api = require('../../utils/api.js');

Page({
  data: {
    news: {},
    loading: false
  },

  onLoad(options) {
    const id = parseInt(options.id);
    this.loadDetail(id);
    this.markAsRead(id);
  },

  async loadDetail(id) {
    this.setData({ loading: true });

    try {
      const res = await api.getNotificationDetail(id);

      if (res.code === 200) {
        this.setData({
          news: res.data
        });
      } else {
        wx.showToast({
          title: res.message || '获取详情失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('获取通知详情错误:', error);
      wx.showToast({
        title: '网络错误，请稍后重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  markAsRead(id) {
    let readIds = wx.getStorageSync('readIds') || [];
    if (!readIds.includes(id)) {
      readIds.push(id);
      wx.setStorageSync('readIds', readIds);
    }
  }
});