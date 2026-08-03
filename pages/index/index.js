// 首页 - 校园闲置交易
const api = require('../../utils/api.js');

const CONDITION_MAP = {
  new: '全新', '99': '99新', '95': '95新', '9': '9成新',
  '8': '8成新', '7': '7成新', slight: '轻微使用', used: '有使用痕迹'
};

Page({
  data: {
    searchKeyword: '',
    showSearch: false,
    currentCategory: 'all',
    currentTab: 'all',
    sectionTitle: '猜你喜欢',
    page: 1,
    pageSize: 10,
    loading: false,
    refreshing: false,
    errorMessage: '',
    noMore: false,
    goodsList: [],
    leftColumn: [],
    rightColumn: [],
    hasShownOnce: false,

    shortcutItems: [
      { id: 'electronics', name: '手机数码', mark: '数', theme: 'blue' },
      { id: 'recycle', name: '极速回收', mark: '收', theme: 'orange', action: 'publish' },
      { id: 'daily', name: '闲置好物', mark: '闲', theme: 'pink' },
      { id: 'clothes', name: '服饰鞋包', mark: '衣', theme: 'purple' },
      { id: 'others', name: '更多分类', mark: '更多', theme: 'red' }
    ],
    promoCards: [
      { id: 'campus', title: '校园闲置圈', subtitle: '同校好物，当面交易', badge: '校园', theme: 'campus' },
      { id: 'ai', title: '智能找好物', subtitle: '说出需求，帮你找到', badge: 'AI', theme: 'smart' }
    ],
    recommendTabs: [
      { id: 'all', name: '推荐' },
      { id: 'electronics', name: '自用数码' },
      { id: 'books', name: '教材资料' },
      { id: 'clothes', name: '服饰穿搭' },
      { id: 'sports', name: '运动户外' },
      { id: 'daily', name: '生活日用' },
      { id: 'transport', name: '出行代步' },
      { id: 'others', name: '更多好物' }
    ]
  },

  onLoad() {
    this.loadGoodsList();
  },

  onShow() {
    if (this.data.hasShownOnce && !this.data.loading) {
      this.resetAndLoad();
      return;
    }
    this.setData({ hasShownOnce: true });
  },

  async loadGoodsList() {
    if (this.data.loading || (this.data.noMore && this.data.page > 1)) return;
    this.setData({ loading: true, errorMessage: '' });
    try {
      const params = {
        page: this.data.page,
        pageSize: this.data.pageSize,
        tab: this.data.currentTab,
        sort: this.getSortByTab(this.data.currentTab)
      };
      if (this.data.currentCategory !== 'all') params.category = this.data.currentCategory;
      if (this.data.searchKeyword) params.keyword = this.data.searchKeyword;

      const res = await api.getGoodsList(params);
      if (res.code === 200) {
        let newList = res.data.items || res.data.list || [];
        newList = newList.map(item => this.mapProduct(item));
        if (this.data.currentTab === 'cheap') newList.sort((a, b) => Number(a.price) - Number(b.price));
        const goodsList = this.data.page === 1 ? newList : [...this.data.goodsList, ...newList];
        this.setData({ goodsList, noMore: newList.length < this.data.pageSize });
        this.splitColumns(goodsList);
      } else {
        this.setData({ errorMessage: res.message || '商品加载失败，请稍后重试' });
      }
    } catch (err) {
      console.error('加载首页商品失败:', err);
      this.setData({ errorMessage: '网络异常，商品暂时无法加载' });
      if (err?.code === 503 || err?.data?.error === 'DB_UNAVAILABLE') {
        this.setData({ errorMessage: '服务暂不可用，请稍后重试' });
      }
    } finally {
      this.setData({ loading: false, refreshing: false });
      wx.stopPullDownRefresh();
    }
  },

  getSortByTab(tab) {
    if (tab === 'newest') return 'time';
    if (tab === 'cheap') return 'price_asc';
    if (tab === 'nearby') return 'nearby';
    return 'recommend';
  },

  splitColumns(list) {
    const leftColumn = [];
    const rightColumn = [];
    list.forEach((item, index) => (index % 2 === 0 ? leftColumn : rightColumn).push(item));
    this.setData({ leftColumn, rightColumn });
  },

  mapProduct(item) {
    const product = api.normalizeProduct(item, 'thumb');
    const rawLocation = product.tradeAddress || product.location || product.address || '';
    const location = this.formatLocation(rawLocation);

    return {
      ...product,
      conditionText: CONDITION_MAP[product.condition || product.conditionLevel] || product.condition || product.conditionLevel || '',
      location,
      wantCount: product.wantCount ?? product.favorite_count ?? product.favoriteCount ?? product.views ?? 0,
      isFavorite: Boolean(product.isFavorite || product.favorited)
    };
  },

  formatLocation(value) {
    if (!value) return '';
    let location = value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        location = parsed.address || parsed.name || value;
      } catch (e) {}
    } else if (typeof value === 'object') {
      location = value.address || value.name || '';
    }
    return String(location).replace('滁州学院', '').slice(0, 8);
  },

  resetAndLoad() {
    this.setData({
      page: 1,
      noMore: false,
      goodsList: [],
      leftColumn: [],
      rightColumn: []
    }, () => this.loadGoodsList());
  },

  applyCategory(category) {
    if (category === 'recycle') {
      this.goToPublish();
      return;
    }
    if (category === this.data.currentCategory && this.data.goodsList.length) return;
    this.setData({ currentCategory: category, currentTab: category }, () => this.resetAndLoad());
  },

  onShortcutTap(e) {
    const item = this.data.shortcutItems[e.currentTarget.dataset.index];
    if (!item) return;
    if (item.action === 'publish') {
      this.goToPublish();
      return;
    }
    this.applyCategory(item.id);
  },

  onPromoTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id === 'ai') {
      wx.navigateTo({ url: '/pages/ai-search/ai-search' });
      return;
    }
    this.applyCategory('all');
  },

  onRecommendTabTap(e) {
    this.applyCategory(e.currentTarget.dataset.category);
  },

  onSearchTap() {
    this.setData({ showSearch: true });
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value });
  },

  onSearchConfirm() {
    this.setData({ showSearch: false }, () => this.resetAndLoad());
  },

  onRefresh() {
    this.setData({ refreshing: true }, () => this.resetAndLoad());
  },

  retryLoad() {
    this.resetAndLoad();
  },

  loadMore() {
    if (this.data.loading || this.data.noMore) return;
    this.setData({ page: this.data.page + 1 }, () => this.loadGoodsList());
  },

  async onWantTap(e) {
    const id = e.currentTarget.dataset.id;
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showToast({ title: '登录后可收藏', icon: 'none' });
      return;
    }
    const item = this.data.goodsList.find(goods => goods.id === id);
    if (!item) return;
    const isFavorite = !item.isFavorite;
    this.updateItem(id, { isFavorite, wantCount: Math.max(0, Number(item.wantCount || 0) + (isFavorite ? 1 : -1)) });

    try {
      if (isFavorite) await api.addFavorite(id);
      else await api.removeFavorite(id);
      if (isFavorite) wx.showToast({ title: '已加入想要', icon: 'none' });
    } catch (err) {
      console.error('收藏失败:', err);
      this.updateItem(id, { isFavorite: item.isFavorite, wantCount: item.wantCount });
      wx.showToast({ title: '操作失败，请重试', icon: 'none' });
    }
  },

  updateItem(id, patch) {
    const goodsList = this.data.goodsList.map(item => item.id === id ? { ...item, ...patch } : item);
    this.setData({ goodsList });
    this.splitColumns(goodsList);
  },

  goToDetail(e) {
    wx.navigateTo({ url: `/pages/goodsDetail/goodsDetail?id=${e.currentTarget.dataset.id}` });
  },

  goToPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  }
});
