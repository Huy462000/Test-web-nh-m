// /api/gear, /api/cart – giỏ hàng (khách chưa đăng nhập vẫn dùng được – BR-08)
const express = require('express');
const cartController = require('../controllers/cart.controller');
const expireOrders = require('../middlewares/expireOrders');

const router = express.Router();

router.get('/gear', cartController.listGear);
router.get('/cart/count', cartController.countCart);          // chỉ đọc session, không cần dọn đơn
router.get('/cart', expireOrders, cartController.getCart);
router.put('/cart', expireOrders, cartController.putCart);
router.delete('/cart', cartController.clearCart);

module.exports = router;
