// AI图片商品识别接口 - 支持DeepSeek多模态/智谱GLM-4V/百度识别
const express = require('express');
const router = express.Router();
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const multer = require('multer');

// DeepSeek API配置
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const MODEL_NAME = 'deepseek-v4-flash';

// multer内存存储（保存到buffer，不落地）
const uploadMemory = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ========== 主识别接口 ==========
router.post('/recognize-goods', uploadMemory.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.json({ code: 400, message: '请上传商品图片' });
    }

    console.log('[AI识别] 收到图片:', req.file.originalname, req.file.size);

    // 将图片转为base64
    const imageBase64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';
    const imageDataUrl = `data:${mimeType};base64,${imageBase64}`;

    // 优先方案1：调用 DeepSeek 多模态识别
    const result = await tryDeepSeekRecognize(imageDataUrl);
    if (result) {
      return res.json({ code: 200, data: result, message: '识别成功' });
    }

    // 方案2：调用智谱 GLM-4V
    const glmResult = await tryGlmRecognize(imageDataUrl);
    if (glmResult) {
      return res.json({ code: 200, data: glmResult, message: 'GLM识别成功' });
    }

    // 方案3：兜底识别（基于文件名）
    const fallback = fallbackRecognize(req.file.originalname);
    return res.json({
      code: 200,
      data: fallback,
      message: '基础识别完成（建议手动完善信息）'
    });

  } catch (error) {
    console.error('[AI识别] 服务异常:', error);
    res.json({ code: 503, error: 'AI_SERVICE_UNAVAILABLE', message: '识别服务暂时不可用' });
  }
});

// ========== DeepSeek 识别 ==========
async function tryDeepSeekRecognize(imageDataUrl) {
  const SYSTEM_PROMPT = `你是一个二手商品识别助手。用户会给出一张商品图片，你需要分析图片内容并返回商品信息。
请分析图片中的商品，返回以下JSON格式信息（只返回JSON，不要其他文字）：
{
  "title": "商品名称（简洁明了，含品牌型号等关键信息）",
  "category": "商品分类（从以下分类ID中选择: electronics=数码电子, books=图书教材, clothes=服装鞋帽, sports=运动户外, daily=生活用品, others=其他）",
  "categoryName": "分类中文名",
  "price": "建议二手价格（纯数字，估算合理的二手价位，只填数字）",
  "description": "商品描述（含成色、功能、适用场景等，50字以内）"
}`;

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `识别这张商品图片：${imageDataUrl}` }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    if (response.ok) {
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        console.log('[AI识别] DeepSeek结果:', result);
        return {
          title: result.title || '',
          category: result.category || 'others',
          categoryName: result.categoryName || '其他',
          price: result.price ? String(result.price) : '',
          description: result.description || ''
        };
      }
    }
  } catch (err) {
    console.error('[AI识别] DeepSeek调用失败:', err.message);
  }
  return null;
}

// ========== 智谱 GLM-4V 识别 ==========
async function tryGlmRecognize(imageDataUrl) {
  const ZHIPU_4V_KEY = process.env.ZHIPU_4V_API_KEY;
  if (!ZHIPU_4V_KEY) return null;

  try {
    const glmResponse = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ZHIPU_4V_KEY}`
      },
      body: JSON.stringify({
        model: process.env.ZHIPU_4V_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: '请识别这张商品图片，返回商品名称、分类(数码电子/图书教材/服装鞋帽/运动户外/生活用品/其他)、建议二手价格、简短描述。只返回JSON。' },
              { type: 'image_url', image_url: { url: imageDataUrl } }
            ]
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    if (glmResponse.ok) {
      const glmData = await glmResponse.json();
      const content = glmData.choices?.[0]?.message?.content || '';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return {
          title: result.title || '',
          category: result.category || 'others',
          categoryName: result.categoryName || '其他',
          price: result.price ? String(result.price) : '',
          description: result.description || ''
        };
      }
    }
  } catch (err) {
    console.error('[AI识别] GLM调用失败:', err.message);
  }
  return null;
}

// ========== 兜底识别 ==========
function fallbackRecognize(fileName) {
  let guessedTitle = '二手商品';
  let guessedCategory = 'others';
  let guessedCategoryName = '其他';

  if (/手机|iPhone|华为|小米|oppo|vivo|三星|荣耀/i.test(fileName)) {
    guessedTitle = fileName;
    guessedCategory = 'electronics';
    guessedCategoryName = '数码电子';
  } else if (/书|教材|课本|资料/i.test(fileName)) {
    guessedTitle = fileName;
    guessedCategory = 'books';
    guessedCategoryName = '图书教材';
  } else if (/衣|服|鞋|帽|裤|裙子/i.test(fileName)) {
    guessedTitle = fileName;
    guessedCategory = 'clothes';
    guessedCategoryName = '服装鞋帽';
  }

  return {
    title: guessedTitle,
    category: guessedCategory,
    categoryName: guessedCategoryName,
    price: '',
    description: '请补充商品描述'
  };
}

// ========== 百度图像识别（备选） ==========
router.post('/recognize-image-baidu', uploadMemory.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.json({ code: 400, message: '请上传图片' });

    const BAIDU_API_KEY = process.env.BAIDU_API_KEY || '';
    const BAIDU_SECRET_KEY = process.env.BAIDU_SECRET_KEY || '';

    if (!BAIDU_API_KEY || !BAIDU_SECRET_KEY) {
      return res.json({ code: 200, data: null, message: '百度API未配置' });
    }

    const tokenRes = await fetch(`https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${BAIDU_API_KEY}&client_secret=${BAIDU_SECRET_KEY}`);
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    const imageBase64 = req.file.buffer.toString('base64');
    const recRes = await fetch(`https://aip.baidubce.com/rest/2.0/image-classify/v1/commodity?access_token=${accessToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `image=${encodeURIComponent(imageBase64)}`
    });
    const recData = await recRes.json();

    if (recData.result && recData.result.length > 0) {
      const top = recData.result[0];
      return res.json({
        code: 200,
        data: {
          title: top.keyword || '识别商品',
          category: 'others',
          categoryName: '其他',
          price: '',
          description: `识别结果: ${top.keyword} (置信度: ${(top.score * 100).toFixed(1)}%)`
        },
        message: '百度识别完成'
      });
    }

    res.json({ code: 200, data: null, message: '未能识别出商品' });
  } catch (err) {
    console.error('[百度识别] 失败:', err);
    res.json({ code: 503, error: 'AI_SERVICE_UNAVAILABLE', message: '识别服务异常' });
  }
});

module.exports = router;
