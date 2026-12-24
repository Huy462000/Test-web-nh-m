// Đường dẫn trang chủ (và trang kiểm tra khi phát triển)
const express = require('express');
const env = require('../config/env');
const homeController = require('../controllers/home.controller');

const router = express.Router();

router.get('/', homeController.showHome);

// Hai trang dưới chỉ bật khi NODE_ENV=development
if (env.isDev) {
  router.get('/kiem-tra-csdl', homeController.checkDatabase);
  router.get('/thu-loi-500', homeController.throwTestError);
}

module.exports = router;
