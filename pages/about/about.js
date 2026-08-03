// 关于平台
Page({
  data: {
    version: '1.0.0',
    appName: '闲鱼校园'
  },

  copyContact() {
    wx.setClipboardData({
      data: 'campus-service@example.com',
      success: () => wx.showToast({ title: '已复制邮箱', icon: 'none' })
    });
  }
});
