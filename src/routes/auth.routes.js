// /api/auth/... – đăng ký, đăng nhập, đăng xuất, quên mật khẩu (F05, F06)
// Các POST đã được checkOrigin (index.routes.js) kiểm tra JSON + Origin.
const express = require('express');
const authController = require('../controllers/auth.controller');
const requireLogin = require('../middlewares/requireLogin');

const router = express.Router();

router.post('/auth/register', authController.register);
// Đăng nhập: mỗi IP/phiên tối đa 20 lần SAI / 15 phút → 429 (L38)
router.post('/auth/login', authController.loginLimiter.check, authController.login);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', requireLogin, authController.me);
// Quên mật khẩu: mỗi IP/phiên tối đa 5 lần / 15 phút → 429 (L09)
router.post('/auth/forgot-password', authController.forgotLimiter.check, authController.forgotPassword);
router.post('/auth/reset-password', authController.resetPassword);

module.exports = router;
