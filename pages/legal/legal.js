Page({
  data: { type: 'agreement' },

  onLoad(options) {
    this.setData({ type: options.type === 'privacy' ? 'privacy' : 'agreement' });
  },

  switchDocument(e) {
    this.setData({ type: e.currentTarget.dataset.type });
  }
});
