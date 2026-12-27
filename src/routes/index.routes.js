// Gộp tất cả API. File này được gắn tại /api trong app.js,
// nên router.use(healthRoutes) ở đây tương ứng đường dẫn /api/health.
// Khi thêm chức năng mới (tours, auth, cart…), require file routes tương ứng và router.use() ở đây.
const express = require('express');
const checkOrigin = require('../middlewares/checkOrigin');
const refreshSessionUser = require('../middlewares/refreshSessionUser');
const requirePasswordChange = require('../middlewares/requirePasswordChange');
const { apiNotFound } = require('../middlewares/errorHandler');
const healthRoutes = require('./health.routes');
const toursRoutes = require('./tours.routes');
const authRoutes = require('./auth.routes');
const cartRoutes = require('./cart.routes');
const bookingRoutes = require('./booking.routes');
const accountRoutes = require('./account.routes');
const consultationRoutes = require('./consultation.routes');
const contentRoutes = require('./content.routes');
const adminRoutes = require('./admin/index.routes');

const router = express.Router();

// Mọi API ghi dữ liệu phải qua kiểm tra JSON + Origin (chống CSRF)
router.use(checkOrigin);

// Đọc lại tài khoản trong phiên: bị khóa → đăng xuất ngay; đổi vai trò → có hiệu lực ngay (F24)
router.use(refreshSessionUser);

// Đang dùng mật khẩu tạm do quản trị cấp → phải đổi mật khẩu trước (F17)
router.use(requirePasswordChange);

router.use(healthRoutes);
router.use(toursRoutes);   // /api/tours, /api/tours/:slug, /api/filters
router.use(authRoutes);    // /api/auth/...
router.use(cartRoutes);    // /api/gear, /api/cart, /api/cart/count
router.use(bookingRoutes); // /api/bookings
router.use(accountRoutes); // /api/account/...
router.use(consultationRoutes); // /api/consultations
router.use(contentRoutes); // /api/posts, /api/posts/:slug, /api/banners (F34, F35)
router.use('/admin', adminRoutes); // /api/admin/... (quản trị – đăng nhập + vai trò)

// Không khớp API nào → 404 dạng JSON
router.use(apiNotFound);

module.exports = router;
