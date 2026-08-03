// pages/importData/importData.js
const api = require('../../utils/api.js')
const cloudDataImporter = require('../../utils/cloudDataImporter.js')

Page({
  data: {
    importStatus: '等待开始',
    progress: 0,
    logs: []
  },

  onLoad() {
    console.log('数据导入页面加载')
    this.addLog('数据导入页面已加载')
  },

  // 添加日志
  addLog(message) {
    const logs = this.data.logs
    logs.push(`${new Date().toLocaleTimeString()}: ${message}`)
    this.setData({
      logs: logs.slice(-10) // 只保留最近10条日志
    })
  },

  // 开始导入数据
  async startImport() {
    this.setData({
      importStatus: '正在初始化...',
      progress: 10
    })
    this.addLog('开始数据导入流程')

    try {
      // 1. 检查云环境
      this.setData({
        importStatus: '检查云环境...',
        progress: 20
      })
      this.addLog('检查云开发环境')

      if (!wx.cloud) {
        throw new Error('微信云开发环境不可用')
      }

      // 2. 初始化集合
      this.setData({
        importStatus: '初始化数据库集合...',
        progress: 40
      })
      this.addLog('开始初始化数据库集合')

      const initResult = await cloudDataImporter.initializeCollections()
      if (initResult.code !== 200) {
        throw new Error(initResult.message)
      }
      this.addLog('数据库集合初始化成功')

      // 3. 导入用户数据
      this.setData({
        importStatus: '导入用户数据...',
        progress: 60
      })
      this.addLog('开始导入用户数据')

      const usersData = require('../../wechat_cloud_data/users.json')
      const importResult = await cloudDataImporter.importUsers(usersData)
      if (importResult.code !== 200) {
        throw new Error(importResult.message)
      }
      this.addLog(`用户数据导入成功: ${importResult.message}`)

      // 4. 导入商品数据
      this.setData({
        importStatus: '导入商品数据...',
        progress: 80
      })
      this.addLog('开始导入商品数据')

      const goodsData = require('../../wechat_cloud_data/goods.json')
      const goodsResult = await cloudDataImporter.importGoods(goodsData)
      if (goodsResult.code !== 200) {
        throw new Error(goodsResult.message)
      }
      this.addLog(`商品数据导入成功: ${goodsResult.message}`)

      // 5. 完成
      this.setData({
        importStatus: '数据导入完成！',
        progress: 100
      })
      this.addLog('所有数据导入完成')

      wx.showToast({
        title: '数据导入成功',
        icon: 'success',
        duration: 2000
      })

    } catch (error) {
      console.error('数据导入失败:', error)
      this.setData({
        importStatus: `导入失败: ${error.message}`,
        progress: 0
      })
      this.addLog(`导入失败: ${error.message}`)

      wx.showToast({
        title: '导入失败',
        icon: 'error',
        duration: 2000
      })
    }
  },

  // 测试数据库连接
  async testConnection() {
    this.addLog('开始测试数据库连接')

    try {
      const result = await api.checkAiStatus()
      this.addLog(`连接测试结果: ${result.message}`)

      if (result.code === 200) {
        this.addLog(`用户集合存在，包含 ${result.data.userCount} 条记录`)
      }

      wx.showToast({
        title: '连接测试完成',
        icon: 'success',
        duration: 2000
      })
    } catch (error) {
      this.addLog(`连接测试失败: ${error.message}`)

      wx.showToast({
        title: '连接测试失败',
        icon: 'error',
        duration: 2000
      })
    }
  },

  // 清空日志
  clearLogs() {
    this.setData({
      logs: []
    })
  }
})