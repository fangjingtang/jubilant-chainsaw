// 测试云数据库登录功能
const cloud = require('../utils/cloudDB.js');

async function testLogin() {
    console.log('开始测试登录功能...');
    
    try {
        // 测试root用户登录
        console.log('测试root用户登录...');
        const result = await cloud.auth.login('root', 'root');
        console.log('登录结果:', result);
        
        if (result.code === 200) {
            console.log('✅ root用户登录成功');
            console.log('用户信息:', result.data);
        } else {
            console.log('❌ root用户登录失败:', result.message);
        }
        
        // 测试user001用户登录
        console.log('\n测试user001用户登录...');
        const result2 = await cloud.auth.login('user001', '123456');
        console.log('登录结果:', result2);
        
        if (result2.code === 200) {
            console.log('✅ user001用户登录成功');
        } else {
            console.log('❌ user001用户登录失败:', result2.message);
        }
        
    } catch (error) {
        console.error('测试过程中发生错误:', error);
    }
}

// 执行测试
testLogin();