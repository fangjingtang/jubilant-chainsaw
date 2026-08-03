const api = require('../../utils/api.js');

const formatTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = number => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

Page({
  data: { loading: true, errorText: '', message: null },

  onLoad(options) {
    const id = Number.parseInt(options.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      this.setData({ loading: false, errorText: '消息信息无效' });
      return;
    }
    this.messageId = id;
    this.loadDetail();
  },

  async loadDetail() {
    this.setData({ loading: true, errorText: '' });
    try {
      const res = await api.getOfficialMessageDetail(this.messageId);
      const item = res.data || {};
      this.setData({ message: { ...item, timeText: formatTime(item.time) } });
    } catch (error) {
      this.setData({ errorText: error.message || '消息加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  goBack() { wx.navigateBack(); }
});
