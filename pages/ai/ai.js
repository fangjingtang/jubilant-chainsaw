const api = require('../../utils/api.js');

Page({
  data: {
    messages: [
      {
        role: 'assistant',
        content: '你好！我是闲鱼校园AI助手，有什么可以帮您的吗？\n\n我可以帮你：\n1. 查询平台上的二手商品\n2. 提供购买建议和价格分析\n3. 推荐适合你的商品\n4. 解答二手交易相关问题'
      }
    ],
    inputValue: '',
    loading: false,
    lastMessageId: '',
    // 新增：数据库搜索结果
    searchResults: [],
    showSearchResults: false
  },

  onInput(e) {
    this.setData({
      inputValue: e.detail.value
    });
  },

  async onSend() {
    const content = this.data.inputValue.trim();
    if (!content || this.data.loading) return;

    // 检查是否登录
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.showModal({
        title: '提示',
        content: '使用AI功能需要先登录，是否前往登录？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/simpleLogin/simpleLogin'
            });
          }
        }
      });
      return;
    }

    const newMessages = [...this.data.messages, { role: 'user', content }];

    this.setData({
      messages: newMessages,
      inputValue: '',
      loading: true,
      lastMessageId: `msg-${newMessages.length - 1}`,
      showSearchResults: false
    });

    try {
      console.log('[AI对话] 开始请求，内容:', content);
      console.log('[AI对话] token:', wx.getStorageSync('token') ? '存在' : '不存在');

      // 先尝试从数据库搜索相关内容
      await this.searchFromDatabase(content);

      // 调用后端AI接口
      const res = await api.aiChat(content, this.data.messages);
      console.log('[AI对话] 响应:', JSON.stringify(res));

      if (res.code === 200) {
        const aiResponse = {
          role: 'assistant',
          content: res.data.content
        };
        const updatedMessages = [...this.data.messages, aiResponse];
        this.setData({
          messages: updatedMessages,
          loading: false,
          lastMessageId: `msg-${updatedMessages.length - 1}`
        });
      } else {
        console.error('[AI对话] 返回码非200:', res.code, res.message);
        throw new Error(res.message || 'AI服务失败');
      }
    } catch (error) {
      console.error('AI对话失败:', error);
      console.error('错误详情:', error.message, error.stack);
      wx.showToast({ title: error.message || '服务异常', icon: 'none', duration: 3000 });
      this.setData({ loading: false });
    }
  },

  // 从数据库搜索商品
  async searchFromDatabase(query) {
    try {
      // 提取关键词进行搜索
      const keywords = this.extractKeywords(query);
      if (keywords.length === 0) return;

      // 调用商品搜索接口
      const res = await api.getGoodsList({ keyword: keywords[0], pageSize: 5 });

      if (res.code === 200 && res.data.items && res.data.items.length > 0) {
        this.setData({
          searchResults: res.data.items,
          showSearchResults: true
        });
      }
    } catch (error) {
      console.error('数据库搜索失败:', error);
    }
  },

  // 提取关键词
  extractKeywords(text) {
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
  },

  // 点击搜索结果项
  onTapSearchResult(e) {
    const goodsId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/goodsDetail/goodsDetail?id=${goodsId}`
    });
  },

  // 关闭搜索结果
  closeSearchResults() {
    this.setData({
      showSearchResults: false
    });
  },

  // 清空对话
  clearChat() {
    this.setData({
      messages: [
        {
          role: 'assistant',
          content: '你好！我是闲鱼校园AI助手，有什么可以帮您的吗？\n\n我可以帮你：\n1. 查询平台上的二手商品\n2. 提供购买建议和价格分析\n3. 推荐适合你的商品\n4. 解答二手交易相关问题'
        }
      ],
      searchResults: [],
      showSearchResults: false
    });
  }
});
