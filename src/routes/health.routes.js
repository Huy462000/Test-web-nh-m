// /api/health – kiểm tra server
const express = require('express');
const env = require('../config/env');
const healthController = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', healthController.getHealth);

// Kiểm tra kết nối MySQL: chỉ bật khi phát triển
if (env.isDev) {
  router.get('/health/db', healthController.getDatabaseHealth);
}

module.exports = router;
