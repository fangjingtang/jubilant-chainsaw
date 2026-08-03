const api = require('../../utils/api.js');

Page({
  data: {
    goodsId: '',
    images: [],
    existingImageUrls: [],
    title: '',
    category: '',
    categoryName: '',
    categories: [
      { id: 'electronics', name: '数码电子', icon: '📱' },
      { id: 'books', name: '图书教材', icon: '📚' },
      { id: 'clothes', name: '服装鞋帽', icon: '👕' },
      { id: 'sports', name: '运动户外', icon: '🏀' },
      { id: 'daily', name: '生活用品', icon: '🏠' },
      { id: 'others', name: '其他', icon: '📦' }
    ],
    price: '',
    description: '',
    tradeAddress: '',
    loading: false
  },

  onLoad(options) {
    const { id } = options;
    this.setData({ goodsId: id });
    this.loadGoodsInfo(id);
  },

  async loadGoodsInfo(id) {
    this.setData({ loading: true });

    try {
      const res = await api.getGoodsDetail(id);

      if (res.code === 200) {
        const goods = api.normalizeProduct(res.data, 'detail');
        const images = goods.images || [];
        const existingImageUrls = images.slice();

        this.setData({
          title: goods.title || '',
          category: goods.category || '',
          categoryName: goods.categoryName || '',
          price: (goods.price || 0).toString(),
          images: images,
          existingImageUrls: existingImageUrls,
          description: goods.description || '',
          tradeAddress: goods.tradeAddress || ''
        });
      } else {
        wx.showToast({ title: res.message || '获取商品信息失败', icon: 'none' });
        setTimeout(() => { wx.navigateBack(); }, 1500);
      }
    } catch (error) {
      console.error('加载商品信息失败:', error);
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  selectCategory(e) {
    const { id, name } = e.currentTarget.dataset;
    this.setData({ category: id, categoryName: name });
    wx.vibrateShort({ type: 'light' });
  },

  onPriceInput(e) {
    this.setData({ price: e.detail.value });
  },

  onDescriptionInput(e) {
    this.setData({ description: e.detail.value });
  },

  onTradeAddressInput(e) {
    this.setData({ tradeAddress: e.detail.value });
  },

  chooseImage() {
    const { images } = this.data;
    const remainCount = 9 - images.length;

    wx.chooseImage({
      count: remainCount,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          images: [...images, ...res.tempFilePaths]
        });
      }
    });
  },

  deleteImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images.filter((_, i) => i !== index);
    this.setData({ images });
  },

  moveImage(e) {
    const { index, direction } = e.currentTarget.dataset;
    const { images } = this.data;
    const newIndex = direction === 'left' ? index - 1 : index + 1;

    if (newIndex < 0 || newIndex >= images.length) return;

    const temp = images[index];
    images[index] = images[newIndex];
    images[newIndex] = temp;

    this.setData({ images });
    wx.vibrateShort({ type: 'light' });
  },

  async saveGoods() {
    const { goodsId, images, title, category, price, description, tradeAddress, existingImageUrls } = this.data;

    if (images.length === 0) {
      wx.showToast({ title: '请上传至少一张图片', icon: 'none' });
      return;
    }
    if (!title.trim()) {
      wx.showToast({ title: '请输入商品标题', icon: 'none' });
      return;
    }
    if (!category) {
      wx.showToast({ title: '请选择商品分类', icon: 'none' });
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      wx.showToast({ title: '请输入正确的价格', icon: 'none' });
      return;
    }

    this.setData({ loading: true });

    try {
      const finalImageUrls = [];

      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        if (img.startsWith('http://') || img.startsWith('https://')) {
          const existingUrl = existingImageUrls.find(u => img.endsWith(u) || img.includes(u.replace('/uploads/', '')));
          if (existingUrl) {
            finalImageUrls.push(existingUrl);
          } else {
            finalImageUrls.push(img);
          }
        } else if (img.startsWith('/uploads/')) {
          finalImageUrls.push(img);
        } else {
          wx.showLoading({ title: `上传图片 ${i + 1}/${images.length}...` });
          const res = await api.uploadImage(img);
          if (res.code === 200 && res.data) {
            finalImageUrls.push(res.data.url || res.data);
          } else {
            wx.hideLoading();
            throw new Error(res.message || '上传失败');
          }
        }
      }

      wx.hideLoading();
      wx.showLoading({ title: '保存中...' });

      const res = await api.editGoods(goodsId, {
        title: title.trim(),
        category,
        price: parseFloat(price),
        description: description.trim(),
        tradeType: 0,
        tradeAddress: tradeAddress || '',
        imageUrls: finalImageUrls
      });

      wx.hideLoading();

      if (res.code === 200) {
        wx.showToast({ title: '编辑成功', icon: 'success' });
        setTimeout(() => { wx.navigateBack(); }, 1500);
      } else {
        wx.showToast({ title: res.message || '编辑失败', icon: 'none' });
      }
    } catch (error) {
      console.error('编辑商品失败:', error);
      wx.hideLoading();
      wx.showToast({ title: '编辑失败，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  }
});
