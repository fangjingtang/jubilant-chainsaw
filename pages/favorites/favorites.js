const api = require('../../utils/api.js');

Page({
  data: {
    goodsList: [],
    loading: false
  },

  onLoad() {
    this.loadFavorites();
  },

  onShow() {
    this.loadFavorites();
  },

  onPullDownRefresh() {
    this.loadFavorites().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadFavorites() {
    this.setData({ loading: true });

    try {
      const res = await api.getFavorites();

      if (res.code === 200) {
        let goodsList = res.data.items || res.data.list || [];
        goodsList = goodsList.map(item => api.normalizeProduct(item, 'thumb'));

        // 按照发布类别进行划分逻辑
        const groups = {};
        goodsList.forEach(item => {
          const category = item.categoryName || '其他';
          if (!groups[category]) {
            groups[category] = [];
          }
          groups[category].push(item);
        });

        // 转换为数组格式方便 wxml 渲染
        const groupedGoods = Object.keys(groups).map(key => ({
          categoryName: key,
          list: groups[key]
        }));

        this.setData({
          goodsList,
          groupedGoods
        });
      } else {
        wx.showToast({
          title: res.message || '获取失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载收藏失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async removeFavorite(e) {
    const id = e.currentTarget.dataset.id;

    try {
      const res = await api.removeFavorite(id);

      if (res.code === 200) {
        wx.showToast({ title: '已取消收藏', icon: 'none' });
        // 重新加载列表
        this.loadFavorites();
      } else {
        wx.showToast({
          title: res.message || '操作失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('取消收藏失败:', error);
      wx.showToast({ title: '操作失败', icon: 'none' });
    }
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/goodsDetail/goodsDetail?id=${id}`
    });
  },

  goToIndex() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});
