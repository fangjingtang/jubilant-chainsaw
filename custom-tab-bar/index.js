Component({
  data: {
    selectedIndex: 0,
    isIPhoneX: false,
    list: [
      { pagePath: '/pages/index/index', text: '首页', key: 'home' },
      { pagePath: '/pages/nearBy/nearBy', text: '附近', key: 'nearby' },
      { pagePath: '/pages/publish/publish', text: '卖闲置', key: 'publish' },
      { pagePath: '/pages/messages/messages', text: '消息', key: 'messages' },
      { pagePath: '/pages/profile/profile', text: '我的', key: 'profile' }
    ]
  },

  lifetimes: {
    attached() {
      this.syncSelected();
      // 检测全面屏以适配底部安全区
      const sysInfo = wx.getSystemInfoSync();
      this.setData({
        isIPhoneX: sysInfo.safeArea && sysInfo.safeArea.bottom < sysInfo.screenHeight
      });
    }
  },

  pageLifetimes: {
    // 页面每次显示时重新同步选中项（切回已加载页面时 attached 不会重跑）
    show() {
      this.syncSelected();
    }
  },

  methods: {
    syncSelected() {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      if (!currentPage) return;
      const route = '/' + currentPage.route;
      const idx = this.data.list.findIndex(item => item.pagePath === route);
      if (idx > -1 && idx !== this.data.selectedIndex) {
        this.setData({ selectedIndex: idx });
      }
    },

    switchTab(e) {
      const { path, index } = e.currentTarget.dataset;
      if (this.data.selectedIndex === index) return;
      this.setData({ selectedIndex: index });
      wx.switchTab({ url: path });
    }
  }
});
