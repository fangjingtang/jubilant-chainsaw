// 小程序只访问后端，MySQL 凭据仅保留在 server/.env。
// 调试时可将 apiBaseUrl 写入 storage，以覆盖默认地址；生产环境应替换为 HTTPS 域名。
const DEFAULT_API_BASE_URL = 'http://localhost:3000/api';
const API_BASE_URL = DEFAULT_API_BASE_URL;
const IMAGE_BASE_URL = DEFAULT_API_BASE_URL.replace(/\/api\/?$/, '');

const getApiBaseUrl = () => {
  if (typeof wx !== 'undefined' && typeof wx.getStorageSync === 'function') {
    const configured = wx.getStorageSync('apiBaseUrl');
    if (typeof configured === 'string' && /^https?:\/\//i.test(configured)) return configured.replace(/\/$/, '');
  }
  return DEFAULT_API_BASE_URL;
};

const setApiBaseUrl = (url) => {
  if (typeof wx === 'undefined' || typeof wx.setStorageSync !== 'function') return;
  if (!/^https?:\/\//i.test(String(url || ''))) throw new Error('API 地址必须使用 http 或 https');
  wx.setStorageSync('apiBaseUrl', String(url).replace(/\/$/, ''));
};

const getToken = () => wx.getStorageSync('token');
const authHeader = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const request = (url, method = 'GET', data = {}, header = {}) => new Promise((resolve, reject) => {
  const fullUrl = `${getApiBaseUrl()}${url}`;
  wx.request({
    url: fullUrl,
    method,
    data,
    header: { 'Content-Type': 'application/json', ...header },
    dataType: 'json',
    success: (res) => {
      let body = res.data || {};
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch (error) {
          const parseError = new Error(`本地服务响应格式错误(${res.statusCode})`);
          parseError.code = res.statusCode;
          parseError.data = res.data;
          reject(parseError);
          return;
        }
      }
      if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 200) {
        resolve(body);
        return;
      }
      const error = new Error(body.message || (res.statusCode === 200 ? '本地服务返回了无效数据' : `请求失败(${res.statusCode})`));
      error.code = body.code || res.statusCode;
      error.data = body;
      reject(error);
    },
    fail: (err) => {
      const error = new Error(err.errMsg || '无法连接服务，请确认后端已启动且 API 地址配置正确');
      error.errMsg = err.errMsg;
      reject(error);
    }
  });
});

const imageValues = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap(imageValues);
  if (typeof value === 'object') return [value];
  return String(value).split(',').map(item => item.trim()).filter(Boolean);
};

const getImageValues = (item) => {
  if (!item) return [];
  const sources = [item.images, item.image_url, item.coverImage, item.productImagePath, item.imagePath];
  for (const source of sources) {
    const values = imageValues(source);
    if (values.length) return values;
  }
  return [];
};

const resolveImageUrl = (value, variant = 'detail') => {
  if (value && typeof value === 'object') {
    value = variant === 'thumb'
      ? (value.thumbnailUrl || value.thumbUrl || value.url || value.imagePath)
      : (value.url || value.detailUrl || value.imagePath || value.thumbnailUrl);
  }
  if (!value) return '/images/default-goods.png';
  value = String(value);
  if (value.startsWith('cloud://')) return value;
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return variant === 'thumb'
      ? value.replace(/(\/uploads\/)([^/?#]+)\.webp(?=$|[?#])/i, '$1$2-thumb.webp')
      : value;
  }
  // 本地打包资源（如 /images/default-goods.png）由小程序自身提供，不挂到后端
  if (value.startsWith('/images/')) return value;
  const imageBaseUrl = getApiBaseUrl().replace(/\/api\/?$/, '');
  const resolved = `${imageBaseUrl}${value.startsWith('/') ? '' : '/'}${value}`;
  return variant === 'thumb'
    ? resolved.replace(/(\/uploads\/)([^/?#]+)\.webp(?=$|[?#])/i, '$1$2-thumb.webp')
    : resolved;
};

const normalizeImages = (item, variant = 'thumb') => {
  const images = getImageValues(item).map(image => resolveImageUrl(image, variant));
  return images.length ? images : ['/images/default-goods.png'];
};

const normalizeProduct = (item = {}, variant = 'thumb') => {
  const { image_url, coverImage, productImagePath, imagePath, ...rest } = item;
  return {
    ...rest,
    id: item.id || item.productId || item._id,
    title: item.title || item.product_name || item.productTitle || '未命名商品',
    images: normalizeImages(item, variant),
    sellerName: item.sellerName || item.sellerNickname || item.seller_name || '校园卖家',
    sellerAvatar: item.sellerAvatar || item.seller_avatar || item.avatar
      ? resolveImageUrl(item.sellerAvatar || item.seller_avatar || item.avatar, 'thumb')
      : '/images/default-avatar.png',
    categoryName: item.categoryName || item.category || '其他',
    originalPrice: item.originalPrice ?? item.original_price ?? '',
    publishTime: item.publishTime || item.createdAt || item.create_time || ''
  };
};

const ORDER_STATUS = Object.freeze({
  pending_contact: 'pending_contact',
  pending_delivery: 'pending_delivery',
  completed: 'completed',
  after_sale: 'after_sale',
  dispute: 'dispute',
  cancelled: 'cancelled'
});

const ORDER_STATUS_ALIASES = Object.freeze({
  0: ORDER_STATUS.pending_contact,
  1: ORDER_STATUS.completed,
  2: ORDER_STATUS.after_sale,
  3: ORDER_STATUS.cancelled,
  pending: ORDER_STATUS.pending_contact,
  pending_contact: ORDER_STATUS.pending_contact,
  delivering: ORDER_STATUS.pending_delivery,
  pending_delivery: ORDER_STATUS.pending_delivery,
  completed: ORDER_STATUS.completed,
  after_sale: ORDER_STATUS.after_sale,
  dispute: ORDER_STATUS.dispute,
  cancelled: ORDER_STATUS.cancelled
});

const ORDER_STATUS_LABELS = Object.freeze({
  pending_contact: '待沟通',
  pending_delivery: '待交付',
  completed: '已完成',
  after_sale: '售后',
  dispute: '争议',
  cancelled: '已取消'
});

const normalizeOrderStatus = (status) => ORDER_STATUS_ALIASES[status] || ORDER_STATUS.pending_contact;
const getOrderStatusText = (status) => ORDER_STATUS_LABELS[normalizeOrderStatus(status)] || '待沟通';
const getOrderStatusClass = (status) => `status-${normalizeOrderStatus(status).replace('_', '-')}`;

const normalizeOrder = (item = {}) => {
  const status = normalizeOrderStatus(item.status);
  return {
    ...item,
    id: item.id || item.orderId,
    orderNo: item.orderNo || item.order_no || '',
    productId: item.productId || item.product_id || item.goodsId || item.goods_id,
    goodsId: item.productId || item.product_id || item.goodsId || item.goods_id,
    title: item.title || item.productTitle || item.product_name || '',
    price: item.price ?? item.amount ?? 0,
    images: normalizeImages(item, 'thumb'),
    sellerName: item.sellerName || item.sellerNickname || item.seller_name || '校园卖家',
    status,
    statusLabel: getOrderStatusText(status),
    statusClass: getOrderStatusClass(status),
    createdAt: item.createdAt || item.created_at || '',
    deliveryAddress: item.deliveryAddress || item.delivery_address || item.tradeAddress || ''
  };
};

const normalizeProductResponse = (response, variant = 'thumb') => {
  const data = response.data || {};
  const list = data.list || data.items || [];
  const normalized = list.map(item => normalizeProduct(item, variant));
  return { ...response, data: { ...data, list: normalized, items: normalized } };
};

const normalizeOrderResponse = (response) => {
  const data = response.data || {};
  const list = data.list || data.items || [];
  const normalized = list.map(normalizeOrder);
  return { ...response, data: { ...data, list: normalized, items: normalized } };
};

const login = (username, password) => request('/auth/login', 'POST', { username, password });
const register = (data) => request('/auth/register', 'POST', {
  username: data.username,
  phone: data.phone || '',
  password: data.password,
  campus: data.campus,
  securityQuestion: data.securityQuestion,
  securityAnswer: data.securityAnswer
});
const getPasswordRecoveryQuestion = (account) => request(`/auth/password-reset/question?account=${encodeURIComponent(account)}`);
const resetPassword = (data) => request('/auth/password-reset', 'POST', {
  account: data.account,
  phone: data.phone,
  securityAnswer: data.securityAnswer,
  newPassword: data.newPassword
});
const getProfile = () => request('/auth/profile', 'GET', {}, authHeader());
const updateProfile = (data) => request('/auth/profile/update', 'POST', data, authHeader());

const getGoodsList = (params = {}) => {
  const { category, keyword, page = 1, pageSize = 10 } = params;
  let url = `/goods/list?page=${page}&pageSize=${pageSize}`;
  if (keyword) url += `&keyword=${encodeURIComponent(keyword)}`;
  if (category) url += `&category=${encodeURIComponent(category)}`;
  return request(url).then(response => normalizeProductResponse(response, 'thumb'));
};
const getGoodsDetail = (id) => request(`/goods/detail/${id}`).then(response => ({
  ...response,
  data: normalizeProduct(response.data || {}, 'detail')
}));
const publishGoods = (data) => request('/goods/publish', 'POST', {
  title: data.title,
  category: data.category,
  price: data.price,
  originalPrice: data.originalPrice || '',
  images: data.imageUrls || data.images || [],
  description: data.description || '',
  tags: data.tags || [],
  campus: data.campus || '',
  location: data.location || (data.tradeAddress ? { name: data.tradeAddress } : null)
}, authHeader());
const getMyGoods = () => request('/goods/my', 'GET', {}, authHeader()).then(response => normalizeProductResponse(response, 'thumb'));
const deleteGoods = (id) => request(`/goods/delete/${id}`, 'DELETE', {}, authHeader());
const getGoodsEditInfo = (id) => request(`/goods/edit/${id}`, 'GET', {}, authHeader()).then(response => ({
  ...response,
  data: normalizeProduct(response.data || {}, 'detail')
}));
const editGoods = (id, data) => request(`/goods/edit/${id}`, 'PUT', {
  ...data,
  images: data.imageUrls || data.images || []
}, authHeader());

const addFavorite = (goodsId) => request('/favorites/add', 'POST', { goodsId }, authHeader());
const removeFavorite = (goodsId) => request('/favorites/remove', 'POST', { goodsId }, authHeader());
const getFavorites = () => request('/favorites/list', 'GET', {}, authHeader()).then(response => normalizeProductResponse(response, 'thumb'));

// 兼容旧页面调用，统一使用登录后的官方消息收件箱。
const getNotifications = () => getOfficialMessages();
const getNotificationDetail = (id) => getOfficialMessageDetail(id);

const getNotificationSubscription = () => request('/notifications/subscription', 'GET', {}, authHeader());
const updateNotificationSubscription = (enabled) => request('/notifications/subscription', 'PUT', { enabled }, authHeader());
const getOfficialMessages = (params = {}) => {
  const { page = 1, pageSize = 20 } = params;
  return request(`/notifications/inbox?page=${page}&pageSize=${pageSize}`, 'GET', {}, authHeader());
};
const getOfficialMessageUnreadCount = () => request('/notifications/unread-count', 'GET', {}, authHeader());
const getOfficialMessageDetail = (id) => request(`/notifications/detail/${id}`, 'GET', {}, authHeader());

const uploadImage = (filePath) => new Promise((resolve, reject) => {
  if (!filePath) {
    const error = new Error('图片路径为空，请重新选择图片');
    error.code = 'INVALID_FILE_PATH';
    reject(error);
    return;
  }

  wx.uploadFile({
    url: `${getApiBaseUrl()}/upload`,
    filePath,
    name: 'file',
    header: authHeader(),
    success: (res) => {
      let body;
      try {
        body = typeof res.data === 'string' ? JSON.parse(res.data || '{}') : (res.data || {});
      } catch (error) {
        const parseError = new Error(`图片上传响应格式错误(${res.statusCode || '未知状态'})`);
        parseError.code = res.statusCode || 'INVALID_RESPONSE';
        parseError.statusCode = res.statusCode;
        parseError.data = res.data;
        reject(parseError);
        return;
      }

      if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 200) {
        resolve(body);
        return;
      }

      const uploadError = new Error(body.message || `图片上传失败(${res.statusCode || '未知状态'})`);
      uploadError.code = body.code || res.statusCode;
      uploadError.statusCode = res.statusCode;
      uploadError.data = body;
      reject(uploadError);
    },
    fail: (err) => {
      const uploadError = new Error(err.errMsg || '无法连接图片上传服务');
      uploadError.code = 'UPLOAD_REQUEST_FAILED';
      uploadError.errMsg = err.errMsg;
      reject(uploadError);
    }
  });
});
const uploadFile = uploadImage;

const createOrder = (data) => request('/orders/create', 'POST', {
  goodsId: data.goodsId || data.productId,
  deliveryAddress: data.deliveryAddress || '',
  deliveryPhone: data.deliveryPhone || '',
  deliveryName: data.deliveryName || '',
  remark: data.remark || ''
}, authHeader());
const getOrders = (status = '') => request(`/orders/list${status ? `?status=${encodeURIComponent(normalizeOrderStatus(status))}` : ''}`, 'GET', {}, authHeader()).then(normalizeOrderResponse);
const getOrderDetail = (id) => request(`/orders/detail/${id}`, 'GET', {}, authHeader()).then(response => ({
  ...response,
  data: normalizeOrder(response.data || {})
}));
const cancelOrder = (id) => request(`/orders/cancel/${id}`, 'POST', {}, authHeader());
const confirmReceipt = (id) => request(`/orders/confirm/${id}`, 'POST', {}, authHeader());
const updateOrderStatus = (id, status) => request(`/orders/${id}/status`, 'PATCH', { status }, authHeader());

const aiChat = (message, messages = []) => request('/ai/chat', 'POST', { message, messages }, authHeader());
const checkAiStatus = () => request('/ai/status');
const aiRecommend = (userId, limit = 6) => request('/ai/recommend', 'POST', { userId, limit }, authHeader());
const aiPriceAnalysis = (goodsId) => request('/ai/price-analysis', 'POST', { goodsId });
const aiSearch = (query, userId) => request('/ai/search', 'POST', { query, userId }).then(response => {
  const data = response.data || {};
  const list = (data.list || data.items || []).map(item => normalizeProduct(item, 'thumb'));
  return { ...response, data: { ...data, list, items: list } };
});
const aiOptimizeDescription = (data) => request('/ai/optimize-description', 'POST', data);
const aiRecognizeGoods = (filePath) => new Promise((resolve, reject) => {
  wx.uploadFile({
    url: `${getApiBaseUrl()}/ai/recognize-goods`, filePath, name: 'image', header: authHeader(),
    success: (res) => {
      try { resolve(JSON.parse(res.data || '{}')); } catch (error) { reject(new Error('AI 识别响应格式错误')); }
    },
    fail: (err) => reject(new Error(err.errMsg || 'AI 识别失败'))
  });
});

const getAdminUsers = (params = {}) => {
  const { page = 1, limit = 20, search = '' } = params;
  return request(`/admin/users?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ''}`, 'GET', {}, authHeader());
};
const getAdminGoods = (params = {}) => {
  const { page = 1, limit = 20, search = '', status = '' } = params;
  return request(`/admin/goods?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ''}${status ? `&status=${encodeURIComponent(status)}` : ''}`, 'GET', {}, authHeader()).then(response => normalizeProductResponse(response, 'thumb'));
};
const getAdminGoodsDetail = (id) => request(`/admin/goods/${id}`, 'GET', {}, authHeader()).then(response => ({
  ...response,
  data: normalizeProduct(response.data || {}, 'detail')
}));
const getAdminStats = () => request('/admin/stats', 'GET', {}, authHeader());
const deleteAdminUser = (id) => request(`/admin/users/${id}`, 'DELETE', {}, authHeader());
const deleteAdminGoods = (id) => request(`/admin/goods/${id}`, 'DELETE', {}, authHeader());

const getAdminNotifications = (params = {}) => {
  const { page = 1, limit = 20, status = '' } = params;
  return request(`/admin/notifications?page=${page}&limit=${limit}${status ? `&status=${encodeURIComponent(status)}` : ''}`, 'GET', {}, authHeader());
};
const publishAdminNotification = (data) => request('/admin/notifications', 'POST', {
  title: data.title,
  content: data.content,
  isImportant: Boolean(data.isImportant)
}, authHeader());
const withdrawAdminNotification = (id) => request(`/admin/notifications/${id}/withdraw`, 'PUT', {}, authHeader());

const getCategories = () => Promise.resolve({ code: 200, data: [] });
const createReport = (data) => request('/reports', 'POST', data, authHeader());
const getProfileHistory = () => request('/auth/profile/history', 'GET', {}, authHeader());
const rollbackProfile = (historyId) => request('/auth/profile/rollback', 'POST', { historyId }, authHeader());

module.exports = {
  API_BASE_URL, IMAGE_BASE_URL, getApiBaseUrl, setApiBaseUrl, resolveImageUrl, normalizeImages, normalizeProduct, normalizeOrder,
  normalizeOrderStatus, getOrderStatusText, getOrderStatusClass,
  login, register, getPasswordRecoveryQuestion, resetPassword, getProfile, updateProfile,
  aiChat, checkAiStatus, aiRecommend, aiPriceAnalysis, aiSearch, aiOptimizeDescription, aiRecognizeGoods,
  getGoodsList, getGoodsDetail, publishGoods, getMyGoods, deleteGoods, getGoodsEditInfo, editGoods,
  addFavorite, removeFavorite, getFavorites,
  getNotifications, getNotificationDetail,
  getNotificationSubscription, updateNotificationSubscription, getOfficialMessages, getOfficialMessageUnreadCount, getOfficialMessageDetail,
  uploadImage, uploadFile,
  createOrder, getOrders, getOrderDetail, cancelOrder, confirmReceipt, updateOrderStatus,
  getAdminUsers, getAdminGoods, getAdminGoodsDetail, getAdminStats, deleteAdminUser, deleteAdminGoods,
  getAdminNotifications, publishAdminNotification, withdrawAdminNotification,
  getCategories, createReport, getProfileHistory, rollbackProfile
};
