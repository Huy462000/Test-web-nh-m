// API công khai: bài viết (F34) và banner trang chủ (F35). Chỉ đọc, không cần đăng nhập.
const express = require('express');
const contentController = require('../controllers/content.controller');

const router = express.Router();

router.get('/posts', contentController.listPosts);
router.get('/posts/:slug', contentController.getPost);
router.get('/banners', contentController.listBanners);

module.exports = router;
