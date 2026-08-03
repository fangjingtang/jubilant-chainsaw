// 微信云数据库数据导入工具
const db = wx.cloud.database({
    env: 'cloud1-d8gm9vw5dff9e9082'
});

class CloudDataImporter {
    constructor() {
        this.batchSize = 10; // 每次批量导入的数据量
    }

    // 导入用户数据
    async importUsers(usersData) {
        try {
            console.log('开始导入用户数据...');

            // 分批导入避免超时
            for (let i = 0; i < usersData.length; i += this.batchSize) {
                const batch = usersData.slice(i, i + this.batchSize);

                // 使用批量插入
                const tasks = batch.map(user => {
                    return db.collection('users').add({
                        data: {
                            _id: user._id,
                            username: user.username,
                            phone: user.phone,
                            password: user.password,
                            campus: user.campus,
                            avatar: user.avatar || '',
                            createdAt: user.createdAt || new Date(),
                            updatedAt: user.updatedAt || new Date()
                        }
                    });
                });

                await Promise.all(tasks);
                console.log(`已导入 ${Math.min(i + this.batchSize, usersData.length)}/${usersData.length} 条用户数据`);
            }

            console.log('✅ 用户数据导入完成');
            return {
                code: 200,
                message: `成功导入 ${usersData.length} 条用户数据`
            };

        } catch (error) {
            console.error('❌ 用户数据导入失败:', error);
            return {
                code: 500,
                message: `用户数据导入失败: ${error.message}`
            };
        }
    }

    // 导入商品数据
    async importGoods(goodsData) {
        try {
            console.log('开始导入商品数据...');

            // 分批导入避免超时
            for (let i = 0; i < goodsData.length; i += this.batchSize) {
                const batch = goodsData.slice(i, i + this.batchSize);

                // 使用批量插入
                const tasks = batch.map(good => {
                    return db.collection('goods').add({
                        data: {
                            _id: good._id,
                            title: good.title,
                            description: good.description,
                            price: good.price,
                            originalPrice: good.originalPrice,
                            images: good.images || [],
                            category: good.category,
                            userId: good.userId,
                            status: good.status || 'available',
                            createdAt: good.createdAt || new Date(),
                            updatedAt: good.updatedAt || new Date()
                        }
                    });
                });

                await Promise.all(tasks);
                console.log(`已导入 ${Math.min(i + this.batchSize, goodsData.length)}/${goodsData.length} 条商品数据`);
            }

            console.log('✅ 商品数据导入完成');
            return {
                code: 200,
                message: `成功导入 ${goodsData.length} 条商品数据`
            };

        } catch (error) {
            console.error('❌ 商品数据导入失败:', error);
            return {
                code: 500,
                message: `商品数据导入失败: ${error.message}`
            };
        }
    }

    // 检查集合是否存在
    async checkCollectionExists(collectionName) {
        try {
            const res = await db.collection(collectionName).count();
            return {
                exists: true,
                count: res.total
            };
        } catch (error) {
            if (error.errCode === -502005) {
                return {
                    exists: false,
                    count: 0
                };
            }
            throw error;
        }
    }

    // 创建集合（如果不存在）
    async createCollectionIfNotExists(collectionName) {
        try {
            const checkResult = await this.checkCollectionExists(collectionName);

            if (!checkResult.exists) {
                console.log(`创建集合: ${collectionName}`);
                // 微信云数据库会自动创建集合，只需要尝试插入一条空记录
                await db.collection(collectionName).add({
                    data: {
                        _id: 'init_record',
                        createdAt: new Date(),
                        type: 'initialization'
                    }
                });

                // 删除初始化记录
                await db.collection(collectionName).doc('init_record').remove();

                console.log(`✅ 集合 ${collectionName} 创建成功`);
                return true;
            }

            console.log(`✅ 集合 ${collectionName} 已存在`);
            return true;

        } catch (error) {
            console.error(`❌ 创建集合 ${collectionName} 失败:`, error);
            return false;
        }
    }

    // 初始化所有必要集合
    async initializeCollections() {
        const collections = ['users', 'goods', 'orders', 'favorites', 'categories'];

        console.log('开始初始化数据库集合...');

        for (const collection of collections) {
            const success = await this.createCollectionIfNotExists(collection);
            if (!success) {
                return {
                    code: 500,
                    message: `集合 ${collection} 初始化失败`
                };
            }
        }

        console.log('✅ 所有集合初始化完成');
        return {
            code: 200,
            message: '数据库集合初始化成功'
        };
    }

    // 完整的数据导入流程
    async fullImport() {
        try {
            // 1. 初始化集合
            const initResult = await this.initializeCollections();
            if (initResult.code !== 200) {
                return initResult;
            }

            // 2. 导入用户数据
            const usersData = [
                {
                    "_id": "users_1",
                    "_openid": "system",
                    "id": 1,
                    "username": "user001",
                    "phone": 13800138000,
                    "password": 123456,
                    "campus": "主校区",
                    "avatar": "",
                    "created_at": "2026-03-27 08:09:23",
                    "createdAt": "2026-04-16T12:38:08.649Z",
                    "updatedAt": "2026-04-16T12:38:08.649Z"
                },
                {
                    "_id": "users_2",
                    "_openid": "system",
                    "id": 2,
                    "username": "root",
                    "phone": 123456789,
                    "password": "root",
                    "campus": "主校区",
                    "avatar": "",
                    "created_at": "2026-03-28 08:50:12",
                    "createdAt": "2026-04-16T12:38:08.649Z",
                    "updatedAt": "2026-04-16T12:38:08.649Z"
                }
            ];
            const importResult = await this.importUsers(usersData);

            return importResult;

        } catch (error) {
            console.error('❌ 完整数据导入失败:', error);
            return {
                code: 500,
                message: `数据导入失败: ${error.message}`
            };
        }
    }
}

// 创建全局实例
const importer = new CloudDataImporter();

// 导出工具函数
module.exports = {
    // 初始化数据库集合
    async initializeCollections() {
        return await importer.initializeCollections();
    },

    // 导入用户数据
    async importUsers(usersData) {
        return await importer.importUsers(usersData);
    },

    // 导入商品数据
    async importGoods(goodsData) {
        return await importer.importGoods(goodsData);
    },

    // 完整数据导入
    async fullImport() {
        return await importer.fullImport();
    },

    // 检查集合是否存在
    async checkCollectionExists(collectionName) {
        return await importer.checkCollectionExists(collectionName);
    },

    // 获取实例
    getInstance() {
        return importer;
    }
};