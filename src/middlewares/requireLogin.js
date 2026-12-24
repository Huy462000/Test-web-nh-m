// Chặn API khi chưa đăng nhập → 401 JSON.
// Dùng: router.get('/account/orders', requireLogin, controller.listOrders)
const { sendError } = require('../utils/response');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return sendError(res, 401, 'Vui lòng đăng nhập');
  }
  next();
}

module.exports = requireLogin;
