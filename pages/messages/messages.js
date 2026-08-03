// 消息页面
const api = require('../../utils/api.js');

Page({
  data: {
    conversations: [],
    loading: false,
    userId: null
  },

  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.id) {
      this.setData({ userId: userInfo.id });
    }
  },

  onShow() {
    this.loadConversations();
  },

  async loadConversations() {
    const mockData = [
      { id: 2, avatarText: '商', name: '商品咨询', lastMsg: '你好，这个商品还在吗？', time: '10:30', unread: 0, type: 'normal' },
      { id: 3, avatarText: '交', name: '交易提醒', lastMsg: '您的订单已确认收货', time: '昨天', unread: 0, type: 'order' },
      { id: 4, avatarText: '收', name: '收藏通知', lastMsg: '有用户收藏了您的商品', time: '昨天', unread: 0, type: 'normal' }
    ];
    const userInfo = wx.getStorageSync('userInfo') || {};
    if (!userInfo.id) {
      this.setData({ conversations: mockData });
      return;
    }
    this.setData({ loading: true });
    try {
      const res = await api.getOfficialMessages({ page: 1, pageSize: 1 });
      const data = res.data || {};
      if (data.subscribed) {
        const item = (data.list || [])[0];
        const unreadRes = await api.getOfficialMessageUnreadCount();
        mockData.unshift({
          id: 'official', avatarText: '官', name: '官方消息',
          lastMsg: item ? item.summary : '暂无新的官方消息',
          time: item?.time ? `${new Date(item.time).getMonth() + 1}/${new Date(item.time).getDate()}` : '',
          unread: Number(unreadRes.data?.count || 0), type: 'system'
        });
      }
    } catch (error) {
      console.error('加载官方消息预览失败:', error);
    } finally {
      this.setData({ conversations: mockData, loading: false });
    }
  },

  goToChat(e) {
    const { id } = e.currentTarget.dataset;
    if (id === 'official') {
      wx.navigateTo({ url: '/pages/officialMessages/officialMessages' });
      return;
    }
    wx.showToast({ title: '聊天功能开发中', icon: 'none' });
  }
});
