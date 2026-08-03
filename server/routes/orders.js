const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { updateStatus } = require('../controllers/orderController');

const router = express.Router();
router.patch('/:id/status', requireAuth, updateStatus);

module.exports = router;
