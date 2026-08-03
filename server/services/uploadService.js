const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');
const multer = require('multer');
const { env } = require('../config/env');

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION = 6000;
const DETAIL_WIDTH = 2048;
const THUMBNAIL_WIDTH = 640;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 9 },
  fileFilter: (req, file, callback) => ALLOWED_MIME.has(file.mimetype)
    ? callback(null, true)
    : callback(Object.assign(new Error('invalid mime'), { code: 'UPLOAD_INVALID', statusCode: 400 }))
});

async function saveImage(file) {
  if (!file || !ALLOWED_MIME.has(file.mimetype)) throw Object.assign(new Error('invalid mime'), { code: 'UPLOAD_INVALID', statusCode: 400 });
  let metadata;
  try { metadata = await sharp(file.buffer).metadata(); } catch (error) {
    throw Object.assign(new Error('invalid image'), { code: 'UPLOAD_INVALID', statusCode: 400 });
  }
  if (!metadata.width || !metadata.height || metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
    throw Object.assign(new Error('invalid image dimensions'), { code: 'UPLOAD_INVALID', statusCode: 400 });
  }
  await fs.mkdir(env.uploadDir, { recursive: true });
  const baseName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  const filename = `${baseName}.webp`;
  const thumbnailFilename = `${baseName}-thumb.webp`;
  const outputPath = path.join(env.uploadDir, filename);
  const thumbnailPath = path.join(env.uploadDir, thumbnailFilename);
  const source = sharp(file.buffer).rotate();

  await Promise.all([
    source.clone()
      .resize({ width: DETAIL_WIDTH, withoutEnlargement: true })
      .webp({ quality: 90, effort: 5 })
      .toFile(outputPath),
    source.clone()
      .resize({ width: THUMBNAIL_WIDTH, withoutEnlargement: true })
      .webp({ quality: 84, effort: 4 })
      .toFile(thumbnailPath)
  ]);

  return {
    filename,
    thumbnailFilename,
    originalName: file.originalname,
    width: metadata.width,
    height: metadata.height
  };
}

module.exports = {
  uploadMiddleware,
  saveImage,
  MAX_BYTES,
  MAX_DIMENSION,
  DETAIL_WIDTH,
  THUMBNAIL_WIDTH
};
