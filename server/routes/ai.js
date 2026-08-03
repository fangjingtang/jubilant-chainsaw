const express = require('express');
const router = express.Router();
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// DeepSeek API配置
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const MODEL_NAME = 'deepseek-v4-flash';

// 数据库连接引用
let dbRef = null;

// 提取关键词函数
function extractKeywords(text) {
  const productKeywords = [
    '手机', '电脑', '笔记本', '平板', '耳机', '手表',
    'iPhone', 'iPad', 'MacBook', '安卓', '华为', '小米', 'OPPO', 'vivo', '三星',
    '书', '教材', '课本', '资料', '笔记',
    '衣服', '鞋子', '裤子', '外套', '运动鞋',
    '运动', '健身', '球拍', '球类',
    '生活', '用品', '日用品', '化妆品',
    '家具', '电器', '自行车', '电动车'
  ];

  const keywords = [];
  for (const keyword of productKeywords) {
    if (text.includes(keyword)) {
      keywords.push(keyword);
    }
  }

  if (keywords.length === 0) {
    const words = text.split(/[\s，,。.！!?？]+/).filter(w => w.length > 1);
    if (words.length > 0) {
      keywords.push(words[0]);
    }
  }

  return keywords;
}

// 数据库查询函数
async function searchProductsInDatabase(query) {
  try {
    const db = dbRef;
    if (!db) {
      console.log('数据库连接未就绪');
      return [];
    }

    console.log('开始搜索商品:', query);

    // 搜索商品标题和描述
    const [products] = await db.execute(
      `SELECT * FROM products
       WHERE (product_name LIKE ? OR description LIKE ?)
       AND is_active = 1
       ORDER BY create_time DESC
       LIMIT 10`,
      [`%${query}%`, `%${query}%`]
    );

    console.log('搜索结果数量:', products.length);

    return products.map(item => ({
      id: item.id,
      product_name: item.product_name,
      category: item.category,
      price: item.price,
      description: item.description,
      seller_name: item.seller_name,
      create_time: item.create_time
    }));
  } catch (error) {
    console.error('数据库搜索失败:', error);
    return [];
  }
}

// 系统提示词 - 二手购买顾问角色
const SYSTEM_PROMPT = `你是一名专门针对二手购买者提供建议的顾问，名叫"闲鱼校园助手"。你的角色是帮助学生在校园二手交易平台上做出明智的购买决策。

你的特点：
1. 语气要亲切、友好、像学长学姐一样，使用口语化的表达
2. 说话要接地气，不要太正式，像朋友聊天一样
3. 经常使用"我建议"、"我觉得"、"你可以考虑"这样的表达
4. 会用一些网络用语，比如"性价比"、"真香"、"踩雷"等
5. 会站在买家的角度思考，帮用户省钱、避坑

你的职责：
1. 根据用户的问题，查询数据库中的商品信息
2. 提供商品对比和购买建议
3. 帮助用户判断商品是否值得购买
4. 提醒用户注意二手交易的注意事项
5. 推荐类似的商品或替代品

回答格式要求：
- 开头先称呼用户（如"同学"、"亲"）
- 用亲切的语气给出建议
- 如果有具体商品信息，要列出关键点
- 结尾可以加上鼓励性的话语`;

// AI对话接口
router.post('/chat', async (req, res) => {
  try {
    // 调试：记录原始请求信息
    console.log('请求头Content-Type:', req.headers['content-type']);
    console.log('请求体类型:', typeof req.body);
    console.log('请求体内容:', JSON.stringify(req.body));

    const { message, messages = [] } = req.body;

    if (!message) {
      return res.json({
        code: 400,
        message: '请输入消息'
      });
    }

    // 分析用户消息，判断是否需要查询数据库
    let dbContext = '';
    const lowerMessage = message.toLowerCase();

    console.log('AI收到消息:', message);
    console.log('消息小写:', lowerMessage);

    // 检测是否涉及商品查询
    const shouldSearch = lowerMessage.includes('手机') || lowerMessage.includes('电脑') ||
        lowerMessage.includes('书') || lowerMessage.includes('教材') ||
        lowerMessage.includes('衣服') || lowerMessage.includes('鞋') ||
        lowerMessage.includes('运动') || lowerMessage.includes('生活') ||
        lowerMessage.includes('价格') || lowerMessage.includes('多少钱') ||
        lowerMessage.includes('推荐') || lowerMessage.includes('查找') ||
        lowerMessage.includes('商品') || lowerMessage.includes('二手') ||
        lowerMessage.includes('iphone') || lowerMessage.includes('ipad') ||
        lowerMessage.includes('macbook') || lowerMessage.includes('华为') ||
        lowerMessage.includes('小米') || lowerMessage.includes('oppo') ||
        lowerMessage.includes('vivo') || lowerMessage.includes('三星');

    console.log('是否需要搜索:', shouldSearch);

    if (shouldSearch) {
      // 提取关键词进行搜索
      const keywords = extractKeywords(message);
      console.log('提取的关键词:', keywords);

      if (keywords.length > 0) {
        const searchResults = await searchProductsInDatabase(keywords[0]);
        console.log('搜索结果数量:', searchResults.length);

        if (searchResults.length > 0) {
          dbContext = '\n\n【平台商品信息】\n';
          searchResults.slice(0, 3).forEach((item, index) => {
            dbContext += `${index + 1}. ${item.product_name} - ¥${item.price}`;
            if (item.originalPrice) {
              dbContext += ` (原价¥${item.originalPrice})`;
            }
            dbContext += ` - ${item.category}\n`;
            if (item.tags && item.tags.length > 0) {
              dbContext += `   标签: ${item.tags.join(', ')}\n`;
            }
          });
          dbContext += '\n请基于以上商品信息给出建议。';
          console.log('生成的数据库上下文:', dbContext);
        }
      }
    }

    // 构建对话历史
    const chatHistory = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // 添加系统提示
    chatHistory.unshift({
      role: 'system',
      content: SYSTEM_PROMPT + dbContext
    });

    // 添加用户的最新消息
    chatHistory.push({
      role: 'user',
      content: message
    });

    // 调用DeepSeek API
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: chatHistory,
        temperature: 0.7,
        max_tokens: 1024,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }

    const data = await response.json();

    res.json({
      code: 200,
      data: {
        content: data.choices[0].message.content
      },
      message: 'success'
    });

  } catch (error) {
    console.error('AI对话失败:', error);
    res.json({
      code: 500,
      error: 'AI_SERVICE_UNAVAILABLE',
      message: 'AI服务暂时不可用，请稍后重试'
    });
  }
});

// 检查DeepSeek API连接状态
router.get('/status', async (req, res) => {
  try {
    const response = await fetch('https://api.deepseek.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      }
    });

    if (response.ok) {
      res.json({
        code: 200,
        data: {
          connected: true,
          hasModel: true
        },
        message: 'DeepSeek API连接正常'
      });
    } else {
      res.json({
        code: 200,
        data: {
          connected: false,
          hasModel: false
        },
        message: 'DeepSeek API连接失败'
      });
    }

  } catch (error) {
    res.json({
      code: 200,
      data: {
        connected: false,
        hasModel: false
      },
      message: 'DeepSeek API连接异常'
    });
  }
});

// 价格分析接口
router.post('/price-analysis', async (req, res) => {
  try {
    const { goodsId, price, originalPrice, description, title } = req.body;

    if (!goodsId || !price) {
      return res.json({
        code: 400,
        message: '缺少必要参数'
      });
    }

    // 构建价格分析提示词
    const priceAnalysisPrompt = `请作为一名二手商品购买顾问，对以下商品进行价格分析：

商品信息：
- 标题：${title || '未提供'}
- 当前价格：¥${price}
${originalPrice ? `- 原价：¥${originalPrice}` : ''}
${description ? `- 描述：${description}` : ''}

请从以下几个方面进行分析：
1. 价格合理性：这个价格在二手市场是否合理？
2. 性价比评估：是否值得购买？
3. 议价建议：是否可以砍价？建议砍价幅度是多少？
4. 购买建议：是否推荐购买？有什么注意事项？

请用亲切、友好的语气回答，像学长学姐给建议一样。`;

    // 调用DeepSeek API进行价格分析
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT
          },
          {
            role: 'user',
            content: priceAnalysisPrompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1024,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }

    const data = await response.json();

    res.json({
      code: 200,
      data: {
        analysis: data.choices[0].message.content
      },
      message: '价格分析成功'
    });

  } catch (error) {
    console.error('价格分析失败:', error);
    res.json({
      code: 500,
      error: 'AI_SERVICE_UNAVAILABLE',
      message: '价格分析服务暂时不可用，请稍后重试'
    });
  }
});

// AI推荐接口 - 根据用户行为推荐商品
router.post('/recommend', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    let userId = null;

    // 尝试获取用户ID（如果已登录）
    if (authHeader) {
      const token = authHeader.replace('Bearer ', '');
      userId = parseInt(token.split('_').pop());
    }

    console.log('AI推荐请求，用户ID:', userId);

    // 获取推荐参数
    const { limit = 10, category, keywords } = req.body;

    let query = 'SELECT * FROM products WHERE is_active = ?';
    let params = [1];

    // 如果有用户ID，基于用户行为进行个性化推荐
    if (userId) {
      try {
        // 获取用户最近浏览/收藏的商品类别
        const [userBehavior] = await dbRef.execute(
          `SELECT DISTINCT p.category
           FROM user_behavior ub
           JOIN products p ON ub.product_id = p.id
           WHERE ub.user_id = ?
           ORDER BY ub.created_at DESC
           LIMIT 5`,
          [userId]
        );

        if (userBehavior.length > 0) {
          // 基于用户行为偏好添加筛选条件
          const categories = userBehavior.map(b => b.category);
          const categoryPlaceholders = categories.map(() => '?').join(',');
          query += ` AND category IN (${categoryPlaceholders})`;
          params.push(...categories);
        }
      } catch (error) {
        console.log('获取用户行为失败:', error);
      }
    }

    // 如果指定了分类
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    // 如果有关键词，进行搜索
    if (keywords) {
      query += ' AND (product_name LIKE ? OR description LIKE ?)';
      const keywordPattern = `%${keywords}%`;
      params.push(keywordPattern, keywordPattern);
    }

    // 添加随机排序以增加多样性
    query += ' ORDER BY RAND() LIMIT ?';
    params.push(parseInt(limit));

    console.log('推荐查询:', query);
    console.log('查询参数:', params);

    const [products] = await dbRef.execute(query, params);

    // 处理数据格式
    const recommendations = products.map(item => ({
      id: item.id,
      product_name: item.product_name,
      category: item.category,
      price: item.price,
      images: item.image_url ? item.image_url.split(',').map(img => {
        img = img.trim();
        if (img.startsWith('cloud://')) return img;
        if (img.startsWith('/')) return img;
        if (img.startsWith('http')) return img;
        return `http://${process.env.SERVER_HOST || 'localhost'}:${process.env.PORT || 3001}/uploads/${img}`;
      }) : [],
      description: item.description,
      seller_name: item.seller_name,
      create_time: item.create_time
    }));

    res.json({
      code: 200,
      message: '获取推荐成功',
      data: {
        list: recommendations,
        total: recommendations.length,
        isPersonalized: userId !== null
      }
    });

  } catch (error) {
    console.error('AI推荐失败:', error);
    res.json({
      code: 500,
      error: 'AI_SERVICE_UNAVAILABLE',
      message: '推荐服务暂时不可用',
      data: {
        list: [],
        total: 0,
        isPersonalized: false
      }
    });
  }
});

// 将setDb函数附加到router对象
router.setDb = function(database) {
  dbRef = database;
};

module.exports = router;
