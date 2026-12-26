// Tài khoản đang dùng MẬT KHẨU TẠM do quản trị cấp (F17, phai_doi_mat_khau = 1):
// chặn các API cần đăng nhập cho tới khi đổi mật khẩu → 403 JSON.
// Gắn trong src/routes/index.routes.js, NGAY SAU refreshSessionUser (cờ trong phiên đã được đọc lại từ CSDL).
//
// Vẫn cho đi tiếp:
//   - PUT /api/account/password  (đổi mật khẩu – chính là việc cần làm)
//   - GET /api/auth/me, POST /api/auth/logout
//   - các API công khai (xem tour, giỏ hàng, tư vấn…) vì ai chưa đăng nhập cũng dùng được.
// Chặn: /api/admin/..., /api/account/..., /api/bookings/..., /api/payment/:maDon
//   (riêng vnpay-return / vnpay-ipn do VNPay gọi, không dùng phiên nên không bị ảnh hưởng).
const { sendError } = require('../utils/response');

const MSG = 'Bạn cần đổi mật khẩu tạm trước khi tiếp tục';
const PROTECTED = /^\/(admin|account|bookings)(\/|$)/;

function requirePasswordChange(req, res, next) {
  const user = req.session && req.session.user;
  if (!user || !user.phai_doi_mat_khau) return next();

  // req.path ở đây tính từ sau /api (router gắn tại /api)
  if (req.method === 'PUT' && req.path === '/account/password') return next();
  const isPayment = /^\/payment\//.test(req.path) && !/^\/payment\/vnpay-(return|ipn)$/.test(req.path);
  if (PROTECTED.test(req.path) || isPayment) return sendError(res, 403, MSG);
  next();
}

module.exports = requirePasswordChange;
