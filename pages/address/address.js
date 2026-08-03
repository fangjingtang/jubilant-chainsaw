// 收货地址管理 - 本地存储实现
const STORAGE_KEY = 'addressList';

Page({
  data: {
    addressList: [],
    showForm: false,
    editingId: null,
    form: {
      name: '',
      phone: '',
      region: '',
      detail: '',
      isDefault: false
    }
  },

  onShow() {
    this.loadAddresses();
  },

  loadAddresses() {
    const addressList = wx.getStorageSync(STORAGE_KEY) || [];
    this.setData({ addressList });
  },

  saveAddresses(addressList) {
    wx.setStorageSync(STORAGE_KEY, addressList);
    this.setData({ addressList });
  },

  // 打开新增表单
  onAdd() {
    this.setData({
      showForm: true,
      editingId: null,
      form: { name: '', phone: '', region: '', detail: '', isDefault: false }
    });
  },

  // 打开编辑表单
  onEdit(e) {
    const id = e.currentTarget.dataset.id;
    const target = this.data.addressList.find(item => item.id === id);
    if (!target) return;
    this.setData({
      showForm: true,
      editingId: id,
      form: {
        name: target.name,
        phone: target.phone,
        region: target.region,
        detail: target.detail,
        isDefault: !!target.isDefault
      }
    });
  },

  closeForm() {
    this.setData({ showForm: false });
  },

  // 阻止表单区域点击穿透关闭
  noop() {},

  onFormInput(e) {
    const field = e.currentTarget.dataset.field;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onDefaultChange(e) {
    this.setData({ 'form.isDefault': e.detail.value });
  },

  onSave() {
    const { name, phone, region, detail, isDefault } = this.data.form;

    if (!name.trim()) {
      wx.showToast({ title: '请输入收货人姓名', icon: 'none' });
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }
    if (!region.trim()) {
      wx.showToast({ title: '请输入所在地区', icon: 'none' });
      return;
    }
    if (!detail.trim()) {
      wx.showToast({ title: '请输入详细地址', icon: 'none' });
      return;
    }

    let addressList = this.data.addressList.slice();
    const editingId = this.data.editingId;

    const entry = {
      id: editingId || `addr_${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      region: region.trim(),
      detail: detail.trim(),
      isDefault: !!isDefault
    };

    if (editingId) {
      addressList = addressList.map(item => (item.id === editingId ? entry : item));
    } else {
      addressList.push(entry);
    }

    // 设为默认时，取消其他默认项
    if (entry.isDefault) {
      addressList = addressList.map(item => ({
        ...item,
        isDefault: item.id === entry.id
      }));
    }

    // 若无任何默认地址，则将第一条设为默认
    if (!addressList.some(item => item.isDefault) && addressList.length > 0) {
      addressList[0].isDefault = true;
    }

    this.saveAddresses(addressList);
    this.setData({ showForm: false });
    wx.showToast({ title: editingId ? '已保存' : '已添加', icon: 'success' });
  },

  onDelete(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除地址',
      content: '确定要删除这条收货地址吗？',
      success: (res) => {
        if (!res.confirm) return;
        let addressList = this.data.addressList.filter(item => item.id !== id);
        // 删除默认地址后，自动补一个默认
        if (addressList.length > 0 && !addressList.some(item => item.isDefault)) {
          addressList[0].isDefault = true;
        }
        this.saveAddresses(addressList);
        wx.showToast({ title: '已删除', icon: 'success' });
      }
    });
  },

  onSetDefault(e) {
    const id = e.currentTarget.dataset.id;
    const addressList = this.data.addressList.map(item => ({
      ...item,
      isDefault: item.id === id
    }));
    this.saveAddresses(addressList);
  }
});
