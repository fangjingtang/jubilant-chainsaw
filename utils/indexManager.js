// 微信云数据库索引管理工具
const db = wx.cloud.database({
    env: 'cloud1-d8gm9vw5dff9e9082'
});

class IndexManager {
    constructor() {
        this.indexes = {
            users: [
                {
                    name: 'login_index',
                    fields: [
                        { field: 'username', type: 1 },
                        { field: 'password', type: 1 },
                        { field: '_openid', type: 1 }
                    ],
                    description: '用户登录查询优化索引'
                },
                {
                    name: 'username_index',
                    fields: [
                        { field: 'username', type: 1 }
                    ],
                    description: '用户名唯一索引'
                }
            ],
            goods: [
                {
                    name: 'category_status_index',
                    fields: [
                        { field: 'category', type: 1 },
                        { field: 'status', type: 1 },
                        { field: 'createdAt', type: -1 }
                    ],
                    description: '商品分类和状态查询优化索引'
                },
                {
                    name: 'seller_index',
                    fields: [
                        { field: 'sellerId', type: 1 },
                        { field: 'createdAt', type: -1 }
                    ],
                    description: '卖家商品列表优化索引'
                }
            ],
            orders: [
                {
                    name: 'buyer_status_index',
                    fields: [
                        { field: 'buyerId', type: 1 },
                        { field: 'status', type: 1 },
                        { field: 'createdAt', type: -1 }
                    ],
                    description: '买家订单状态查询优化索引'
                }
            ],
            favorites: [
                {
                    name: 'user_goods_index',
                    fields: [
                        { field: 'userId', type: 1 },
                        { field: 'goodsId', type: 1 }
                    ],
                    description: '用户收藏关系优化索引'
                }
            ]
        };
    }

    // 获取索引创建链接
    getIndexCreateLink(collectionName, indexConfig) {
        const baseUrl = 'cloud://createindex';
        const params = {
            env: 'cloud1-d8gm9vw5dff9e9082',
            collection: collectionName,
            from: 'console',
            s: JSON.stringify(indexConfig.fields)
        };
        
        const queryString = Object.keys(params)
            .map(key => `${key}=${encodeURIComponent(params[key])}`)
            .join('&');
        
        return `${baseUrl}?${queryString}`;
    }

    // 生成所有索引创建链接
    generateAllIndexLinks() {
        const links = {};
        
        for (const [collectionName, indexes] of Object.entries(this.indexes)) {
            links[collectionName] = indexes.map(index => ({
                name: index.name,
                description: index.description,
                link: this.getIndexCreateLink(collectionName, index),
                fields: index.fields.map(f => `${f.field}(${f.type === 1 ? '升序' : '降序'})`).join(' + ')
            }));
        }
        
        return links;
    }

    // 检查索引性能
    async checkIndexPerformance(collectionName, query) {
        try {
            console.log(`开始检查 ${collectionName} 集合的索引性能...`);
            
            // 执行查询并获取执行计划（模拟）
            const startTime = Date.now();
            const result = await query.get();
            const endTime = Date.now();
            
            const executionTime = endTime - startTime;
            const recordCount = result.data.length;
            
            return {
                collection: collectionName,
                executionTime: executionTime,
                recordCount: recordCount,
                performance: executionTime < 100 ? '优秀' : executionTime < 500 ? '良好' : '需要优化',
                suggestion: executionTime >= 500 ? '建议创建合适的索引' : '性能正常'
            };
            
        } catch (error) {
            console.error(`检查索引性能失败:`, error);
            return {
                collection: collectionName,
                error: error.message,
                performance: '检查失败'
            };
        }
    }

    // 优化登录查询
    optimizeLoginQuery() {
        return {
            description: '用户登录查询优化',
            originalQuery: "db.collection('users').where({ username: username, password: password, _openid: 'xxx' }).get()",
            optimizedQuery: "db.collection('users').where({ username: username, password: password }).get()",
            reason: '移除_openid条件，因为系统用户可能没有_openid字段',
            indexRecommendation: '创建组合索引: username + password (升序)',
            performanceImprovement: '预计查询速度提升10倍以上'
        };
    }

    // 获取索引优化报告
    async getIndexOptimizationReport() {
        const report = {
            timestamp: new Date().toISOString(),
            environment: 'cloud1-d8gm9vw5dff9e9082',
            recommendedIndexes: this.generateAllIndexLinks(),
            optimizationTips: []
        };

        // 添加优化建议
        report.optimizationTips.push(this.optimizeLoginQuery());

        // 检查关键查询性能
        const keyQueries = [
            {
                name: '用户登录查询',
                query: db.collection('users').where({ username: 'sample-username' })
            },
            {
                name: '商品列表查询',
                query: db.collection('goods').where({ status: 'on_sale' }).orderBy('createdAt', 'desc')
            }
        ];

        for (const queryInfo of keyQueries) {
            const performance = await this.checkIndexPerformance(
                queryInfo.name.includes('用户') ? 'users' : 'goods',
                queryInfo.query
            );
            report.optimizationTips.push({
                query: queryInfo.name,
                performance: performance
            });
        }

        return report;
    }
}

// 创建全局实例
const indexManager = new IndexManager();

// 导出工具函数
module.exports = {
    // 生成所有索引创建链接
    generateIndexLinks() {
        return indexManager.generateAllIndexLinks();
    },

    // 获取索引优化报告
    async getOptimizationReport() {
        return await indexManager.getIndexOptimizationReport();
    },

    // 检查特定查询性能
    async checkQueryPerformance(collectionName, query) {
        return await indexManager.checkIndexPerformance(collectionName, query);
    },

    // 优化登录查询
    optimizeLogin() {
        return indexManager.optimizeLoginQuery();
    },

    // 获取实例
    getInstance() {
        return indexManager;
    }
};
