const api = require('../../utils/api.js');

Page({
  data: {
    goods: {},
    isFavorite: false,
    goodsId: null,
    currentSwiperIndex: 0,
    purchasing: false
  },

  onLoad(options) {
    const goodsId = options.id;
    this.setData({ goodsId });
    this.loadGoodsDetail(goodsId);
    this.checkFavorite(goodsId);
  },

  async loadGoodsDetail(id) {
    try {
      const res = await api.getGoodsDetail(id);
      if (res.code === 200) {
        const goodsData = api.normalizeProduct(res.data, 'detail');
        // 映射交易地址
        if (goodsData.tradeAddress && !goodsData.location) {
          goodsData.location = { address: goodsData.tradeAddress };
        }
        goodsData.location = goodsData.location || { address: '' };
        // 映射 id
        if (!goodsData._id && goodsData.id) {
          goodsData._id = goodsData.id;
        }

        this.setData({ goods: goodsData });
      } else {
        wx.showToast({ title: res.message || '加载失败', icon: 'none' });
      }
    } catch (error) {
      console.error('加载商品详情失败:', error);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  async checkFavorite(goodsId) {
    try {
      const res = await api.getFavorites();
      if (res.code === 200) {
        const favList = res.data.items || res.data.list || [];
        // .NET API 收藏项中用 productId 而非 _id
        const isFavorite = favList.some(item => (item.productId || item._id || item.id) == goodsId);
        this.setData({ isFavorite });
      }
    } catch (error) {
      console.error('检查收藏状态失败:', error);
    }
  },

  async toggleFavorite() {
    const { goodsId, isFavorite } = this.data;

    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showModal({
        title: '提示',
        content: '登录后即可收藏商品，是否去登录？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' });
          }
        }
      });
      return;
    }

    try {
      if (isFavorite) {
        const res = await api.removeFavorite(goodsId);
        if (res.code === 200) {
          this.setData({ isFavorite: false });
          wx.showToast({ title: '已取消收藏', icon: 'none' });
        }
      } else {
        const res = await api.addFavorite(goodsId);
        if (res.code === 200) {
          this.setData({ isFavorite: true });
          wx.showToast({ title: '收藏成功', icon: 'success' });
        }
      }
    } catch (error) {
      console.error('操作收藏失败:', error);
      wx.showToast({ title: error.message || '操作失败', icon: 'none' });
    }
  },

  onSwiperChange(e) {
    this.setData({
      currentSwiperIndex: e.detail.current
    });
  },

  previewImages(e) {
    const { goods } = this.data;
    if (goods.images && goods.images.length > 0) {
      wx.previewImage({
        current: goods.images[e.currentTarget.dataset.index],
        urls: goods.images
      });
    }
  },

  previewDetailImage(e) {
    const { goods } = this.data;
    if (goods.detailImages && goods.detailImages.length > 0) {
      wx.previewImage({
        current: goods.detailImages[e.currentTarget.dataset.index],
        urls: goods.detailImages
      });
    }
  },

  showServiceDetail() {
    wx.showModal({
      title: '交易说明',
      content: '• 校园面交：建议在校园内公共区域当面交易\n• 当面验货：交易前确认商品与描述一致再付款\n• 平台保障：如遇纠纷可联系平台协助协商\n• 售后服务：收到商品后有疑问可联系卖家沟通',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  contactSeller() {
    wx.showModal({
      title: '联系卖家',
      content: '功能开发中，敬请期待',
      showCancel: false
    });
  },

  async buyGoods() {
    if (this.data.purchasing) return;

    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showModal({
        title: '提示',
        content: '登录后即可购买商品，是否去登录？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' });
          }
        }
      });
      return;
    }

    const { goods } = this.data;

    wx.showModal({
      title: '确认购买',
      content: `确定要购买 "${goods.title}" 吗？\n价格：¥${goods.price}`,
      success: async (res) => {
        if (!res.confirm) return;
        this.setData({ purchasing: true });
        try {
          // 适配 .NET API：用 productId 代替 goodsId
          const orderData = {
            productId: goods.id || goods._id,
            goodsId: goods.id || goods._id
          };

          const result = await api.createOrder(orderData);
          if (result.code === 200) {
            wx.showToast({ title: '订单创建成功', icon: 'success' });
            setTimeout(() => {
              wx.navigateTo({ url: '/pages/orders/orders' });
            }, 1000);
          } else {
            wx.showToast({ title: result.message || '创建订单失败', icon: 'none' });
          }
        } catch (error) {
          console.error('创建订单失败:', error);
          wx.showToast({ title: '创建订单失败，请重试', icon: 'none' });
        } finally {
          this.setData({ purchasing: false });
        }
      }
    });
  },

  shareGoods() {
    wx.showShareMenu({
      withShareTicket: true
    });
  },

  onShareAppMessage() {
    const { goods } = this.data;
    return {
      title: goods.title,
      path: `/pages/goodsDetail/goodsDetail?id=${goods.id || goods._id}`,
      imageUrl: goods.images && goods.images.length > 0 ? goods.images[0] : ''
    };
  }
});
