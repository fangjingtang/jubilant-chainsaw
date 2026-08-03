// 我的页面 - 闲鱼风格
const api = require('../../utils/api.js');

Page({
  data: {
    userInfo: {},
    isLoggedIn: false,
    isAdmin: false,
    notificationSubscribed: false
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    try {
      const userInfo = wx.getStorageSync('userInfo') || {};
      const isLoggedIn = !!(userInfo.username || userInfo.nickname);
      const isAdmin = Boolean(userInfo.isAdmin);

      if (userInfo.avatar) {
        userInfo.resolvedAvatar = api.resolveImageUrl(userInfo.avatar);
      }

      this.setData({ userInfo, isLoggedIn, isAdmin });
      if (isLoggedIn) {
        this.loadNotificationSubscription();
      } else {
        this.setData({ notificationSubscribed: false });
      }
    } catch (error) {
      console.error('加载用户信息失败:', error);
    }
  },

  ensureLogin() {
    if (this.data.isLoggedIn) return true;
    wx.navigateTo({ url: '/pages/login/login' });
    return false;
  },

  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  goToProfileEdit() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/profileEdit/profileEdit' });
  },

  goToMyGoods() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/myGoods/myGoods' });
  },

  goToSoldGoods() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/myGoods/myGoods?filter=sold' });
  },

  goToFavorites() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/favorites/favorites' });
  },

  goToOrders() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/orders/orders' });
  },

  goToBoughtOrders() {
    this.goToOrders();
  },

  goToAddress() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/address/address' });
  },

  goToFeedback() {
    wx.navigateTo({ url: '/pages/feedback/feedback' });
  },

  goToAbout() {
    wx.navigateTo({ url: '/pages/about/about' });
  },

  goToAdmin() {
    if (!this.data.isAdmin) {
      wx.showToast({ title: '无管理员权限', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: '/pages/admin/admin' });
  },

  async loadNotificationSubscription() {
    try {
      const res = await api.getNotificationSubscription();
      this.setData({ notificationSubscribed: Boolean(res.data?.enabled) });
    } catch (error) {
      console.error('加载官方消息订阅状态失败:', error);
      this.setData({ notificationSubscribed: false });
    }
  },

  goToSubscription() {
    if (!this.ensureLogin()) return;
    wx.navigateTo({ url: '/pages/subscription/subscription' });
  },

  openCustomerService() {
    wx.navigateTo({ url: '/pages/customerService/customerService' });
  },

  showComingSoon(e) {
    const name = e && e.currentTarget.dataset.name ? e.currentTarget.dataset.name : '该功能';
    wx.showToast({ title: `${name}功能即将上线`, icon: 'none' });
  },

  contactService() {
    wx.showModal({
      title: '联系客服',
      content: '客服服务正在完善中，请稍后再试。',
      showCancel: false
    });
  },

  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (!res.confirm) return;
        wx.removeStorageSync('token');
        wx.removeStorageSync('userInfo');
        this.setData({ userInfo: {}, isLoggedIn: false });
        wx.showToast({ title: '已退出', icon: 'success' });
      }
    });
  }
});