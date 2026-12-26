// /api/admin/orders/... (đã qua requireLogin + requireRole('quan_tri','dieu_hanh'))
// Xem đơn và đổi trạng thái (hoàn thành / đã hoàn tiền – BR-02 "Nhân viên"): cả hai vai trò.
const express = require('express');
const orderController = require('../../controllers/admin/order.controller');
const expireOrders = require('../../middlewares/expireOrders');

const router = express.Router();

// expireOrders: đơn quá hạn giữ chỗ hiện đúng "Hết hạn" (BR-01)
router.get('/orders', expireOrders, orderController.list);
router.get('/orders/:maDon', expireOrders, orderController.getOne);
router.patch('/orders/:maDon/status', orderController.setStatus);

module.exports = router;
