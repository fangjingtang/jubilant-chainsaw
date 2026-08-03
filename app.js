App({
  onLaunch() {
    console.log('小程序启动')

    // 初始化云开发（带错误处理）
    this.initCloudDevelopment()

    // 检查登录状态
    this.checkLoginStatus()
  },

  // 云开发初始化方法
  initCloudDevelopment() {
    try {
      if (wx.cloud) {
        wx.cloud.init({
          env: 'cloud1-d8gm9vw5dff9e9082',
          traceUser: true
        })
        console.log('✅ 云开发初始化成功')
        this.globalData.cloudInitialized = true
      } else {
        console.warn('⚠️ 当前环境不支持微信云开发')
        this.globalData.cloudInitialized = false
      }
    } catch (error) {
      console.error('❌ 云开发初始化失败:', error)
      this.globalData.cloudInitialized = false

      // 显示友好的错误提示
      wx.showModal({
        title: '云服务初始化失败',
        content: '部分功能可能无法正常使用，请检查网络连接或稍后重试',
        showCancel: false
      })
    }
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token')
    const userInfo = wx.getStorageSync('userInfo')
    if (token && userInfo) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
    }
  },

  globalData: {
    userInfo: null,
    token: null,
    cloudEnv: 'cloud1-d8gm9vw5dff9e9082',
    cloudInitialized: false,
    lastCloudError: null
  }
})
