// 帮助中心：在真实客服消息接口接入前，提供可检索的交易规则与常见问题。
Page({
  data: {
    keyword: '',
    faqs: [
      { question: '商品发布后多久展示？', answer: '发布成功后会立即展示，请确保图片、价格和描述真实有效。', open: false },
      { question: '如何与卖家沟通？', answer: '在商品详情页点击联系卖家，进入消息页继续沟通。', open: false },
      { question: '订单状态如何变化？', answer: '订单按待沟通、待交付、已完成、售后或争议流转。', open: false },
      { question: '遇到交易争议怎么办？', answer: '先保留聊天和付款凭证，在订单详情提交售后/争议申请。', open: false },
      { question: '定位权限失败还能浏览吗？', answer: '可以。附近页支持手动选择会峰校区、琅琊校区或校内其他位置。', open: false }
    ],
    filteredFaqs: []
  },

  onLoad() { this.filterFaqs(); },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value }, () => this.filterFaqs());
  },

  filterFaqs() {
    const keyword = (this.data.keyword || '').trim().toLowerCase();
    this.setData({ filteredFaqs: this.data.faqs.filter(item => !keyword || `${item.question}${item.answer}`.toLowerCase().includes(keyword)) });
  },

  toggleFaq(e) {
    const index = Number(e.currentTarget.dataset.index);
    const target = this.data.filteredFaqs[index];
    if (!target) return;
    const faqs = this.data.faqs.map(item => item.question === target.question ? { ...item, open: !item.open } : item);
    this.setData({ faqs }, () => this.filterFaqs());
  },

  goToMessages() { wx.switchTab({ url: '/pages/messages/messages' }); },
  goToOrders() { wx.navigateTo({ url: '/pages/orders/orders' }); }
});
