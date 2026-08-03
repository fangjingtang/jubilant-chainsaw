const CACHE_KEYS = {
  USER_INFO: 'cache_user_info',
  USER_STATS: 'cache_user_stats',
  GOODS_LIST: 'cache_goods_list',
  FAVORITES: 'cache_favorites'
};

const DEFAULT_EXPIRE_TIME = 30 * 60 * 1000;

function setCache(key, data, expireTime = DEFAULT_EXPIRE_TIME) {
  try {
    const cacheData = {
      data: data,
      timestamp: Date.now(),
      expireTime: expireTime
    };
    wx.setStorageSync(key, cacheData);
    return true;
  } catch (error) {
    console.error('设置缓存失败:', error);
    return false;
  }
}

function getCache(key) {
  try {
    const cacheData = wx.getStorageSync(key);
    if (!cacheData) return null;
    
    if (!cacheData.timestamp || !cacheData.expireTime) {
      return cacheData;
    }
    
    const now = Date.now();
    const isExpired = (now - cacheData.timestamp) > cacheData.expireTime;
    
    if (isExpired) {
      console.log(`缓存已过期: ${key}`);
      return null;
    }
    
    return cacheData.data;
  } catch (error) {
    console.error('获取缓存失败:', error);
    return null;
  }
}

function getCacheWithMeta(key) {
  try {
    const cacheData = wx.getStorageSync(key);
    if (!cacheData) return null;
    
    return {
      data: cacheData.data,
      timestamp: cacheData.timestamp,
      isExpired: cacheData.timestamp && cacheData.expireTime 
        ? (Date.now() - cacheData.timestamp) > cacheData.expireTime 
        : false
    };
  } catch (error) {
    console.error('获取缓存元数据失败:', error);
    return null;
  }
}

function clearCache(key) {
  try {
    if (key) {
      wx.removeStorageSync(key);
    } else {
      Object.values(CACHE_KEYS).forEach(k => {
        wx.removeStorageSync(k);
      });
    }
    return true;
  } catch (error) {
    console.error('清除缓存失败:', error);
    return false;
  }
}

function isCacheValid(key) {
  try {
    const cacheData = wx.getStorageSync(key);
    if (!cacheData || !cacheData.timestamp || !cacheData.expireTime) {
      return false;
    }
    return (Date.now() - cacheData.timestamp) <= cacheData.expireTime;
  } catch (error) {
    return false;
  }
}

function checkNetwork() {
  return new Promise((resolve) => {
    wx.getNetworkType({
      success: (res) => {
        resolve({
          isConnected: res.networkType !== 'none',
          networkType: res.networkType
        });
      },
      fail: () => {
        resolve({
          isConnected: false,
          networkType: 'none'
        });
      }
    });
  });
}

function getCacheSize() {
  try {
    let totalSize = 0;
    Object.values(CACHE_KEYS).forEach(key => {
      const data = wx.getStorageSync(key);
      if (data) {
        totalSize += JSON.stringify(data).length;
      }
    });
    return {
      size: totalSize,
      sizeKB: (totalSize / 1024).toFixed(2),
      sizeMB: (totalSize / 1024 / 1024).toFixed(4)
    };
  } catch (error) {
    return { size: 0, sizeKB: '0', sizeMB: '0' };
  }
}

// 清除过期缓存
function clearExpired() {
  try {
    let clearedCount = 0;
    const now = Date.now();
    const res = wx.getStorageInfoSync();
    const keys = res.keys || [];

    keys.forEach(key => {
      try {
        const cacheData = wx.getStorageSync(key);
        if (cacheData && cacheData.timestamp && cacheData.expireTime) {
          if ((now - cacheData.timestamp) > cacheData.expireTime) {
            wx.removeStorageSync(key);
            clearedCount++;
          }
        }
      } catch (e) {}
    });

    console.log(`清除了 ${clearedCount} 个过期缓存`);
    return clearedCount;
  } catch (error) {
    console.error('清除过期缓存失败:', error);
    return 0;
  }
}

module.exports = {
  CACHE_KEYS,
  setCache,
  getCache,
  getCacheWithMeta,
  clearCache,
  clearExpired,
  isCacheValid,
  checkNetwork,
  getCacheSize
};
