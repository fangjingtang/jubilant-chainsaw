const api = require('../../utils/api.js');

Page({
  data: {
    loading: true,
    activeTab: 'users',
    users: [],
    goods: [],
    notifications: [],
    userStats: { total: 0, today: 0, thisWeek: 0 },
    goodsStats: { total: 0, onSale: 0, sold: 0 }
  },

  onLoad() {
    this.initPage();
  },

  onShow() {
    this.initPage();
  },

  async initPage() {
    const userInfo = wx.getStorageSync('userInfo') || {};
    if (!userInfo.isAdmin) {
      wx.showToast({ title: '无管理员权限', icon: 'none' });
      setTimeout(() => wx.reLaunch({ url: '/pages/index/index' }), 500);
      return;
    }

    this.setData({ loading: true });
    try {
      await Promise.all([this.loadUsers(), this.loadGoods(), this.loadNotifications(), this.loadStats()]);
    } catch (error) {
      console.error('管理员页面初始化失败:', error);
      wx.showToast({ title: error.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadUsers() {
    const res = await api.getAdminUsers({ page: 1, limit: 50 });
    const list = res.data?.list || [];
    const users = list.map(user => ({
      ...user,
      id: user.id,
      username: user.username || '未知用户',
      avatarText: (user.username || '用').slice(0, 1),
      isAdmin: Boolean(user.isAdmin ?? user.is_admin),
      createdAt: user.createdAt || user.created_at || ''
    }));
    this.setData({ users });
  },

  async loadGoods() {
    const res = await api.getAdminGoods({ page: 1, limit: 50 });
    const list = res.data?.list || [];
    const goods = list.map(item => {
      const active = Number(item.is_active) === 1 || item.status === 'on_sale';
      return {
        ...item,
        id: item.id,
        title: item.title || item.product_name || '未知商品',
        createdAt: item.createdAt || item.created_at || item.create_time || '',
        statusText: active ? '在售' : '已下架/已售',
        isActive: active
      };
    });
    this.setData({ goods });
  },

  async loadStats() {
    const res = await api.getAdminStats();
    if (res.code === 200) {
      this.setData({
        userStats: res.data?.userStats || { total: 0, today: 0, thisWeek: 0 },
        goodsStats: res.data?.goodsStats || { total: 0, onSale: 0, sold: 0 }
      });
    }
  },

  async loadNotifications() {
    const res = await api.getAdminNotifications({ page: 1, limit: 50 });
    const list = res.data?.list || [];
    this.setData({
      notifications: list.map(item => ({
        ...item,
        statusText: item.status === 'withdrawn' ? '已撤回' : '已发布',
        timeText: item.time ? String(item.time).replace('T', ' ').slice(0, 16) : ''
      }))
    });
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.tab });
  },

  viewUserDetail(e) {
    const user = this.data.users.find(item => String(item.id) === String(e.currentTarget.dataset.id));
    if (!user) return;
    wx.showModal({
      title: '用户详情',
      content: `用户名：${user.username}\n手机号：${user.phone || '未填写'}\n校区：${user.campus || '未填写'}\n角色：${user.isAdmin ? '管理员' : '普通用户'}\n注册时间：${user.createdAt || '未知'}`,
      showCancel: false
    });
  },

  viewGoodsDetail(e) {
    const goods = this.data.goods.find(item => String(item.id) === String(e.currentTarget.dataset.id));
    if (!goods) return;
    wx.navigateTo({ url: `/pages/adminGoodsDetail/adminGoodsDetail?id=${goods.id}` });
  },

  deleteUser(e) {
    const user = this.data.users.find(item => String(item.id) === String(e.currentTarget.dataset.id));
    if (!user || user.isAdmin) return;
    wx.showModal({
      title: '确认删除用户',
      content: `确定删除普通用户“${user.username}”吗？此操作不可恢复。`,
      confirmColor: '#e95d43',
      success: async ({ confirm }) => {
        if (!confirm) return;
        try {
          wx.showLoading({ title: '删除中...' });
          await api.deleteAdminUser(user.id);
          await Promise.all([this.loadUsers(), this.loadStats()]);
          wx.showToast({ title: '删除成功', icon: 'success' });
        } catch (error) {
          wx.showToast({ title: error.message || '删除失败', icon: 'none' });
        } finally {
          wx.hideLoading();
        }
      }
    });
  },

  deleteGoods(e) {
    const goods = this.data.goods.find(item => String(item.id) === String(e.currentTarget.dataset.id));
    if (!goods) return;
    wx.showModal({
      title: '确认删除商品',
      content: `确定删除商品“${goods.title}”吗？此操作不可恢复。`,
      confirmColor: '#e95d43',
      success: async ({ confirm }) => {
        if (!confirm) return;
        try {
          wx.showLoading({ title: '删除中...' });
          await api.deleteAdminGoods(goods.id);
          await Promise.all([this.loadGoods(), this.loadStats()]);
          wx.showToast({ title: '删除成功', icon: 'success' });
        } catch (error) {
          wx.showToast({ title: error.message || '删除失败', icon: 'none' });
        } finally {
          wx.hideLoading();
        }
      }
    });
  },

  goToNotificationPublish() {
    wx.navigateTo({ url: '/pages/adminNotificationPublish/adminNotificationPublish' });
  },

  withdrawNotification(e) {
    const notification = this.data.notifications.find(item => String(item.id) === String(e.currentTarget.dataset.id));
    if (!notification || notification.status === 'withdrawn') return;
    wx.showModal({
      title: '撤回官方消息',
      content: `确定撤回“${notification.title}”吗？订阅用户将无法继续查看。`,
      confirmColor: '#e95d43',
      success: async ({ confirm }) => {
        if (!confirm) return;
        try {
          wx.showLoading({ title: '撤回中...' });
          await api.withdrawAdminNotification(notification.id);
          await this.loadNotifications();
          wx.showToast({ title: '已撤回', icon: 'success' });
        } catch (error) {
          wx.showToast({ title: error.message || '撤回失败', icon: 'none' });
        } finally {
          wx.hideLoading();
        }
      }
    });
  },

  goBack() {
    wx.reLaunch({ url: '/pages/index/index' });
  }
});
