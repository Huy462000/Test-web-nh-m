// Gộp các API trang quản trị, gắn dưới /api/admin (index.routes.js).
// Mọi API ở đây phải đăng nhập (401) và là quan_tri hoặc dieu_hanh (khách → 403).
// Các route chỉ dành cho quan_tri thêm requireRole('quan_tri') ở file con.
const express = require('express');
const requireLogin = require('../../middlewares/requireLogin');
const requireRole = require('../../middlewares/requireRole');
const toursRoutes = require('./tours.routes');
const departuresRoutes = require('./departures.routes');

const router = express.Router();

router.use(requireLogin, requireRole('quan_tri', 'dieu_hanh'));
router.use(toursRoutes);      // /api/admin/tours/...
router.use(departuresRoutes); // /api/admin/departures/...

module.exports = router;
