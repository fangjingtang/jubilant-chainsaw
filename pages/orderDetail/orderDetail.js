const api = require('../../utils/api.js');

Page({
  data: {
    order: {},
    loading: true,
    isBuyer: false
  },

  onLoad(options) {
    const orderId = options.id;
    this.loadOrderDetail(orderId);
  },

  async loadOrderDetail(id) {
    this.setData({ loading: true });

    try {
      const res = await api.getOrderDetail(id);
      if (res.code === 200) {
        const order = api.normalizeOrder(res.data);

        const userId = parseInt(wx.getStorageSync('userInfo').id);
        const isBuyer = order.buyerId === userId;

        this.setData({
          order,
          isBuyer
        });
      } else {
        wx.showToast({
          title: res.message || '获取失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载订单详情失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async cancelOrder() {
    const orderId = this.data.order.id;

    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await api.cancelOrder(orderId);
            if (result.code === 200) {
              wx.showToast({ title: '订单已取消', icon: 'success' });
              this.loadOrderDetail(orderId);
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

  async confirmReceipt() {
    const orderId = this.data.order.id;

    wx.showModal({
      title: '确认收货',
      content: '确定已经收到商品了吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await api.confirmReceipt(orderId);
            if (result.code === 200) {
              wx.showToast({ title: '已确认收货', icon: 'success' });
              this.loadOrderDetail(orderId);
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

  goToGoodsDetail() {
    const goodsId = this.data.order.goodsId;
    wx.navigateTo({
      url: `/pages/goodsDetail/goodsDetail?id=${goodsId}`
    });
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

  contactSeller() {
    wx.showModal({
      title: '联系卖家',
      content: '功能开发中，敬请期待',
      showCancel: false
    });
  }
});
