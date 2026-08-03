// 卖闲置 - 手动发布
const api = require('../../utils/api.js');

Page({
  data: {
    images: [],
    uploadedImageUrls: [],
    uploadingImages: false,
    title: '',
    category: '',
    categoryName: '',
    categories: [
      { id: 'electronics', name: '数码电子', icon: '💻' },
      { id: 'books', name: '图书教材', icon: '📚' },
      { id: 'clothes', name: '服装鞋帽', icon: '👕' },
      { id: 'sports', name: '运动户外', icon: '⚽' },
      { id: 'daily', name: '生活用品', icon: '🏠' },
      { id: 'others', name: '其他', icon: '📦' }
    ],
    price: '',
    description: '',
    address: '',
    loading: false,
    uploadProgress: ''
  },

  // ===================== 表单操作 =====================

  chooseImage(e) {
    if (this.data.uploadingImages) {
      wx.showToast({ title: '图片正在上传，请稍候', icon: 'none' });
      return;
    }
    const dataset = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset : {};
    const isCamera = dataset.source === 'camera';
    const sourceType = isCamera ? ['camera'] : ['album'];
    const remain = 9 - this.data.images.length;
    if (remain <= 0) {
      wx.showToast({ title: '最多上传 9 张图片', icon: 'none' });
      return;
    }
    const count = Math.min(remain, isCamera ? 1 : 9);
    const onSuccess = (res) => {
      // chooseMedia 返回 tempFiles，chooseImage 返回 tempFilePaths。
      const selectedImages = res.tempFilePaths || (res.tempFiles || []).map(file => file.tempFilePath).filter(Boolean);
      if (!selectedImages.length) {
        wx.showToast({ title: '未获取到图片，请重新选择', icon: 'none' });
        return;
      }
      this.uploadSelectedImages(selectedImages.slice(0, remain));
    };
    const onFail = (error) => {
      // 用户取消无需提示，其他错误则给出可见反馈，避免看起来像“无法上传”。
      if (!/cancel/i.test(error.errMsg || '')) {
        console.error('选择图片失败:', error);
        wx.showToast({ title: '图片选择失败，请检查相册权限', icon: 'none' });
      }
    };

    const openLegacyPicker = () => {
      wx.chooseImage({ count, sizeType: ['compressed'], sourceType, success: onSuccess, fail: onFail });
    };
    if (typeof wx.chooseMedia === 'function') {
      try {
      wx.chooseMedia({ count, mediaType: ['image'], sourceType, sizeType: ['compressed'], success: onSuccess, fail: onFail });
      } catch (error) {
        console.warn('chooseMedia 不可用，回退 chooseImage:', error);
        openLegacyPicker();
      }
    } else {
      openLegacyPicker();
    }
  },

  takePhoto() {
    this.chooseImage({ currentTarget: { dataset: { source: 'camera' } } });
  },

  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onPriceInput(e) { this.setData({ price: e.detail.value }); },
  onDescInput(e) { this.setData({ description: e.detail.value }); },
  onAddressInput(e) { this.setData({ address: e.detail.value }); },

  selectCategory(e) {
    const dataset = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset : {};
    const { id, name } = dataset;
    if (!id) return;
    this.setData({ category: id, categoryName: name });
    // 震动反馈不能影响分类选择；部分开发者工具不支持该 API。
    if (typeof wx.vibrateShort === 'function') {
      try { wx.vibrateShort({ type: 'light' }); } catch (error) { console.warn('震动反馈不可用:', error); }
    }
  },

  deleteImage(e) {
    if (this.data.uploadingImages) {
      wx.showToast({ title: '图片正在上传，请稍候', icon: 'none' });
      return;
    }
    const idx = e.currentTarget.dataset.index;
    const images = this.data.images.filter((_, i) => i !== idx);
    const uploadedImageUrls = this.data.uploadedImageUrls.filter((_, i) => i !== idx);
    this.setData({ images, uploadedImageUrls });
  },

  getFileSize(filePath) {
    return new Promise((resolve) => {
      if (typeof wx.getFileInfo !== 'function') {
        resolve(0);
        return;
      }
      wx.getFileInfo({
        filePath,
        success: (result) => resolve(Number(result.size) || 0),
        fail: () => resolve(0)
      });
    });
  },

  compressImage(filePath) {
    return new Promise((resolve) => {
      if (typeof wx.compressImage !== 'function') {
        resolve(filePath);
        return;
      }
      wx.compressImage({
        src: filePath,
        quality: 75,
        success: (result) => resolve(result.tempFilePath || filePath),
        fail: () => resolve(filePath)
      });
    });
  },

  async prepareImageForUpload(filePath) {
    // 无法读取文件大小时仍允许服务端校验，兼容开发者工具和不同基础库。
    const maxSafeSize = 4 * 1024 * 1024;
    let uploadPath = filePath;
    let fileSize = await this.getFileSize(uploadPath);

    if (fileSize > maxSafeSize) {
      uploadPath = await this.compressImage(uploadPath);
      fileSize = await this.getFileSize(uploadPath);
    }

    if (fileSize > 5 * 1024 * 1024) {
      throw new Error('图片压缩后仍超过 5MB，请换一张图片');
    }
    return uploadPath;
  },

  async uploadOneImage(filePath, index, total) {
    const uploadPath = await this.prepareImageForUpload(filePath);
    this.setData({ uploadProgress: `正在上传 ${index + 1}/${total}` });

    // 网络波动时自动重试一次；服务端返回的业务错误则直接提示用户。
    try {
      return await api.uploadImage(uploadPath);
    } catch (error) {
      if (error.code !== 'UPLOAD_REQUEST_FAILED') throw error;
      this.setData({ uploadProgress: `正在重试 ${index + 1}/${total}` });
      return api.uploadImage(uploadPath);
    }
  },

  async uploadImages(images) {
    const uploadedUrls = [];
    for (let index = 0; index < images.length; index += 1) {
      let response;
      try {
        response = await this.uploadOneImage(images[index], index, images.length);
      } catch (error) {
        throw new Error(`第 ${index + 1} 张图片上传失败：${error.message || '请重试'}`);
      }

      const imageUrl = response.data && (response.data.url || response.data);
      if (typeof imageUrl !== 'string' || !imageUrl) {
        throw new Error(`第 ${index + 1} 张图片上传失败：服务器未返回图片地址`);
      }
      uploadedUrls.push(imageUrl);
    }
    return uploadedUrls;
  },

  async uploadSelectedImages(selectedImages) {
    const previousImages = this.data.images.slice();
    const previousUrls = this.data.uploadedImageUrls.slice();
    const nextImages = [...previousImages, ...selectedImages];
    const nextUrls = [...previousUrls, ...selectedImages.map(() => '')];

    // 选图不依赖登录：未登录时先保留本地预览，登录后重新选择即可上传。
    if (!wx.getStorageSync('token')) {
      this.setData({ images: nextImages, uploadedImageUrls: nextUrls, uploadProgress: '' });
      return;
    }

    this.setData({
      images: nextImages,
      uploadedImageUrls: nextUrls,
      uploadingImages: true,
      uploadProgress: `准备上传 1/${selectedImages.length}`
    });

    try {
      const uploadedUrls = await this.uploadImages(selectedImages);
      this.setData({
        uploadedImageUrls: [...previousUrls, ...uploadedUrls],
        uploadingImages: false,
        uploadProgress: '图片上传完成'
      });
      setTimeout(() => {
        if (!this.data.uploadingImages && !this.data.loading) this.setData({ uploadProgress: '' });
      }, 1200);
    } catch (error) {
      console.error('图片上传失败:', error);
      // 本次选中的本地预览一并回退，防止未上传图片被当作已上传图片发布。
      this.setData({
        images: previousImages,
        uploadedImageUrls: previousUrls,
        uploadingImages: false,
        uploadProgress: ''
      });
      wx.showToast({ title: error.message || '图片上传失败，请重试', icon: 'none' });
    }
  },

  async publish() {
    if (this.data.loading) return;

    const { images, uploadedImageUrls, title, category, price, description, address } = this.data;
    if (!wx.getStorageSync('token')) {
      wx.showModal({
        title: '请先登录',
        content: '登录后才能上传图片并发布商品，是否现在登录？',
        success: (result) => {
          if (result.confirm) wx.navigateTo({ url: '/pages/login/login' });
        }
      });
      return;
    }
    if (this.data.uploadingImages) { wx.showToast({ title: '图片正在上传，请稍候', icon: 'none' }); return; }
    if (images.length !== uploadedImageUrls.length || uploadedImageUrls.some(url => !url)) {
      wx.showToast({ title: '有图片尚未上传完成，请重新选择', icon: 'none' });
      return;
    }
    if (!title.trim()) { wx.showToast({ title: '请输入商品标题', icon: 'none' }); return; }
    if (!category) { wx.showToast({ title: '请选择商品分类', icon: 'none' }); return; }
    const normalizedPrice = String(price).trim();
    const numericPrice = Number(normalizedPrice);
    if (!/^\d+(\.\d{1,2})?$/.test(normalizedPrice) || !Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 1000000) {
      wx.showToast({ title: '请输入 0-1000000 元的价格', icon: 'none' });
      return;
    }

    this.setData({ loading: true, uploadProgress: '正在发布商品' });
    try {
      wx.showLoading({ title: '发布中...' });
      const res = await api.publishGoods({
        title: title.trim(), category, price: numericPrice,
        description: description.trim(), tradeType: 0,
        tradeAddress: address || '', imageUrls: uploadedImageUrls
      });
      if (res.code === 200) {
        wx.showToast({ title: '发布成功', icon: 'success' });
        this.resetForm();
        setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1000);
      } else {
        wx.showToast({ title: res.message || '发布失败', icon: 'none' });
      }
    } catch (err) {
      console.error('发布商品失败:', err);
      wx.showToast({ title: err.message || '发布失败，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false, uploadProgress: '' });
      wx.hideLoading();
    }
  },

  resetForm() {
    this.setData({
      images: [], uploadedImageUrls: [], uploadingImages: false,
      title: '', category: '', categoryName: '', price: '', description: '', address: ''
    });
  }
});
