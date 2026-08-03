const api = require('../../utils/api.js');

Page({
  data: {
    logs: [],
    adminUser: null,
    allUsers: [],
    allGoods: []
  },

  onLoad() {
    this.testAdminQuery();
  },

  async testAdminQuery() {
    this.addLog('开始测试管理员查询...');

    try {
      // 测试查询管理员用户
      const adminRes = await auth.getAdminUser();
      this.addLog('管理员查询结果: ' + JSON.stringify(adminRes));

      if (adminRes.code === 200) {
        this.setData({
          adminUser: adminRes.data
        });
        this.addLog('找到管理员用户: ' + adminRes.data.username);
      } else {
        this.addLog('未找到管理员用户');
      }

      // 测试获取所有用户
      this.addLog('开始获取所有用户...');
      const usersRes = await auth.getAllUsers();
      this.addLog('用户列表查询结果: ' + JSON.stringify(usersRes));

      if (usersRes.code === 200) {
        this.setData({
          allUsers: usersRes.data.list
        });
        this.addLog('用户总数: ' + usersRes.data.total);
        this.addLog('用户列表:');
        usersRes.data.list.forEach((user, index) => {
          this.addLog(`  ${index + 1}. ${user.username} (${user.phone}) - 管理员: ${user.isAdmin ? '是' : '否'}`);
        });
      }

      // 测试获取所有商品
      this.addLog('开始获取所有商品...');
      const goodsRes = await api.getGoodsList();
      this.addLog('商品列表查询结果: ' + JSON.stringify(goodsRes));

      if (goodsRes.code === 200) {
        this.setData({
          allGoods: goodsRes.data.list
        });
        this.addLog('商品总数: ' + goodsRes.data.list.length);
        this.addLog('商品列表:');
        goodsRes.data.list.forEach((goods, index) => {
          this.addLog(`  ${index + 1}. ${goods.title} - ¥${goods.price} - 状态: ${goods.status}`);
        });
      }

      // 测试登录
      this.addLog('开始测试登录...');
      const loginRes = await auth.login('admin', 'admin');
      this.addLog('登录结果: ' + JSON.stringify(loginRes));

      if (loginRes.code === 200) {
        this.addLog('登录成功！用户信息:');
        this.addLog('用户名: ' + loginRes.data.username);
        this.addLog('是否管理员: ' + loginRes.data.isAdmin);
      } else {
        this.addLog('登录失败: ' + loginRes.message);
      }

    } catch (error) {
      this.addLog('测试失败: ' + error.message);
      console.error('测试失败:', error);
    }
  },

  addLog(message) {
    const timestamp = new Date().toLocaleTimeString();
    const newLog = `[${timestamp}] ${message}`;
    this.setData({
      logs: [...this.data.logs, newLog]
    });
    console.log(newLog);
  },

  clearLogs() {
    this.setData({
      logs: []
    });
  },

  createAdminUser() {
    this.addLog('开始创建管理员用户...');
    auth.createAdminUser().then(res => {
      this.addLog('创建结果: ' + JSON.stringify(res));
      if (res.code === 200) {
        this.addLog('管理员用户创建成功！');
        this.setData({
          adminUser: res.data
        });
      }
    }).catch(error => {
      this.addLog('创建失败: ' + error.message);
    });
  },

  // 测试删除用户
  async testDeleteUser() {
    if (this.data.allUsers.length === 0) {
      this.addLog('没有用户可删除');
      return;
    }

    // 找到第一个非管理员用户
    const userToDelete = this.data.allUsers.find(u => !u.isAdmin);
    if (!userToDelete) {
      this.addLog('没有非管理员用户可删除');
      return;
    }

    this.addLog('开始测试删除用户: ' + userToDelete.username);
    const res = await auth.deleteUser(userToDelete._id);
    this.addLog('删除结果: ' + JSON.stringify(res));

    if (res.code === 200) {
      this.addLog('用户删除成功！');
      // 重新加载用户列表
      const usersRes = await auth.getAllUsers();
      if (usersRes.code === 200) {
        this.setData({
          allUsers: usersRes.data.list
        });
      }
    }
  },

  // 测试删除商品
  async testDeleteGoods() {
    if (this.data.allGoods.length === 0) {
      this.addLog('没有商品可删除');
      return;
    }

    const goodsToDelete = this.data.allGoods[0];
    this.addLog('开始测试删除商品: ' + goodsToDelete.title);
    const res = await api.deleteGoods(goodsToDelete._id);
    this.addLog('删除结果: ' + JSON.stringify(res));

    if (res.code === 200) {
      this.addLog('商品删除成功！');
      // 重新加载商品列表
      const goodsRes = await api.getGoodsList();
      if (goodsRes.code === 200) {
        this.setData({
          allGoods: goodsRes.data.list
        });
      }
    }
  }
});
