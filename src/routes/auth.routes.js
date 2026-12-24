// /api/auth/... – đăng ký, đăng nhập, đăng xuất, quên mật khẩu (F05, F06)
// Các POST đã được checkOrigin (index.routes.js) kiểm tra JSON + Origin.
const express = require('express');
const authController = require('../controllers/auth.controller');
const requireLogin = require('../middlewares/requireLogin');

const router = express.Router();

router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', requireLogin, authController.me);
router.post('/auth/forgot-password', authController.forgotPassword);
router.post('/auth/reset-password', authController.resetPassword);

module.exports = router;
