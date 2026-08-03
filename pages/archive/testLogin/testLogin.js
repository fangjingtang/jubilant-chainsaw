// 测试登录页面
const api = require('../../utils/api.js');

Page({
  data: {
    testResult: '',
    loading: false
  },

  async testRootLogin() {
    this.setData({ loading: true, testResult: '正在测试root用户登录...' });
    
    try {
      const result = await api.login('root', 'root');
      
      if (result.code === 200) {
        this.setData({ 
          testResult: `✅ root用户登录成功！\n用户信息: ${JSON.stringify(result.data, null, 2)}` 
        });
      } else {
        this.setData({ 
          testResult: `❌ root用户登录失败: ${result.message}` 
        });
      }
    } catch (error) {
      this.setData({ 
        testResult: `❌ 测试过程中发生错误: ${error.message}` 
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  async testUser001Login() {
    this.setData({ loading: true, testResult: '正在测试user001用户登录...' });
    
    try {
      const result = await auth.login('user001', '123456');
      
      if (result.code === 200) {
        this.setData({ 
          testResult: `✅ user001用户登录成功！\n用户信息: ${JSON.stringify(result.data, null, 2)}` 
        });
      } else {
        this.setData({ 
          testResult: `❌ user001用户登录失败: ${result.message}` 
        });
      }
    } catch (error) {
      this.setData({ 
        testResult: `❌ 测试过程中发生错误: ${error.message}` 
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  clearResult() {
    this.setData({ testResult: '' });
  }
});