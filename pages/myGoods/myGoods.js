const api = require('../../utils/api.js');

Page({
  data: {
    filter: 'all',
    goodsList: [],
    loading: false,
    chartLoading: false,
    chartData: [],
    colors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD', '#D4A5A5', '#9B59B6']
  },

  onLoad(options) {
    // filter=sold 时只看已卖出的商品（对应"我卖出的"入口）
    const filter = options && options.filter === 'sold' ? 'sold' : 'all';
    this.setData({ filter });
    wx.setNavigationBarTitle({ title: filter === 'sold' ? '我卖出的' : '我的发布' });
    this.loadMyGoods();
  },

  onShow() {
    this.loadMyGoods();
  },

  onPullDownRefresh() {
    this.loadMyGoods().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadMyGoods() {
    this.setData({ loading: true });

    try {
      const res = await api.getMyGoods();

      if (res.code === 200) {
        let goodsList = res.data.items || res.data.list || [];
        goodsList = goodsList.map(item => ({
          ...api.normalizeProduct(item, 'thumb'),
          statusText: Number(item.status) === 3 || item.status === 'off' ? 'off' : (Number(item.status) === 1 || item.status === 'sold' ? 'sold' : 'on_sale')
        }));

        // "我卖出的"入口只展示已售出的商品
        if (this.data.filter === 'sold') {
          goodsList = goodsList.filter(item => item.statusText === 'sold');
        }

        this.setData({ goodsList });
        if (goodsList.length > 0) {
          this.initChart(goodsList);
        }
      } else {
        wx.showToast({
          title: res.message || '获取失败',
          icon: 'none'
        });
      }
    } catch (error) {
      console.error('加载我的商品失败:', error);
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 初始化图表
  async initChart(goodsList) {
    this.setData({ chartLoading: true });

    // 统计分类
    const stats = {};
    goodsList.forEach(item => {
      const name = item.categoryName || '其他';
      stats[name] = (stats[name] || 0) + 1;
    });

    const total = goodsList.length;
    const chartData = Object.keys(stats).map((name, index) => ({
      name,
      value: stats[name],
      percent: Math.round((stats[name] / total) * 100),
      color: this.data.colors[index % this.data.colors.length]
    }));

    this.setData({ chartData });

    // 延迟一会等待 canvas 渲染
    setTimeout(() => {
      this.drawPieChart(chartData);
    }, 300);
  },

  // 绘制扇形图
  drawPieChart(data) {
    const query = wx.createSelectorQuery();
    query.select('#pieChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return;

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;

        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        const centerX = res[0].width / 2;
        const centerY = res[0].height / 2;
        const radius = Math.min(centerX, centerY) * 0.8;

        // 动画绘制
        let progress = 0;
        const duration = 60; // 60帧动画

        const animate = () => {
          if (progress > 1) {
            this.setData({ chartLoading: false });
            return;
          }

          ctx.clearRect(0, 0, res[0].width, res[0].height);
          let startAngle = -0.5 * Math.PI;

          data.forEach(item => {
            const sliceAngle = (item.value / this.data.goodsList.length) * 2 * Math.PI * progress;

            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
            ctx.closePath();

            ctx.fillStyle = item.color;
            ctx.fill();

            // 添加白色边框
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();

            startAngle += sliceAngle;
          });

          // 绘制中心圆（中空效果）
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius * 0.6, 0, 2 * Math.PI);
          ctx.fillStyle = '#fff';
          ctx.fill();

          progress += 1 / duration;
          canvas.requestAnimationFrame(animate);
        };

        animate();
      });
  },

  editGoods(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/goodsEdit/goodsEdit?id=${id}`
    });
  },

  async deleteGoods(e) {
    const id = e.currentTarget.dataset.id;

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个商品吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await api.deleteGoods(id);

            if (result.code === 200) {
              wx.showToast({ title: '删除成功', icon: 'success' });
              // 重新加载列表
              this.loadMyGoods();
            } else {
              wx.showToast({
                title: result.message || '删除失败',
                icon: 'none'
              });
            }
          } catch (error) {
            console.error('删除商品失败:', error);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  goToPublish() {
    wx.switchTab({
      url: '/pages/publish/publish'
    });
  }
});
