// Chặn API khi chưa đăng nhập → 401 JSON.
// Dùng: router.get('/account/orders', requireLogin, controller.listOrders)
const { sendError } = require('../utils/response');

// req.accountLocked do refreshSessionUser gắn khi tài khoản vừa bị khóa
const MSG_LOCKED = 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Trekaholic để được hỗ trợ.';

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return sendError(res, 401, req.accountLocked ? MSG_LOCKED : 'Vui lòng đăng nhập');
  }
  next();
}

module.exports = requireLogin;
