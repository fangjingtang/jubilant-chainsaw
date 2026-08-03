const api = require('../../utils/api.js');

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

Page({
  data: { loading: true, messages: [], subscribed: false },

  onShow() { this.loadMessages(); },

  async loadMessages() {
    this.setData({ loading: true });
    try {
      const res = await api.getOfficialMessages();
      const data = res.data || {};
      this.setData({
        messages: (data.list || []).map(item => ({ ...item, timeText: formatTime(item.time) })),
        subscribed: Boolean(data.subscribed)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
      wx.stopPullDownRefresh();
    }
  },

  onPullDownRefresh() { this.loadMessages(); },

  openMessage(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/officialMessageDetail/officialMessageDetail?id=${id}` });
  },

  goToSubscription() { wx.navigateTo({ url: '/pages/subscription/subscription' }); }
});
