const api = require('../../utils/api.js');

const formatAddress = (address) => {
  if (!address) return '未填写交易地址';
  if (typeof address === 'string') return address;
  if (typeof address === 'object') {
    return address.name || address.address || address.formattedAddress || address.detail || '已填写地址信息';
  }
  return '未填写交易地址';
};

Page({
  data: {
    loading: true,
    deleting: false,
    goods: null,
    errorText: ''
  },

  onLoad(options) {
    const userInfo = wx.getStorageSync('userInfo') || {};
    const id = Number.parseInt(options.id, 10);
    if (!userInfo.isAdmin) {
      wx.showToast({ title: '无管理员权限', icon: 'none' });
      setTimeout(() => wx.reLaunch({ url: '/pages/index/index' }), 500);
      return;
    }
    if (!Number.isInteger(id) || id <= 0) {
      this.setData({ loading: false, errorText: '商品信息无效' });
      return;
    }
    this.goodsId = id;
    this.loadGoodsDetail();
  },

  async loadGoodsDetail() {
    this.setData({ loading: true, errorText: '' });
    try {
      const res = await api.getAdminGoodsDetail(this.goodsId);
      const item = api.normalizeProduct(res.data || {}, 'detail');
      const images = item.images || [];
      this.setData({
        goods: {
          ...item,
          images,
          imageCount: images.length,
          priceText: Number(item.price || 0).toFixed(2),
          statusText: item.isActive ? '在售中' : '已下架/已售',
          statusClass: item.isActive ? 'status-active' : 'status-inactive',
          addressText: formatAddress(item.address),
          descriptionText: item.description || '卖家暂未填写商品描述',
          createdAtText: item.createdAt || '未知',
          updatedAtText: item.updatedAt || '暂无更新记录',
          deliveryText: Number(item.deliveryMethod) === 1 ? '支持配送' : '当面交易'
        }
      });
    } catch (error) {
      const message = error.message || '商品详情加载失败';
      if (error.code === 401 || error.code === 403) {
        wx.showToast({ title: message, icon: 'none' });
        setTimeout(() => wx.reLaunch({ url: '/pages/index/index' }), 700);
        return;
      }
      this.setData({ errorText: message });
    } finally {
      this.setData({ loading: false });
    }
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url;
    const urls = this.data.goods?.images || [];
    if (!current || !urls.length) return;
    wx.previewImage({ current, urls });
  },

  deleteGoods() {
    const goods = this.data.goods;
    if (!goods || this.data.deleting) return;
    wx.showModal({
      title: '确认删除商品',
      content: `确定删除商品“${goods.title}”吗？此操作不可恢复。`,
      confirmColor: '#e95d43',
      success: async ({ confirm }) => {
        if (!confirm) return;
        this.setData({ deleting: true });
        try {
          wx.showLoading({ title: '删除中...' });
          await api.deleteAdminGoods(goods.id);
          wx.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => wx.navigateBack(), 500);
        } catch (error) {
          if (error.code === 404) {
            wx.showToast({ title: '商品已不存在', icon: 'none' });
            setTimeout(() => wx.navigateBack(), 500);
            return;
          }
          wx.showToast({ title: error.message || '删除失败', icon: 'none' });
        } finally {
          wx.hideLoading();
          this.setData({ deleting: false });
        }
      }
    });
  },

  goBack() {
    wx.navigateBack();
  }
});
