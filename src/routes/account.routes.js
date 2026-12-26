// /api/account/... – dữ liệu của khách đang đăng nhập (F08, F13, BR-06)
// PUT đã được checkOrigin (index.routes.js) kiểm tra JSON + Origin.
const express = require('express');
const accountController = require('../controllers/account.controller');
const requireLogin = require('../middlewares/requireLogin');
const expireOrders = require('../middlewares/expireOrders');

const router = express.Router();

router.get('/account/profile', requireLogin, accountController.getProfile);
router.put('/account/profile', requireLogin, accountController.updateProfile);
router.put('/account/password', requireLogin, accountController.changePassword);
router.get('/account/orders', requireLogin, expireOrders, accountController.listOrders);
router.get('/account/orders/:maDon', requireLogin, expireOrders, accountController.getOrder);
router.get('/account/trips', requireLogin, accountController.listTrips);

module.exports = router;
