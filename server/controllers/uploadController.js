const { env } = require('../config/env');
const { saveImage } = require('../services/uploadService');

function createUploadController() {
  const toFile = file => saveImage(file).then(item => ({
    ...item,
    url: `http://${env.host}:${env.port}/uploads/${item.filename}`,
    thumbnailUrl: `http://${env.host}:${env.port}/uploads/${item.thumbnailFilename}`
  }));
  return {
    single: async (req, res, next) => {
      try {
        if (!req.file) return res.status(400).json({ code: 400, error: 'UPLOAD_INVALID', message: '请选择图片文件' });
        return res.json({ code: 200, message: '上传成功', data: await toFile(req.file) });
      } catch (error) { return next(error); }
    },
    multiple: async (req, res, next) => {
      try {
        if (!req.files?.length) return res.status(400).json({ code: 400, error: 'UPLOAD_INVALID', message: '请选择图片文件' });
        const files = await Promise.all(req.files.map(toFile));
        return res.json({ code: 200, message: '上传成功', data: { files, urls: files.map(file => file.url) } });
      } catch (error) { return next(error); }
    }
  };
}

module.exports = { createUploadController };
