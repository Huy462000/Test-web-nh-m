// /api/admin/departures/... (đã qua requireLogin + requireRole('quan_tri','dieu_hanh'))
// Xem, sửa số chỗ / số khách tối thiểu, đổi trạng thái: cả hai vai trò (F26).
// Tạo đợt, hủy cả đợt: chỉ quan_tri (F22, BR-02). Đổi ngày/giá: service chỉ cho quan_tri.
// Xuất CSV người đi (F27): cả hai vai trò.
const express = require('express');
const departureController = require('../../controllers/admin/departure.controller');
const requireRole = require('../../middlewares/requireRole');
const expireOrders = require('../../middlewares/expireOrders');

const router = express.Router();

// expireOrders: dọn đơn quá hạn giữ chỗ để số "đã đặt" hiển thị đúng (BR-01)
router.get('/departures', expireOrders, departureController.list);
router.get('/departures/:id', expireOrders, departureController.getOne);
router.post('/departures', requireRole('quan_tri'), departureController.create);
router.put('/departures/:id', expireOrders, departureController.update);
router.patch('/departures/:id/status', departureController.setStatus);
// Hủy cả đợt: chỉ quan_tri (BR-02). expireOrders trước để đơn quá hạn đã thành het_han, không bị "hủy" nhầm.
router.post('/departures/:id/cancel', requireRole('quan_tri'), expireOrders, departureController.cancel);
// Danh sách người đi (F27): cả hai vai trò
router.get('/departures/:id/travelers.csv', departureController.exportTravelers);

module.exports = router;
