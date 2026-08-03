/**
 * 百度云语音识别模块
 * 基于百度云短语音识别标准版API
 * 文档: https://ai.baidu.com/ai-doc/SPEECH/Jlbxdezuf
 */

const { getApiBaseUrl } = require('./api');

let recorderManager = null;
let isRecording = false;
let currentCallback = null;

/**
 * 初始化录音管理器
 */
function getRecorderManager() {
  if (!recorderManager) {
    recorderManager = wx.getRecorderManager();
    recorderManager.onStop((res) => {
      console.log('[百度云语音] 录音停止，文件路径:', res.tempFilePath);
      console.log('[百度云语音] currentCallback:', !!currentCallback);

      // 只要有回调就处理，不管 isRecording 状态
      // 因为 stopRecording 会先设置 isRecording=false，然后才触发 onStop
      if (currentCallback) {
        processAudioFile(res.tempFilePath, currentCallback);
      } else {
        console.warn('[百度云语音] 回调未设置');
      }
    });
    recorderManager.onError((err) => {
      console.error('[百度云语音] 录音错误:', err);
      isRecording = false;
      currentCallback = null;
      wx.showToast({ title: '录音失败', icon: 'none' });
    });
  }
  return recorderManager;
}

/**
 * 处理音频文件
 */
function processAudioFile(filePath, callback) {
  console.log('[百度云语音] 开始处理音频文件:', filePath);
  wx.showLoading({ title: '识别中...', mask: true });

  // 保存回调并清除，避免重复处理
  const processCallback = callback;
  currentCallback = null;

  const fs = wx.getFileSystemManager();

  fs.readFile({
    filePath: filePath,
    encoding: 'base64',
    success: (res) => {
      console.log('[百度云语音] 文件读取成功，base64长度:', res.data.length);
      // 获取文件大小（字节）
      fs.getFileInfo({
        filePath: filePath,
        success: (fileInfo) => {
          const fileSize = fileInfo.size;
          console.log('[百度云语音] 文件大小:', fileSize, '字节');
          sendToBaidu(res.data, fileSize, processCallback);
        },
        fail: (infoErr) => {
          console.warn('[百度云语音] 获取文件信息失败，使用估算:', infoErr);
          // 如果获取文件大小失败，使用 base64 长度估算
          const estimatedSize = Math.floor(res.data.length * 3 / 4);
          console.log('[百度云语音] 估算文件大小:', estimatedSize, '字节');
          sendToBaidu(res.data, estimatedSize, processCallback);
        }
      });
    },
    fail: (err) => {
      wx.hideLoading();
      isRecording = false;
      console.error('[百度云语音] 文件读取失败:', err);
      wx.showToast({ title: '文件读取失败', icon: 'none' });
    }
  });
}

/**
 * 发送音频到百度云语音识别API
 * 文档: https://ai.baidu.com/ai-doc/SPEECH/Jlbxdezuf
 */
function sendToBaidu(audioBase64, fileSize, callback) {
  wx.request({
      url: `${getApiBaseUrl()}/voice/baidu-asr`,
      method: 'POST',
      header: {
        'Content-Type': 'application/json'
      },
      data: {
        audio: audioBase64,
        fileSize,
        format: 'm4a',
        rate: 16000,
        channel: 1,
        cuid: 'wechat_miniapp',
        devPid: 1537
      },
      success: (res) => {
        wx.hideLoading();
        isRecording = false;
        console.log('[百度云语音] API响应:', res);

        if (res.statusCode === 200 && res.data.code === 200) {
          const providerData = res.data.data;
          // 解析识别结果
          if (providerData.err_no === 0 && providerData.result && providerData.result.length > 0) {
            let recognizedText = providerData.result[0];
            // 去除末尾的标点符号（句号、逗号、感叹号、问号等）
            recognizedText = recognizedText.replace(/[，。！？,\.!\?]+$/, '');
            console.log('[百度云语音] 识别结果:', recognizedText);
            if (callback) {
              callback(recognizedText);
            }
          } else {
            const errMsg = providerData.err_msg || '未识别到内容';
            console.error('[百度云语音] 识别失败:', errMsg);
            wx.showToast({ title: '识别失败: ' + errMsg, icon: 'none' });
          }
        } else {
          console.error('[百度云语音] HTTP错误:', res.statusCode, res.data);
          wx.showToast({ title: '识别失败: ' + res.statusCode, icon: 'none' });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        isRecording = false;
        console.error('[百度云语音] 网络请求失败:', err);
        wx.showToast({ title: '网络请求失败', icon: 'none' });
      }
  });
}

/**
 * 开始录音
 */
function startRecording(onResult) {
  currentCallback = onResult;
  const manager = getRecorderManager();

  wx.getSetting({
    success(res) {
      if (!res.authSetting['scope.record']) {
        wx.authorize({
          scope: 'scope.record',
          success() {
            console.log('[百度云语音] 录音权限已授权');
            beginRecord(manager);
          },
          fail() {
            wx.showModal({
              title: '提示',
              content: '需要录音权限才能使用语音输入功能，请在设置中开启',
              confirmText: '去设置',
              success(modalRes) {
                if (modalRes.confirm) {
                  wx.openSetting();
                }
              }
            });
          }
        });
      } else {
        beginRecord(manager);
      }
    },
    fail() {
      beginRecord(manager);
    }
  });
}

/**
 * 开始录音（实际执行）
 * 微信小程序录音参数配置
 * 文档: https://ai.baidu.com/ai-doc/SPEECH/Jlbxdezuf (微信小程序部分)
 *
 * 注意：微信小程序录音格式说明
 * - aac/m4a: 微信小程序原生支持，格式稳定，百度API兼容性最好
 * - mp3: 部分平台支持，但百度API可能不兼容
 * - 建议使用 m4a 格式以获得最佳兼容性
 */
function beginRecord(manager) {
  isRecording = true;
  manager.start({
    format: 'aac',              // 音频格式: aac (微信小程序原生格式，生成 M4A 容器)
    duration: 60000,            // 最长录音时间: 60秒 (百度API限制)
    sampleRate: 16000,          // 采样率: 16000Hz
    numberOfChannels: 1,        // 声道数: 单声道
    encodeBitRate: 48000        // 编码码率: 48000 (推荐值)
  });
  console.log('[百度云语音] 开始录音，格式: M4A');
  wx.showToast({ title: '正在录音...', icon: 'none', duration: 2000 });
}

/**
 * 停止录音
 */
function stopRecording() {
  if (!isRecording) return;

  const manager = getRecorderManager();
  isRecording = false;
  manager.stop();
  console.log('[百度云语音] 停止录音');
  // 注意：不在此处清除 currentCallback，因为 onStop 回调需要使用它
  // currentCallback 会在 processAudioFile 处理完成后清除
}

/**
 * 获取录音状态
 */
function getRecordingStatus() {
  return isRecording;
}

module.exports = {
  startRecording,
  stopRecording,
  getRecordingStatus
};
