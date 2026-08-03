# 登录页面语音识别功能实现计划

## 一、需求概述

在登录页面（`pages/login/login`）的手机号/学号输入框和密码输入框中添加语音识别按钮，使用讯飞语音识别API实现语音输入功能。

### 技术参数
- **语音识别服务**：讯飞语音识别大模型
- **API Key**：`XUNFEI_API_KEY`

---

## 二、实现步骤

### 步骤1：创建讯飞语音识别工具模块

**文件**：`utils/xunfeiVoice.js`

**功能**：
1. 封装讯飞语音识别API调用
2. 实现录音管理（开始、停止、上传）
3. 处理API鉴权和签名
4. 返回识别文本结果

**关键实现**：
- 使用微信小程序 `wx.getRecorderManager()` 获取录音管理器
- 录音格式：PCM 或 MP3
- 调用讯飞语音听写API（WebAPI接口）
- API地址：`https://api.xf-yun.com/v1/private/dts_word`

### 步骤2：修改登录页面样式（login.wxss）

**修改内容**：
1. 为输入框添加语音按钮样式
2. 创建语音按钮图标样式
3. 添加录音状态指示样式（录音中动画）

**新增样式类**：
- `.form-item-with-voice` - 带语音按钮的表单项容器
- `.input-wrapper` - 输入框和语音按钮的包装容器
- `.voice-btn` - 语音按钮样式
- `.voice-btn-recording` - 录音中状态样式
- `.voice-icon` - 语音图标样式

### 步骤3：修改登录页面布局（login.wxml）

**修改内容**：
1. 在手机号/学号输入框右侧添加语音按钮
2. 在密码输入框右侧添加语音按钮
3. 添加录音状态提示组件

**布局结构**：
```html
<view class="form-item-with-voice">
  <text class="label">手机号/学号</text>
  <view class="input-wrapper">
    <input class="input" ... />
    <button class="voice-btn" bindtap="startVoiceInput" data-field="username">
      <text class="voice-icon">🎤</text>
    </button>
  </view>
</view>
```

### 步骤4：修改登录页面逻辑（login.js）

**新增功能**：
1. 引入讯飞语音识别工具模块
2. 添加录音状态数据（`recordingField`, `voiceLoading`）
3. 实现语音按钮点击事件 `startVoiceInput`
4. 实现录音开始/停止逻辑
5. 处理识别结果并填充到对应输入框

**新增方法**：
- `startVoiceInput(e)` - 开始语音输入
- `stopVoiceInput()` - 停止录音并上传
- `onVoiceResult(result)` - 处理识别结果

### 步骤5：配置项目权限

**文件**：`app.json`

**新增配置**：
```json
{
  "permission": {
    "scope.record": {
      "desc": "用于语音识别输入账号和密码"
    }
  }
}
```

### 步骤6：添加网络域名配置

**文件**：`project.config.json`

**新增域名**：
- `https://api.xf-yun.com` - 讯飞API域名

---

## 三、讯飞语音识别API调用流程

### API鉴权方式
讯飞WebAPI需要以下鉴权参数：
- `APIKey`: XUNFEI_API_KEY
- 生成签名：基于APIKey和当前时间戳

### 调用流程
1. 用户点击语音按钮 → 申请录音权限
2. 开始录音 → 显示录音状态
3. 用户再次点击或自动停止 → 结束录音
4. 上传音频数据到讯飞API → 获取识别结果
5. 将识别文本填充到输入框

### 音频格式要求
- 格式：PCM 或 MP3
- 采样率：16000Hz
- 位深：16bit
- 单声道

---

## 四、文件修改清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `utils/xunfeiVoice.js` | 新建 | 讯飞语音识别工具模块 |
| `pages/login/login.js` | 修改 | 添加语音识别逻辑 |
| `pages/login/login.wxml` | 修改 | 添加语音按钮UI |
| `pages/login/login.wxss` | 修改 | 添加语音按钮样式 |
| `app.json` | 修改 | 添加录音权限配置 |
| `project.config.json` | 修改 | 添加讯飞API域名 |

---

## 五、注意事项

1. **录音权限**：首次使用需要用户授权录音权限
2. **网络请求**：讯飞API需要HTTPS请求，需配置合法域名
3. **真机测试**：录音功能需要在真机上测试，开发者工具不支持
4. **密码输入**：语音识别密码时需提示用户注意隐私
5. **错误处理**：处理录音失败、识别失败、网络错误等情况

---

## 六、预期效果

用户点击输入框旁的语音按钮后：
1. 显示"正在录音..."提示
2. 用户说出账号或密码
3. 点击停止或等待自动停止
4. 识别结果自动填充到对应输入框
5. 用户可继续编辑或直接登录
