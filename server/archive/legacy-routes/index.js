const express = require('express');
const { createSystemRoutes } = require('./system');
const uploadRoutes = require('./upload');
const orderRoutes = require('./orders');

function createRoutes(options) {
  const router = express.Router();
  router.use(createSystemRoutes(options));
  router.use('/upload', uploadRoutes);
  router.use('/orders', orderRoutes);
  return router;
}

module.exports = { createRoutes };
