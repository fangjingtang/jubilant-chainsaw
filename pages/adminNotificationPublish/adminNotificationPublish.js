const api = require('../../utils/api.js');

Page({
  data: { title: '', content: '', isImportant: false, submitting: false },

  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onContentInput(e) { this.setData({ content: e.detail.value }); },
  onImportantChange(e) { this.setData({ isImportant: Boolean(e.detail.value) }); },

  publish() {
    const title = this.data.title.trim();
    const content = this.data.content.trim();
    if (!title) return wx.showToast({ title: '请输入消息标题', icon: 'none' });
    if (!content) return wx.showToast({ title: '请输入消息正文', icon: 'none' });
    wx.showModal({
      title: '确认发布',
      content: '消息将发送到当前已订阅官方消息的用户收件箱。',
      confirmColor: '#ff8124',
      success: ({ confirm }) => { if (confirm) this.submit(title, content); }
    });
  },

  async submit(title, content) {
    if (this.data.submitting) return;
    this.setData({ submitting: true });
    try {
      await api.publishAdminNotification({ title, content, isImportant: this.data.isImportant });
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 700);
    } catch (error) {
      wx.showToast({ title: error.message || '发布失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
