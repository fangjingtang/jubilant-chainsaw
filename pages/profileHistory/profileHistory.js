const api = require('../../utils/api.js');

Page({
  data: {
    history: [],
    loading: true,
    selectedItem: null
  },

  onLoad() {
    this.loadHistory();
  },

  async loadHistory() {
    this.setData({ loading: true });
    try {
      const res = await api.getProfileHistory();
      if (res.code === 200) {
        // 处理数据：提取变更字段列表用于显示
        const history = res.data.map(item => {
          const fields = Object.keys(item.changed_fields || {}).filter(f => !f.startsWith('_'));
          return {
            ...item,
            changed_fieldsList: fields
          };
        });
        this.setData({ history });
      }
    } catch (error) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  showDetail(e) {
    const item = e.currentTarget.dataset.item;
    const fields = item.changed_fields || {};

    let content = '';
    for (const [field, change] of Object.entries(fields)) {
      if (field.startsWith('_')) continue;
      content += `${field}: ${change.from || '(空)'} → ${change.to || '(空)'}\n`;
    }

    wx.showModal({
      title: '变更详情',
      content: content.trim() || '无变更',
      showCancel: item.changed_fields._rollback ? false : true,
      confirmText: item.changed_fields._rollback ? '知道了' : '回滚到此版本',
      success: (res) => {
        if (res.confirm && !item.changed_fields._rollback) {
          this.rollback(item.id);
        }
      }
    });
  },

  async rollback(historyId) {
    try {
      const res = await api.rollbackProfile(historyId);
      if (res.code === 200) {
        wx.showToast({ title: '回滚成功', icon: 'success' });
        this.loadHistory();
      } else {
        wx.showToast({ title: res.message || '回滚失败', icon: 'none' });
      }
    } catch (error) {
      wx.showToast({ title: '回滚失败', icon: 'none' });
    }
  }
});
