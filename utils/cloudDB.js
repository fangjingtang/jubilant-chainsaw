// 微信云数据库工具
const db = wx.cloud.database({
    env: 'cloud1-d8gm9vw5dff9e9082'
});

// 用户认证相关
const auth = {
    // 登录（带重试机制）
    async login(username, password, maxRetries = 3) {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`登录尝试第 ${attempt} 次...`);

                // 检查云环境是否初始化
                if (!wx.cloud) {
                    throw new Error('微信云开发环境未初始化');
                }

                console.log('登录查询开始:', { username, password, passwordType: typeof password });

                // 首先尝试查询所有用户，检查用户数据是否存在
                const allUsersRes = await db.collection('users').get();
                console.log('数据库中的所有用户:', allUsersRes.data);

                // 直接在内存中查找匹配的用户，避免类型问题
                let matchedUser = null;
                for (const user of allUsersRes.data) {
                    console.log('检查用户:', user.username, '密码:', user.password, '类型:', typeof user.password, 'isAdmin:', user.isAdmin);

                    // 尝试多种匹配方式
                    if (user.username === username) {
                        console.log('用户名匹配成功，开始密码验证');

                        // 直接匹配
                        if (user.password === password) {
                            matchedUser = user;
                            console.log('直接匹配成功');
                            break;
                        }

                        // 字符串转数字匹配
                        if (typeof user.password === 'number' && typeof password === 'string') {
                            const numPassword = Number(password);
                            if (!isNaN(numPassword) && user.password === numPassword) {
                                matchedUser = user;
                                console.log('字符串转数字匹配成功');
                                break;
                            }
                        }

                        // 数字转字符串匹配
                        if (typeof user.password === 'string' && typeof password === 'number') {
                            if (user.password === String(password)) {
                                matchedUser = user;
                                console.log('数字转字符串匹配成功');
                                break;
                            }
                        }

                        // 字符串转字符串匹配（处理前后空格等）
                        if (typeof user.password === 'string' && typeof password === 'string') {
                            if (user.password.trim() === password.trim()) {
                                matchedUser = user;
                                console.log('字符串trim匹配成功');
                                break;
                            }
                        }

                        // 如果以上都不匹配，输出详细信息
                        console.log('密码不匹配 - 用户密码:', user.password, '输入密码:', password);
                    }
                }

                // 如果找到匹配用户，创建模拟的查询结果
                let res;
                if (matchedUser) {
                    console.log('找到匹配用户:', matchedUser);
                    res = { data: [matchedUser] };
                } else {
                    console.log('没有找到匹配用户');
                    res = { data: [] };
                }

                if (res.data.length === 0) {
                    console.log('所有查询都失败，用户或密码错误');
                    throw new Error('用户名或密码错误');
                }

                console.log('登录查询成功，找到用户:', res.data[0]);

                const user = res.data[0];

                // 添加 isAdmin 字段（如果不存在）
                if (user.isAdmin === undefined) {
                    user.isAdmin = false;
                }

                // 存储用户信息到本地
                wx.setStorageSync('userInfo', user);
                wx.setStorageSync('token', user._id);

                console.log('登录成功，用户信息:', user);
                return {
                    code: 200,
                    data: user,
                    message: '登录成功'
                };

            } catch (error) {
                console.error(`登录尝试 ${attempt} 失败:`, error);

                // 如果是最后一次尝试，返回错误
                if (attempt === maxRetries) {
                    // 根据错误类型提供更具体的错误信息
                    let errorMessage = error.message || '登录失败';

                    if (error.message.includes('cloud environment not found')) {
                        errorMessage = '云环境配置错误，请检查云环境ID';
                    } else if (error.message.includes('network')) {
                        errorMessage = '网络连接失败，请检查网络设置';
                    } else if (error.message.includes('permission')) {
                        errorMessage = '权限不足，无法访问云数据库';
                    }

                    return {
                        code: 500,
                        message: errorMessage
                    };
                }

                // 等待一段时间后重试
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        }
    },

    // 注册
    async register(username, phone, password, campus) {
        try {
            // 检查用户名是否已存在
            const usernameCheck = await db.collection('users').where({
                username: username
            }).get();

            if (usernameCheck.data.length > 0) {
                throw new Error('用户名已存在');
            }

            // 检查手机号是否已存在
            const phoneCheck = await db.collection('users').where({
                phone: phone
            }).get();

            if (phoneCheck.data.length > 0) {
                throw new Error('手机号已存在');
            }

            // 创建新用户
            const newUser = {
                username,
                phone,
                password,
                campus: campus || '主校区',
                avatar: '',
                isAdmin: false, // 默认不是管理员
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const res = await db.collection('users').add({
                data: newUser
            });

            return {
                code: 200,
                data: { _id: res._id, ...newUser },
                message: '注册成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '注册失败'
            };
        }
    },

    // 创建管理员用户（仅用于初始化）
    async createAdminUser() {
        try {
            // 检查管理员是否已存在
            const adminCheck = await db.collection('users').where({
                username: 'admin'
            }).get();

            if (adminCheck.data.length > 0) {
                return {
                    code: 200,
                    message: '管理员用户已存在',
                    data: adminCheck.data[0]
                };
            }

            const bootstrapPassword = wx.getStorageSync('bootstrapAdminPassword');
            if (!bootstrapPassword) {
                return {
                    code: 400,
                    message: '请通过后端管理接口创建管理员用户'
                };
            }

            // 创建管理员用户
            const adminUser = {
                username: 'admin',
                phone: '13800000000',
                password: bootstrapPassword,
                campus: '滁州学院会峰校区',
                avatar: '',
                isAdmin: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const res = await db.collection('users').add({
                data: adminUser
            });

            return {
                code: 200,
                data: { _id: res._id, ...adminUser },
                message: '管理员用户创建成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '创建管理员用户失败'
            };
        }
    },

    // 获取用户信息
    async getProfile() {
        try {
            const token = wx.getStorageSync('token');
            if (!token) {
                throw new Error('未登录');
            }

            const res = await db.collection('users').doc(token).get();

            return {
                code: 200,
                data: res.data,
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取用户信息失败'
            };
        }
    },

    // 查询管理员用户
    async getAdminUser() {
        try {
            console.log('开始查询管理员用户...');

            const res = await db.collection('users').where({
                username: 'admin'
            }).get();

            console.log('管理员查询结果:', res);

            if (res.data.length > 0) {
                return {
                    code: 200,
                    data: res.data[0],
                    message: '找到管理员用户'
                };
            } else {
                return {
                    code: 404,
                    message: '未找到管理员用户'
                };
            }
        } catch (error) {
            console.error('查询管理员用户失败:', error);
            return {
                code: 500,
                message: error.message || '查询管理员用户失败'
            };
        }
    },

    // 检查用户是否是管理员
    async checkIsAdmin(userId) {
        try {
            const res = await db.collection('users').doc(userId).get();

            if (res.data) {
                return {
                    code: 200,
                    data: {
                        isAdmin: res.data.isAdmin || false
                    },
                    message: '查询成功'
                };
            } else {
                return {
                    code: 404,
                    message: '用户不存在'
                };
            }
        } catch (error) {
            console.error('检查管理员权限失败:', error);
            return {
                code: 500,
                message: error.message || '检查管理员权限失败'
            };
        }
    },

    // 获取所有用户列表（管理员功能）
    async getAllUsers() {
        try {
            console.log('开始获取所有用户...');

            const res = await db.collection('users')
                .orderBy('createdAt', 'desc')
                .get();

            console.log('用户列表查询结果:', res);

            return {
                code: 200,
                data: {
                    list: res.data,
                    total: res.data.length
                },
                message: '获取成功'
            };
        } catch (error) {
            console.error('获取用户列表失败:', error);
            return {
                code: 500,
                message: error.message || '获取用户列表失败'
            };
        }
    },

    // 获取用户统计数据（管理员功能）
    async getUserStats() {
        try {
            const res = await db.collection('users').get();
            const users = res.data;

            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

            const todayCount = users.filter(u => {
                const userDate = new Date(u.createdAt);
                return userDate >= today;
            }).length;

            const weekCount = users.filter(u => {
                const userDate = new Date(u.createdAt);
                return userDate >= weekAgo;
            }).length;

            return {
                code: 200,
                data: {
                    total: users.length,
                    today: todayCount,
                    thisWeek: weekCount
                },
                message: '获取成功'
            };
        } catch (error) {
            console.error('获取用户统计数据失败:', error);
            return {
                code: 500,
                message: error.message || '获取用户统计数据失败'
            };
        }
    },

    // 删除用户（管理员功能）
    async deleteUser(userId) {
        try {
            console.log('开始删除用户:', userId);

            // 检查是否是管理员自己
            const currentUser = wx.getStorageSync('userInfo');
            if (currentUser && currentUser._id === userId) {
                return {
                    code: 400,
                    message: '不能删除自己'
                };
            }

            // 检查是否是管理员用户
            const userRes = await db.collection('users').doc(userId).get();
            if (userRes.data && userRes.data.isAdmin) {
                return {
                    code: 400,
                    message: '不能删除管理员用户'
                };
            }

            // 删除用户
            await db.collection('users').doc(userId).remove();

            console.log('用户删除成功:', userId);

            return {
                code: 200,
                message: '用户删除成功'
            };
        } catch (error) {
            console.error('删除用户失败:', error);
            return {
                code: 500,
                message: error.message || '删除用户失败'
            };
        }
    }
};

// 商品相关
const goods = {
    // 获取商品列表
    async getGoodsList(params = {}) {
        try {
            let query = db.collection('goods').where({
                status: 'on_sale'
            });

            // 分类筛选
            if (params.category) {
                query = query.where({
                    category: params.category
                });
            }

            // 关键词搜索
            if (params.keyword) {
                query = query.where({
                    title: db.RegExp({
                        regexp: params.keyword,
                        options: 'i'
                    })
                });
            }

            const res = await query.orderBy('createdAt', 'desc').get();

            return {
                code: 200,
                data: {
                    list: res.data
                },
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取商品列表失败'
            };
        }
    },

    // 获取商品详情
    async getGoodsDetail(id) {
        try {
            const res = await db.collection('goods').doc(id).get();

            return {
                code: 200,
                data: res.data,
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取商品详情失败'
            };
        }
    },

    // 获取我的发布
    async getMyGoods() {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            const res = await db.collection('goods').where({
                sellerId: userInfo._id
            }).orderBy('createdAt', 'desc').get();

            return {
                code: 200,
                data: {
                    list: res.data
                },
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取我的发布失败'
            };
        }
    },

    // 发布商品
    async publishGoods(goodsData) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            const newGoods = {
                ...goodsData,
                sellerId: userInfo._id,
                sellerName: userInfo.username,
                sellerAvatar: userInfo.avatar || '',
                status: 'on_sale',
                views: 0,
                publishTime: new Date().toISOString().split('T')[0],
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const res = await db.collection('goods').add({
                data: newGoods
            });

            return {
                code: 200,
                data: { _id: res._id, ...newGoods },
                message: '发布成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '发布商品失败'
            };
        }
    },

    // 删除商品（管理员功能）
    async deleteGoods(goodsId) {
        try {
            console.log('开始删除商品:', goodsId);

            // 删除商品
            await db.collection('goods').doc(goodsId).remove();

            console.log('商品删除成功:', goodsId);

            return {
                code: 200,
                message: '商品删除成功'
            };
        } catch (error) {
            console.error('删除商品失败:', error);
            return {
                code: 500,
                message: error.message || '删除商品失败'
            };
        }
    }
};

// 收藏相关
const favorites = {
    // 获取我的收藏
    async getFavorites() {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            const res = await db.collection('favorites').where({
                userId: userInfo._id
            }).get();

            // 获取收藏的商品详情
            const goodsList = [];
            for (const fav of res.data) {
                const goodsRes = await db.collection('goods').doc(fav.goodsId).get();
                if (goodsRes.data) {
                    goodsList.push(goodsRes.data);
                }
            }

            return {
                code: 200,
                data: {
                    list: goodsList
                },
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取收藏列表失败'
            };
        }
    },

    // 添加收藏
    async addFavorite(goodsId) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            // 检查是否已收藏
            const checkRes = await db.collection('favorites').where({
                userId: userInfo._id,
                goodsId: goodsId
            }).get();

            if (checkRes.data.length > 0) {
                throw new Error('已收藏该商品');
            }

            await db.collection('favorites').add({
                data: {
                    userId: userInfo._id,
                    goodsId: goodsId,
                    createdAt: new Date()
                }
            });

            return {
                code: 200,
                message: '收藏成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '收藏失败'
            };
        }
    },

    // 取消收藏
    async removeFavorite(goodsId) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            const res = await db.collection('favorites').where({
                userId: userInfo._id,
                goodsId: goodsId
            }).get();

            if (res.data.length === 0) {
                throw new Error('未收藏该商品');
            }

            await db.collection('favorites').doc(res.data[0]._id).remove();

            return {
                code: 200,
                message: '取消收藏成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '取消收藏失败'
            };
        }
    }
};

// 订单相关
const orders = {
    // 获取我的订单
    async getMyOrders(status = '') {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            let query = db.collection('orders').where({
                buyerId: userInfo._id
            });

            if (status) {
                query = query.where({
                    status: status
                });
            }

            const res = await query.orderBy('createdAt', 'desc').get();

            return {
                code: 200,
                data: {
                    list: res.data
                },
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取订单列表失败'
            };
        }
    },

    // 创建订单
    async createOrder(orderData) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            const orderNo = 'ORD' + Date.now() + Math.random().toString(36).substr(2, 6);

            const newOrder = {
                ...orderData,
                orderNo,
                buyerId: userInfo._id,
                status: 'pending',
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const res = await db.collection('orders').add({
                data: newOrder
            });

            return {
                code: 200,
                data: { _id: res._id, ...newOrder },
                message: '创建订单成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '创建订单失败'
            };
        }
    },

    // 取消订单
    async cancelOrder(orderId) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            // 检查订单是否存在且属于当前用户
            const orderRes = await db.collection('orders').doc(orderId).get();
            if (!orderRes.data) {
                throw new Error('订单不存在');
            }

            if (orderRes.data.buyerId !== userInfo._id) {
                throw new Error('无权操作此订单');
            }

            // 更新订单状态为已取消
            await db.collection('orders').doc(orderId).update({
                data: {
                    status: 'cancelled',
                    updatedAt: new Date()
                }
            });

            return {
                code: 200,
                message: '订单已取消'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '取消订单失败'
            };
        }
    },

    // 确认收货
    async confirmReceipt(orderId) {
        try {
            const userInfo = wx.getStorageSync('userInfo');
            if (!userInfo) {
                throw new Error('未登录');
            }

            // 检查订单是否存在且属于当前用户
            const orderRes = await db.collection('orders').doc(orderId).get();
            if (!orderRes.data) {
                throw new Error('订单不存在');
            }

            if (orderRes.data.buyerId !== userInfo._id) {
                throw new Error('无权操作此订单');
            }

            // 更新订单状态为已完成
            await db.collection('orders').doc(orderId).update({
                data: {
                    status: 'completed',
                    updatedAt: new Date()
                }
            });

            return {
                code: 200,
                message: '已确认收货'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '确认收货失败'
            };
        }
    }
};

// 分类相关
const categories = {
    // 获取分类列表
    async getCategories() {
        try {
            const res = await db.collection('categories').orderBy('sort', 'asc').get();

            return {
                code: 200,
                data: {
                    list: res.data
                },
                message: '获取成功'
            };
        } catch (error) {
            return {
                code: 500,
                message: error.message || '获取分类列表失败'
            };
        }
    }
};

// 数据库连接测试
const utils = {
    // 测试数据库连接
    async testConnection() {
        try {
            console.log('开始测试数据库连接...');

            // 检查云环境是否初始化
            if (!wx.cloud) {
                throw new Error('微信云开发环境未初始化');
            }

            // 尝试获取用户集合数量
            const res = await db.collection('users').count();

            console.log('✅ 数据库连接测试成功');
            return {
                code: 200,
                data: {
                    collectionExists: true,
                    userCount: res.total,
                    environment: 'cloud1-d8gm9vw5dff9e9082',
                    timestamp: new Date().toISOString()
                },
                message: '数据库连接正常'
            };

        } catch (error) {
            console.error('❌ 数据库连接测试失败:', error);

            // 根据错误类型提供更具体的错误信息
            let errorMessage = error.message || '数据库连接失败';

            if (error.errCode === -502005) {
                errorMessage = '数据库集合不存在，请先初始化数据库';
            } else if (error.message.includes('cloud environment not found')) {
                errorMessage = '云环境配置错误，请检查云环境ID';
            } else if (error.message.includes('network')) {
                errorMessage = '网络连接失败，请检查网络设置';
            }

            return {
                code: 500,
                data: {
                    collectionExists: false,
                    errorCode: error.errCode,
                    errorMessage: error.message,
                    timestamp: new Date().toISOString()
                },
                message: errorMessage
            };
        }
    }
};

// 导出所有方法
module.exports = {
    db,
    auth,
    goods,
    favorites,
    orders,
    categories,
    utils
};
