// pages/testUsers/testUsers.js
const api = require('../../utils/api.js');

Page({
  data: {
    users: [],
    testResults: [],
    loading: false
  },

  onLoad() {
    console.log('测试用户数据页面加载');
    this.testUsers();
  },

  async testUsers() {
    this.setData({ loading: true });

    try {
      // 1. 查询所有用户
      const db = wx.cloud.database({ env: 'cloud1-d8gm9vw5dff9e9082' });
      const usersRes = await db.collection('users').get();

      // 为每个用户添加密码类型信息
      const usersWithType = usersRes.data.map(user => ({
        ...user,
        passwordType: typeof user.password
      }));

      this.setData({ users: usersWithType });
      this.addTestResult('查询用户数据', '成功', `找到 ${usersRes.data.length} 个用户`);

      // 2. 显示用户详情
      usersWithType.forEach((user, index) => {
        this.addTestResult(`用户 ${index + 1}`, '详情',
          `用户名: ${user.username}, 密码: ${user.password}, 密码类型: ${user.passwordType}`);
      });

      // 3. 测试登录
      if (usersRes.data.length > 0) {
        const testUser = usersRes.data[0];
        this.addTestResult('测试登录', '开始', `尝试使用 ${testUser.username} 登录`);

        const loginResult = await api.login(testUser.username, testUser.password);

        if (loginResult.code === 200) {
          this.addTestResult('测试登录', '成功', '登录测试通过');
        } else {
          this.addTestResult('测试登录', '失败', loginResult.message);
        }
      }

    } catch (error) {
      console.error('测试失败:', error);
      this.addTestResult('查询用户数据', '失败', error.message);
    } finally {
      this.setData({ loading: false });
    }
  },

  addTestResult(test, status, message) {
    const testResults = this.data.testResults;
    testResults.push({
      test,
      status,
      message,
      time: new Date().toLocaleTimeString()
    });
    this.setData({ testResults });
  },

  // 手动测试登录
  async manualTestLogin() {
    try {
      this.addTestResult('手动测试', '开始', '尝试 root/root 登录');

      const result = await api.login('root', 'root');

      if (result.code === 200) {
        this.addTestResult('手动测试', '成功', 'root 用户登录成功');
        wx.showToast({ title: '登录成功', icon: 'success' });
      } else {
        this.addTestResult('手动测试', '失败', result.message);
        wx.showToast({ title: '登录失败', icon: 'error' });
      }

    } catch (error) {
      this.addTestResult('手动测试', '异常', error.message);
      wx.showToast({ title: '测试异常', icon: 'error' });
    }
  },

  // 重新测试
  retest() {
    this.setData({ testResults: [], users: [] });
    this.testUsers();
  },

  // 前往登录页面
  gotoLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  }
});