// 附近页面 - 高德定位 + 距离筛选
const api = require('../../utils/api.js');

const DEFAULT_RADIUS = 5000;
const FETCH_PAGE_SIZE = 50;

Page({
  data: {
    latitude: 0,
    longitude: 0,
    locationName: '尚未开启定位',
    locationStatus: 'idle', // idle | locating | ready | denied | error | manual
    hasLocation: false,
    radiusMeters: DEFAULT_RADIUS,
    radiusOptions: [
      { value: 1000, label: '1km' },
      { value: 3000, label: '3km' },
      { value: 5000, label: '5km' },
      { value: 0, label: '全校' }
    ],
    categories: [
      { id: 'all', name: '全部' },
      { id: 'electronics', name: '数码' },
      { id: 'books', name: '教材' },
      { id: 'clothes', name: '服饰' },
      { id: 'sports', name: '运动' },
      { id: 'daily', name: '日用' },
      { id: 'transport', name: '出行' },
      { id: 'others', name: '其他' }
    ],
    activeCategory: 'all',
    goodsList: [],
    allGoods: [],
    page: 1,
    pageSize: FETCH_PAGE_SIZE,
    loading: false,
    refreshing: false,
    noMore: false,
    errorMessage: '',
    campusOptions: ['滁州学院会峰校区', '滁州学院琅琊校区', '校内其他位置'],
    manualCampusIndex: 0
  },

  onLoad() {
    this.loadGoodsList();
  },

  onShow() {
    if (!this.data.loading && this.data.allGoods.length === 0) this.loadGoodsList();
  },

  requestLocation() {
    this.setData({ locationStatus: 'locating', errorMessage: '' });
    wx.getSetting({
      success: (setting) => {
        const granted = setting.authSetting['scope.userLocation'];
        if (granted === false) {
          this.openLocationSettings();
          return;
        }
        if (granted) {
          this.getCurrentLocation();
          return;
        }
        wx.authorize({
          scope: 'scope.userLocation',
          success: () => this.getCurrentLocation(),
          fail: () => this.setData({
            locationStatus: 'denied',
            hasLocation: false,
            locationName: '请选择校园位置',
            errorMessage: '未开启位置权限，可手动选择校园继续浏览'
          })
        });
      },
      fail: () => this.setManualLocationState('无法读取位置权限，可手动选择校园')
    });
  },

  openLocationSettings() {
    wx.openSetting({
      success: (res) => {
        if (res.authSetting['scope.userLocation']) this.getCurrentLocation();
        else this.setManualLocationState('开启位置权限后可按距离查看，也可手动选择校园');
      },
      fail: () => this.setManualLocationState('请在系统设置中开启位置权限，也可手动选择校园')
    });
  },

  getCurrentLocation() {
    wx.getLocation({
      type: 'gcj02',
      altitude: false,
      success: (location) => {
        this.setData({
          latitude: location.latitude,
          longitude: location.longitude,
          hasLocation: true,
          locationStatus: 'ready',
          locationName: '正在识别当前位置'
        }, () => {
          this.reverseGeocode(location.latitude, location.longitude);
          this.applyFilters();
        });
      },
      fail: () => this.setManualLocationState('定位失败，可手动选择校园继续浏览')
    });
  },

  setManualLocationState(message) {
    this.setData({
      locationStatus: 'manual',
      hasLocation: false,
      locationName: this.data.campusOptions[this.data.manualCampusIndex],
      errorMessage: message
    });
  },

  onManualCampusChange(e) {
    const manualCampusIndex = Number(e.detail.value) || 0;
    this.setData({
      manualCampusIndex,
      locationStatus: 'manual',
      hasLocation: false,
      locationName: this.data.campusOptions[manualCampusIndex],
      errorMessage: ''
    }, () => this.applyFilters());
  },

  reverseGeocode() {
    this.setData({ locationName: '当前位置' });
  },

  formatLocationName(address) {
    if (!address) return '';
    return String(address).replace('安徽省', '').replace('滁州市', '').slice(0, 16);
  },

  async loadGoodsList() {
    if (this.data.loading || this.data.noMore) return;
    this.setData({ loading: true, errorMessage: '' });
    try {
      const res = await api.getGoodsList({
        page: this.data.page,
        pageSize: this.data.pageSize,
        category: this.data.activeCategory === 'all' ? '' : this.data.activeCategory
      });
      if (res.code === 200) {
        const items = (res.data.items || res.data.list || []).map(item => this.mapGoods(item));
        const allGoods = this.data.page === 1 ? items : [...this.data.allGoods, ...items];
        this.setData({
          allGoods,
          noMore: items.length < this.data.pageSize,
          page: this.data.page + 1
        }, () => this.applyFilters());
      } else {
        this.setData({ errorMessage: res.message || '附近商品加载失败' });
      }
    } catch (err) {
      console.error('加载附近商品失败:', err);
      this.setData({ errorMessage: '网络异常，请稍后重试' });
    } finally {
      this.setData({ loading: false, refreshing: false });
      wx.stopPullDownRefresh();
    }
  },

  mapGoods(item) {
    const product = api.normalizeProduct(item, 'thumb');
    const location = this.parseGoodsLocation(product.location || product.tradeAddress || product.address);
    return {
      ...product,
      category: product.category || '',
      location,
      pickupArea: this.pickupArea(location.address || product.campus || ''),
      distanceMeters: null,
      distanceLabel: ''
    };
  },

  parseGoodsLocation(value) {
    if (!value) return {};
    let location = value;
    if (typeof value === 'string') {
      try { location = JSON.parse(value); } catch (e) { return { address: value }; }
    }
    if (!location || typeof location !== 'object') return {};
    const latitude = Number(location.latitude ?? location.lat);
    const longitude = Number(location.longitude ?? location.lng);
    return {
      address: location.address || location.name || '',
      latitude: this.isValidCoordinate(latitude, -90, 90) ? latitude : null,
      longitude: this.isValidCoordinate(longitude, -180, 180) ? longitude : null
    };
  },

  isValidCoordinate(value, min, max) {
    return Number.isFinite(value) && value >= min && value <= max;
  },

  applyFilters() {
    const { allGoods, hasLocation, latitude, longitude, radiusMeters } = this.data;
    const goodsList = allGoods.map(item => {
      const targetLat = item.location && item.location.latitude;
      const targetLng = item.location && item.location.longitude;
      const distanceMeters = hasLocation && targetLat !== null && targetLng !== null
        ? this.calculateDistance(latitude, longitude, targetLat, targetLng)
        : null;
      return { ...item, distanceMeters, distanceLabel: this.formatDistance(distanceMeters) };
    }).filter(item => !hasLocation || !radiusMeters || (item.distanceMeters !== null && item.distanceMeters <= radiusMeters));

    if (hasLocation) {
      goodsList.sort((a, b) => {
        if (a.distanceMeters === null) return 1;
        if (b.distanceMeters === null) return -1;
        return a.distanceMeters - b.distanceMeters;
      });
    }
    this.setData({ goodsList });
  },

  calculateDistance(lat1, lng1, lat2, lng2) {
    const toRadians = value => value * Math.PI / 180;
    const earthRadius = 6371000;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  },

  formatDistance(distance) {
    if (distance === null || distance === undefined) return '';
    return distance < 1000 ? `${distance}m` : `${(distance / 1000).toFixed(1)}km`;
  },

  pickupArea(address) {
    if (!address) return '校园附近';
    return String(address).replace('滁州学院', '').replace('安徽省', '').replace('滁州市', '').slice(0, 12) || '校园附近';
  },

  onRadiusChange(e) {
    const radiusMeters = Number(e.currentTarget.dataset.radius);
    if (radiusMeters === this.data.radiusMeters) return;
    this.setData({ radiusMeters }, () => this.applyFilters());
  },

  onCategoryChange(e) {
    const activeCategory = e.currentTarget.dataset.category;
    if (activeCategory === this.data.activeCategory) return;
    this.setData({
      activeCategory,
      page: 1,
      noMore: false,
      allGoods: [],
      goodsList: []
    }, () => this.loadGoodsList());
  },

  onRefresh() {
    this.setData({
      refreshing: true,
      page: 1,
      noMore: false,
      allGoods: [],
      goodsList: []
    }, () => this.loadGoodsList());
  },

  loadMore() {
    this.loadGoodsList();
  },

  retryLoad() {
    if (this.data.errorMessage) {
      this.setData({ page: 1, noMore: false, allGoods: [], goodsList: [] }, () => this.loadGoodsList());
    }
  },

  goToDetail(e) {
    wx.navigateTo({ url: `/pages/goodsDetail/goodsDetail?id=${e.currentTarget.dataset.id}` });
  },

  goToPublish() {
    wx.switchTab({ url: '/pages/publish/publish' });
  }
});
