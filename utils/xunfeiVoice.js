const { getApiBaseUrl } = require('./api');

let recorderManager = null;
let isRecording = false;
let currentCallback = null;

function getRecorderManager() {
  if (!recorderManager) {
    recorderManager = wx.getRecorderManager();
    recorderManager.onStop((res) => {
      console.log('[讯飞语音] 录音停止，文件路径:', res.tempFilePath);
      if (isRecording && currentCallback) {
        processAudioFile(res.tempFilePath, currentCallback);
      }
    });
    recorderManager.onError((err) => {
      console.error('[讯飞语音] 录音错误:', err);
      isRecording = false;
      wx.showToast({ title: '录音失败', icon: 'none' });
    });
  }
  return recorderManager;
}

function processAudioFile(filePath, callback) {
  wx.showLoading({ title: '识别中...', mask: true });

  const fs = wx.getFileSystemManager();

  fs.readFile({
    filePath: filePath,
    encoding: 'base64',
    success: (res) => {
      console.log('[讯飞语音] 文件读取成功，base64长度:', res.data.length);
      sendToXunfei(res.data, callback);
    },
    fail: (err) => {
      wx.hideLoading();
      isRecording = false;
      console.error('[讯飞语音] 文件读取失败:', err);
      wx.showToast({ title: '文件读取失败', icon: 'none' });
    }
  });
}

function sendToXunfei(audioBase64, callback) {
  wx.request({
    url: `${getApiBaseUrl()}/voice/xunfei-asr`,
    method: 'POST',
    header: {
      'Content-Type': 'application/json'
    },
    data: {
      audio: audioBase64,
      format: 'pcm',
      rate: 16000,
      bits: 16,
      channel: 1
    },
    success: (res) => {
      wx.hideLoading();
      isRecording = false;
      console.log('[讯飞语音] API响应:', res);

      if (res.statusCode === 200 && res.data.code === 200) {
        const providerData = res.data.data;
        let recognizedText = '';
        if (providerData && providerData.data) {
          recognizedText = providerData.data.text || providerData.data.result || '';
        } else if (providerData && providerData.text) {
          recognizedText = providerData.text;
        } else if (providerData && providerData.result) {
          recognizedText = providerData.result;
        }

        if (recognizedText) {
          console.log('[讯飞语音] 识别结果:', recognizedText);
          if (callback) {
            callback(recognizedText);
          }
        } else {
          wx.showToast({ title: '未识别到内容', icon: 'none' });
        }
      } else {
        console.error('[讯飞语音] API错误:', res.statusCode, res.data);
        wx.showToast({ title: '识别失败: ' + (res.data?.message || res.statusCode), icon: 'none' });
      }
    },
    fail: (err) => {
      wx.hideLoading();
      isRecording = false;
      console.error('[讯飞语音] 网络请求失败:', err);
      wx.showToast({ title: '网络请求失败', icon: 'none' });
    }
  });
}

function startRecording(onResult) {
  currentCallback = onResult;
  const manager = getRecorderManager();

  wx.getSetting({
    success(res) {
      if (!res.authSetting['scope.record']) {
        wx.authorize({
          scope: 'scope.record',
          success() {
            console.log('[讯飞语音] 录音权限已授权');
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

function beginRecord(manager) {
  isRecording = true;
  manager.start({
    format: 'pcm',
    duration: 7000,
    sampleRate: 16000,
    numberOfChannels: 1,
    encodeBitRate: 48000
  });
  console.log('[讯飞语音] 开始录音，格式: PCM');
  wx.showToast({ title: '正在录音...', icon: 'none', duration: 2000 });
}

function stopRecording() {
  if (!isRecording) return;

  const manager = getRecorderManager();
  isRecording = false;
  manager.stop();
  console.log('[讯飞语音] 停止录音');
}

function getRecordingStatus() {
  return isRecording;
}

module.exports = {
  startRecording,
  stopRecording,
  getRecordingStatus
};
