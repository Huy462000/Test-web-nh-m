// /api/account/... – dữ liệu của khách đang đăng nhập
const express = require('express');
const accountController = require('../controllers/account.controller');
const requireLogin = require('../middlewares/requireLogin');
const expireOrders = require('../middlewares/expireOrders');

const router = express.Router();

router.get('/account/orders/:maDon', requireLogin, expireOrders, accountController.getOrder);

module.exports = router;
