const http = require('http');

function testAIStatus() {
  console.log('测试AI状态接口...');

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/ai/status',
    method: 'GET'
  };

  const req = http.request(options, (res) => {
    console.log(`状态码: ${res.statusCode}`);
    res.on('data', (d) => {
      process.stdout.write(d);
    });
  });

  req.on('error', (error) => {
    console.error('请求失败:', error);
  });

  req.end();
}

function testAIChat() {
  console.log('\n测试AI对话接口...');

  const data = JSON.stringify({
    message: '你好',
    messages: [{ role: 'user', content: '你好' }]
  });

  const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/ai/chat',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': data.length
    }
  };

  const req = http.request(options, (res) => {
    console.log(`状态码: ${res.statusCode}`);
    res.on('data', (d) => {
      process.stdout.write(d);
    });
  });

  req.on('error', (error) => {
    console.error('请求失败:', error);
  });

  req.write(data);
  req.end();
}

testAIStatus();
testAIChat();