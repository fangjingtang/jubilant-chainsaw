// pages/indexOptimization/indexOptimization.js
const indexManager = require('../../utils/indexManager.js');

Page({
  data: {
    indexLinks: {},
    optimizationReport: null,
    activeTab: 'indexes',
    logs: []
  },

  onLoad() {
    console.log('索引优化页面加载');
    this.addLog('索引优化页面已加载');
    
    // 生成索引链接
    this.generateIndexLinks();
    
    // 获取优化报告
    this.getOptimizationReport();
  },

  addLog(message) {
    const logs = this.data.logs;
    logs.push(`${new Date().toLocaleTimeString()}: ${message}`);
    this.setData({
      logs: logs.slice(-10)
    });
  },

  // 生成索引链接
  generateIndexLinks() {
    try {
      const links = indexManager.generateIndexLinks();
      this.setData({
        indexLinks: links
      });
      this.addLog('索引链接生成成功');
    } catch (error) {
      this.addLog(`生成索引链接失败: ${error.message}`);
    }
  },

  // 获取优化报告
  async getOptimizationReport() {
    this.addLog('开始生成优化报告...');
    
    try {
      const report = await indexManager.getOptimizationReport();
      this.setData({
        optimizationReport: report
      });
      this.addLog('优化报告生成成功');
    } catch (error) {
      this.addLog(`生成优化报告失败: ${error.message}`);
    }
  },

  // 切换标签页
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab
    });
  },

  // 复制索引链接
  copyIndexLink(link) {
    wx.setClipboardData({
      data: link,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        });
      }
    });
  },

  // 打开索引创建页面
  openIndexPage(link) {
    // 在微信开发者工具中，可以直接打开链接
    wx.showModal({
      title: '创建索引',
      content: '请在微信开发者工具的云开发控制台中打开此链接创建索引',
      showCancel: true,
      confirmText: '复制链接',
      success: (res) => {
        if (res.confirm) {
          this.copyIndexLink(link);
        }
      }
    });
  },

  // 优化登录查询
  optimizeLoginQuery() {
    const optimization = indexManager.optimizeLogin();
    
    wx.showModal({
      title: '登录查询优化建议',
      content: `优化建议：${optimization.reason}\n\n性能提升：${optimization.performanceImprovement}`,
      showCancel: false
    });
  },

  // 刷新报告
  refreshReport() {
    this.getOptimizationReport();
    wx.showToast({
      title: '报告已刷新',
      icon: 'success'
    });
  }
});