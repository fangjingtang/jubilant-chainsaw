const api = require('../../utils/api.js');

Page({
  data: {
    activeTab: 'all',
    orderStatus: [
      { key: 'all', label: '全部' },
      { key: 'pending_contact', label: '待沟通' },
      { key: 'pending_delivery', label: '待交付' },
      { key: 'completed', label: '已完成' },
      { key: 'after_sale', label: '售后/争议' }
    ],
    orders: [],
    loading: false,
    refreshing: false
  },

  onLoad() {
    this.loadOrders();
  },

  onPullDownRefresh() {
    this.setData({ refreshing: true });
    this.loadOrders().then(() => {
      wx.stopPullDownRefresh();
      this.setData({ refreshing: false });
    });
  },

  async loadOrders() {
    this.setData({ loading: true });

    try {
      const res = await api.getOrders(this.data.activeTab === 'all' ? '' : this.data.activeTab);

      if (res.code === 200) {
        const orders = (res.data.items || res.data.list || []).map(order => api.normalizeOrder(order));

        this.setData({ orders });
      } else {
        wx.showToast({
          title: res.message || '获取失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载订单失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  onTabChange(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ activeTab: key }, () => {
      this.loadOrders();
    });
  },

  goToOrderDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/orderDetail/orderDetail?id=${id}`
    });
  },

  async cancelOrder(e) {
    const id = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await api.cancelOrder(id);
            if (result.code === 200) {
              wx.showToast({ title: '订单已取消', icon: 'success' });
              this.loadOrders();
            } else {
              wx.showToast({ title: result.message || '取消失败', icon: 'none' });
            }
          } catch (error) {
            console.error('取消订单失败:', error);
            wx.showToast({ title: '取消失败，请重试', icon: 'none' });
          }
        }
      }
    });
  },

  async confirmReceipt(e) {
    const id = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认收货',
      content: '确定已经收到商品了吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await api.confirmReceipt(id);
            if (result.code === 200) {
              wx.showToast({ title: '已确认收货', icon: 'success' });
              this.loadOrders();
            } else {
              wx.showToast({ title: result.message || '确认失败', icon: 'none' });
            }
          } catch (error) {
            console.error('确认收货失败:', error);
            wx.showToast({ title: '确认失败，请重试', icon: 'none' });
          }
        }
      }
    });
  },

  async markDelivery(e) {
    const id = e.currentTarget.dataset.id;
    try {
      await api.updateOrderStatus(id, 'pending_delivery');
      wx.showToast({ title: '已进入待交付', icon: 'success' });
      this.loadOrders();
    } catch (error) {
      wx.showToast({ title: error.message || '状态更新失败', icon: 'none' });
    }
  },

  getStatusText(status) {
    return api.getOrderStatusText(status);
  },

  getStatusClass(status) {
    const normalized = api.normalizeOrderStatus(status);
    if (normalized === 'pending_contact') return 'status-pending';
    if (normalized === 'pending_delivery') return 'status-delivery';
    if (normalized === 'completed') return 'status-completed';
    if (normalized === 'cancelled') return 'status-cancelled';
    return 'status-after-sale';
  },

  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});
