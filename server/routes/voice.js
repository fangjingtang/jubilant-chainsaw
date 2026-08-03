const express = require('express');
const router = express.Router();
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

const BAIDU_TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';
const BAIDU_ASR_URL = 'http://vop.baidu.com/server_api';
const XUNFEI_ASR_URL = 'https://api.xf-yun.com/v1/private/dts_word';

function requireCredential(res, credential, variableName) {
  if (credential) return true;
  res.status(503).json({ code: 503, message: `${variableName} is not configured` });
  return false;
}

router.post('/baidu-asr', async (req, res) => {
  const { BAIDU_API_KEY, BAIDU_SECRET_KEY } = process.env;
  if (!requireCredential(res, BAIDU_API_KEY, 'BAIDU_API_KEY') ||
      !requireCredential(res, BAIDU_SECRET_KEY, 'BAIDU_SECRET_KEY')) return;

  const { audio, fileSize, format = 'm4a', rate = 16000, channel = 1, cuid = 'wechat_miniapp', devPid = 1537 } = req.body || {};
  if (!audio || !Number.isFinite(Number(fileSize))) {
    return res.status(400).json({ code: 400, message: 'audio and fileSize are required' });
  }

  try {
    const tokenResponse = await fetch(BAIDU_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: BAIDU_API_KEY,
        client_secret: BAIDU_SECRET_KEY
      })
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      return res.status(502).json({ code: 502, error: 'AI_SERVICE_UNAVAILABLE', message: 'Baidu token request failed' });
    }

    const asrResponse = await fetch(BAIDU_ASR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        format, rate, channel, cuid, token: tokenData.access_token, dev_pid: devPid,
        speech: audio, len: Number(fileSize)
      })
    });
    const data = await asrResponse.json();
    return res.status(asrResponse.ok ? 200 : 502).json({
      code: asrResponse.ok ? 200 : 502,
      data,
      error: asrResponse.ok ? undefined : 'AI_SERVICE_UNAVAILABLE',
      message: asrResponse.ok ? 'success' : 'Baidu ASR request failed'
    });
  } catch (error) {
    console.error('[Baidu ASR] request failed:', error.message);
    return res.status(502).json({ code: 502, error: 'AI_SERVICE_UNAVAILABLE', message: 'Baidu ASR request failed' });
  }
});

router.post('/xunfei-asr', async (req, res) => {
  const { XUNFEI_API_KEY } = process.env;
  if (!requireCredential(res, XUNFEI_API_KEY, 'XUNFEI_API_KEY')) return;

  const { audio, format = 'pcm', rate = 16000, bits = 16, channel = 1 } = req.body || {};
  if (!audio) return res.status(400).json({ code: 400, message: 'audio is required' });

  try {
    const response = await fetch(XUNFEI_ASR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${XUNFEI_API_KEY}` },
      body: JSON.stringify({ audio, format, rate, bits, channel })
    });
    const data = await response.json();
    return res.status(response.ok ? 200 : 502).json({
      code: response.ok ? 200 : 502,
      data,
      error: response.ok ? undefined : 'AI_SERVICE_UNAVAILABLE',
      message: response.ok ? 'success' : 'Xunfei ASR request failed'
    });
  } catch (error) {
    console.error('[Xunfei ASR] request failed:', error.message);
    return res.status(502).json({ code: 502, error: 'AI_SERVICE_UNAVAILABLE', message: 'Xunfei ASR request failed' });
  }
});

module.exports = router;
