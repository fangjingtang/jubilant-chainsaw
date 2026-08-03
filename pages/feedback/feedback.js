// 意见反馈 - 本地存储实现
const STORAGE_KEY = 'feedbackList';

Page({
  data: {
    types: ['功能建议', '体验问题', '商品/交易问题', '其他'],
    typeIndex: 0,
    content: '',
    contact: '',
    maxLength: 200
  },

  onTypeChange(e) {
    this.setData({ typeIndex: Number(e.detail.value) });
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  onContactInput(e) {
    this.setData({ contact: e.detail.value });
  },

  onSubmit() {
    const content = this.data.content.trim();
    if (content.length < 5) {
      wx.showToast({ title: '请至少输入5个字', icon: 'none' });
      return;
    }

    const list = wx.getStorageSync(STORAGE_KEY) || [];
    list.unshift({
      id: `fb_${Date.now()}`,
      type: this.data.types[this.data.typeIndex],
      content,
      contact: this.data.contact.trim(),
      createdAt: new Date().toLocaleString()
    });
    wx.setStorageSync(STORAGE_KEY, list);

    wx.showToast({ title: '感谢反馈', icon: 'success' });
    this.setData({ content: '', contact: '' });
    setTimeout(() => wx.navigateBack(), 1200);
  }
});
