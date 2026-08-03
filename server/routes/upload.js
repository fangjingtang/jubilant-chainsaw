const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { uploadMiddleware } = require('../services/uploadService');
const { createUploadController } = require('../controllers/uploadController');

const router = express.Router();
const controller = createUploadController();
router.post('/', requireAuth, uploadMiddleware.single('file'), controller.single);
router.post('/multiple', requireAuth, uploadMiddleware.array('files', 9), controller.multiple);

module.exports = router;
