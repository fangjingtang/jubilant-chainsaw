// 云服务状态检查工具
class CloudStatus {
  constructor() {
    this.status = {
      initialized: false,
      environment: null,
      collections: {},
      lastCheck: null,
      errors: []
    }
  }

  // 检查云开发环境状态
  async checkCloudEnvironment() {
    try {
      if (!wx.cloud) {
        throw new Error('微信云开发环境不可用')
      }

      // 检查云环境是否初始化
      const env = wx.cloud.DYNAMIC_CURRENT_ENV || 'cloud1-d8gm9vw5dff9e9082'
      
      // 尝试连接数据库
      const db = wx.cloud.database({
        env: env
      })

      // 检查用户集合是否存在
      const usersRes = await db.collection('users').count()
      
      this.status = {
        initialized: true,
        environment: env,
        collections: {
          users: usersRes.total > 0 ? '正常' : '空集合',
          goods: '待检查',
          orders: '待检查',
          favorites: '待检查'
        },
        lastCheck: new Date().toISOString(),
        errors: []
      }

      return {
        code: 200,
        data: this.status,
        message: '云服务状态正常'
      }

    } catch (error) {
      this.status.errors.push({
        time: new Date().toISOString(),
        message: error.message,
        type: 'environment_error'
      })

      return {
        code: 500,
        data: this.status,
        message: `云服务检查失败: ${error.message}`
      }
    }
  }

  // 检查特定集合状态
  async checkCollection(collectionName) {
    try {
      const db = wx.cloud.database()
      const res = await db.collection(collectionName).count()
      
      return {
        code: 200,
        data: {
          collection: collectionName,
          count: res.total,
          status: res.total > 0 ? '正常' : '空集合'
        },
        message: `${collectionName}集合检查完成`
      }
    } catch (error) {
      return {
        code: 500,
        data: {
          collection: collectionName,
          status: '错误'
        },
        message: `${collectionName}集合检查失败: ${error.message}`
      }
    }
  }

  // 获取状态报告
  getStatusReport() {
    return {
      summary: {
        initialized: this.status.initialized,
        environment: this.status.environment,
        lastCheck: this.status.lastCheck,
        errorCount: this.status.errors.length
      },
      details: this.status,
      recommendations: this.getRecommendations()
    }
  }

  // 获取修复建议
  getRecommendations() {
    const recommendations = []

    if (!this.status.initialized) {
      recommendations.push({
        level: 'critical',
        message: '云开发环境未初始化',
        action: '检查微信开发者工具中的云开发配置'
      })
    }

    if (this.status.errors.length > 0) {
      recommendations.push({
        level: 'warning',
        message: '检测到云服务错误',
        action: '查看错误详情并联系微信云开发客服'
      })
    }

    if (this.status.collections.users === '空集合') {
      recommendations.push({
        level: 'info',
        message: '用户集合为空',
        action: '导入用户数据到云数据库'
      })
    }

    return recommendations
  }

  // 重置状态
  reset() {
    this.status = {
      initialized: false,
      environment: null,
      collections: {},
      lastCheck: null,
      errors: []
    }
  }
}

// 创建全局实例
const cloudStatus = new CloudStatus()

// 导出工具函数
module.exports = {
  // 检查云服务状态
  async checkStatus() {
    return await cloudStatus.checkCloudEnvironment()
  },

  // 检查特定集合
  async checkCollection(collectionName) {
    return await cloudStatus.checkCollection(collectionName)
  },

  // 获取状态报告
  getReport() {
    return cloudStatus.getStatusReport()
  },

  // 重置状态
  reset() {
    cloudStatus.reset()
  },

  // 获取实例
  getInstance() {
    return cloudStatus
  }
}