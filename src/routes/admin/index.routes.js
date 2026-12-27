// Gộp các API trang quản trị, gắn dưới /api/admin (index.routes.js).
// Mọi API ở đây phải đăng nhập (401).
// Thứ tự quan trọng (cập nhật 2026-12-27 – vai trò Marketing):
//   1. Nhóm nội dung (bài viết, banner, đánh giá): mỗi route tự kiểm tra requireRole('quan_tri','marketing').
//   2. Sau đó chốt chặn requireRole('quan_tri','dieu_hanh') cho mọi API vận hành còn lại
//      → Marketing gọi API vận hành bị 403; khách → 403.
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
const postsRoutes = require('./posts.routes');
const bannersRoutes = require('./banners.routes');

const router = express.Router();

router.use(requireLogin);

// 1. Nội dung – Quản trị + Marketing
router.use(postsRoutes);      // /api/admin/posts/... (bài viết – F34)
router.use(bannersRoutes);    // /api/admin/banners/... (banner trang chủ – F35)
router.use(reviewsRoutes);    // /api/admin/reviews/... (đánh giá – F38)

// 2. Vận hành – Quản trị + Điều hành
router.use(requireRole('quan_tri', 'dieu_hanh'));
router.use(toursRoutes);      // /api/admin/tours/...
router.use(departuresRoutes); // /api/admin/departures/...
router.use(ordersRoutes);     // /api/admin/orders/...
router.use(consultationsRoutes); // /api/admin/consultations/...
router.use(usersRoutes);      // /api/admin/users/... (chỉ quan_tri)
router.use(requestsRoutes);   // /api/admin/requests/... (yêu cầu hủy/dời – F32)
router.use(reportsRoutes);    // /api/admin/dashboard, /api/admin/reports/... (thống kê chỉ quan_tri)

module.exports = router;
