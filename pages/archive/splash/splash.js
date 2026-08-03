Page({
  onLoad() {
    this.splash();
  },

  splash() {
    setTimeout(() => {
      wx.navigateTo({
        url: '/pages/login/login'
      })
    }, 2000);
  }
})