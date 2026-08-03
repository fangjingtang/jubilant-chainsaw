const api = require('../../utils/api.js');

Page({
  data: {
    searchQuery: '',
    searchResults: [],
    searchHistory: [],
    loading: false,
    showHistory: true,
    searchParams: null
  },

  onLoad() {
    // 加载搜索历史
    const history = wx.getStorageSync('searchHistory') || [];
    this.setData({ searchHistory: history });
  },

  onInput(e) {
    this.setData({
      searchQuery: e.detail.value,
      showHistory: !e.detail.value.trim()
    });
  },

  async onSearch() {
    const query = this.data.searchQuery.trim();
    if (!query) return;

    // 保存搜索历史
    this.saveSearchHistory(query);

    this.setData({
      loading: true,
      showHistory: false,
      searchResults: []
    });

    try {
      const res = await api.aiSearch(query);
      if (res.code === 200) {
        this.setData({
          searchResults: res.data.list || [],
          searchParams: res.data.searchParams
        });
      } else {
        throw new Error(res.message || '搜索失败');
      }
    } catch (error) {
      console.error('智能搜索失败:', error);
      wx.showToast({ title: error.message || '搜索失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  saveSearchHistory(query) {
    let history = this.data.searchHistory.filter(item => item !== query);
    history.unshift(query);
    history = history.slice(0, 10); // 最多保存10条
    this.setData({ searchHistory: history });
    wx.setStorageSync('searchHistory', history);
  },

  clearHistory() {
    this.setData({ searchHistory: [] });
    wx.removeStorageSync('searchHistory');
  },

  useHistoryItem(e) {
    const query = e.currentTarget.dataset.query;
    this.setData({ searchQuery: query, showHistory: false });
    this.onSearch();
  },

  goToDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/goodsDetail/goodsDetail?id=${id}`
    });
  },

  onPullDownRefresh() {
    if (this.data.searchQuery.trim()) {
      this.onSearch();
    }
    wx.stopPullDownRefresh();
  }
});
