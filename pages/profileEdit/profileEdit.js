const api = require('../../utils/api.js');

Page({
  data: {
    formData: {
      username: '',
      phone: '',
      avatar: '',
      campus: '',
      securityQuestion: '',
      securityAnswer: ''
    },
    securityQuestions: [
      '你的第一所学校名称是什么？',
      '你最喜欢的校园地点是什么？',
      '你最喜欢的课程是什么？',
      '你的家乡城市是什么？'
    ],
    originalData: {},
    errors: {},
    isDirty: false,
    saving: false,
    tempAvatarPath: ''
  },

  onLoad() {
    this.loadProfile();
  },

  async loadProfile() {
    try {
      wx.showLoading({ title: '加载中...' });
      const res = await api.getProfile();
      if (res.code === 200) {
        const profile = res.data;
        this.setData({
          formData: {
            username: profile.username || '',
            phone: profile.phone || '',
            avatar: profile.avatar || '',
            campus: profile.campus || '',
            securityQuestion: profile.security_question || '',
            securityAnswer: ''
          },
          originalData: {
            username: profile.username || '',
            phone: profile.phone || '',
            avatar: profile.avatar || '',
            campus: profile.campus || '',
            securityQuestion: profile.security_question || '',
            securityAnswer: ''
          }
        });
      }
    } catch (error) {
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  onUsernameInput(e) {
    this.setData({
      'formData.username': e.detail.value
    }, () => {
      this.checkDirty();
    });
  },

  onPhoneInput(e) {
    this.setData({
      'formData.phone': e.detail.value
    }, () => {
      this.checkDirty();
    });
  },

  onSecurityQuestionChange(e) {
    this.setData({
      'formData.securityQuestion': this.data.securityQuestions[e.detail.value]
    }, () => this.checkDirty());
  },

  onSecurityAnswerInput(e) {
    this.setData({
      'formData.securityAnswer': e.detail.value
    }, () => this.checkDirty());
  },

  validateAll() {
    const usernameValid = this.validateUsername();
    const phoneValid = this.validatePhone();
    return usernameValid && phoneValid;
  },

  validateUsername() {
    const { username } = this.data.formData;
    const errors = { ...this.data.errors };

    if (!username || username.trim().length < 2) {
      errors.username = '用户名至少2个字符';
    } else if (username.length > 20) {
      errors.username = '用户名最多20个字符';
    } else {
      delete errors.username;
    }

    this.setData({ errors });
    return !errors.username;
  },

  validatePhone() {
    const { phone } = this.data.formData;
    const errors = { ...this.data.errors };
    const phoneRegex = /^1[3-9]\d{9}$/;

    if (!phone || !phoneRegex.test(phone)) {
      errors.phone = '请输入正确的手机号';
    } else {
      delete errors.phone;
    }

    this.setData({ errors });
    return !errors.phone;
  },

  checkDirty() {
    const { formData, originalData } = this.data;
    const isDirty = JSON.stringify(formData) !== JSON.stringify(originalData);
    this.setData({ isDirty });
  },

  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['original'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        this.setData({
          tempAvatarPath: tempFilePath,
          'formData.avatar': tempFilePath,
          isDirty: true
        });
      }
    });
  },

  async uploadAvatar() {
    const { tempAvatarPath } = this.data;
    if (!tempAvatarPath) return null;

    try {
      const res = await api.uploadFile(tempAvatarPath);
      if (res.code === 200) {
        return res.data.url;
      }
      throw new Error('头像上传失败');
    } catch (error) {
      console.error('头像上传失败:', error);
      wx.showToast({ title: '头像上传失败', icon: 'none' });
      return null;
    }
  },

  async saveProfile() {
    if (!this.validateAll()) {
      wx.showToast({ title: '请检查输入', icon: 'none' });
      return;
    }

    this.setData({ saving: true });

    try {
      let avatarUrl = this.data.formData.avatar;

      if (this.data.tempAvatarPath) {
        const uploadedUrl = await this.uploadAvatar();
        if (!uploadedUrl) {
          throw new Error('头像上传失败，请重试');
        }
        avatarUrl = uploadedUrl;
      }

      const { username, phone, campus, securityQuestion, securityAnswer } = this.data.formData;
      const res = await api.updateProfile({
        username,
        phone,
        avatar: avatarUrl || '',
        campus: campus || '',
        bio: '',
        securityQuestion,
        securityAnswer
      });
      if (res.code !== 200) {
        throw new Error(res.message || '保存失败');
      }

      const userInfo = wx.getStorageSync('userInfo') || {};
      userInfo.nickname = username;
      userInfo.phone = phone;
      if (avatarUrl) userInfo.avatar = avatarUrl;
      wx.setStorageSync('userInfo', userInfo);

      const newOriginalData = {
        username,
        phone,
        avatar: avatarUrl || this.data.originalData.avatar,
        campus: campus || '',
        securityQuestion: securityQuestion || '',
        securityAnswer: ''
      };

      this.setData({
        formData: newOriginalData,
        originalData: newOriginalData,
        isDirty: false,
        tempAvatarPath: ''
      });
      wx.showToast({ title: '保存成功', icon: 'success' });
    } catch (error) {
      console.error('保存失败:', error);
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },

  cancelEdit() {
    wx.showModal({
      title: '确认取消',
      content: '确定要放弃未保存的修改吗？',
      success: (res) => {
        if (res.confirm) {
          const resetFormData = { ...this.data.originalData };
          this.setData({
            formData: resetFormData,
            isDirty: false,
            errors: {},
            tempAvatarPath: ''
          });
        }
      }
    });
  },

  goToHistory() {
    wx.navigateTo({
      url: '/pages/profileHistory/profileHistory'
    });
  }
});
