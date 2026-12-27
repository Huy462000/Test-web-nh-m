// Gộp các API trang quản trị, gắn dưới /api/admin (index.routes.js).
// Mọi API ở đây phải đăng nhập (401) và là quan_tri hoặc dieu_hanh (khách → 403).
// Các route chỉ dành cho quan_tri thêm requireRole('quan_tri') ở file con.
const express = require('express');
const requireLogin = require('../../middlewares/requireLogin');
const requireRole = require('../../middlewares/requireRole');
const toursRoutes = require('./tours.routes');
const departuresRoutes = require('./departures.routes');
const ordersRoutes = require('./orders.routes');
const consultationsRoutes = require('./consultations.routes');
const usersRoutes = require('./users.routes');
const reportsRoutes = require('./reports.routes');
const requestsRoutes = require('./requests.routes');
const reviewsRoutes = require('./reviews.routes');

const router = express.Router();

router.use(requireLogin, requireRole('quan_tri', 'dieu_hanh'));
router.use(toursRoutes);      // /api/admin/tours/...
router.use(departuresRoutes); // /api/admin/departures/...
router.use(ordersRoutes);     // /api/admin/orders/...
router.use(consultationsRoutes); // /api/admin/consultations/...
router.use(usersRoutes);      // /api/admin/users/... (chỉ quan_tri)
router.use(requestsRoutes);   // /api/admin/requests/... (yêu cầu hủy/dời – F32)
router.use(reviewsRoutes);    // /api/admin/reviews/... (đánh giá – F38, chỉ quan_tri)
router.use(reportsRoutes);    // /api/admin/dashboard, /api/admin/reports/... (thống kê chỉ quan_tri)

module.exports = router;
