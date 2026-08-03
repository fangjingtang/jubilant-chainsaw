const express = require('express');
const { createSystemController } = require('../controllers/systemController');

function createSystemRoutes(options) {
  const router = express.Router();
  const controller = createSystemController(options);
  router.get('/health', controller.health);
  router.get('/ready', controller.ready);
  router.get('/version', controller.version);
  return router;
}

module.exports = { createSystemRoutes };
