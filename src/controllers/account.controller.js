// API tài khoản khách: GET /api/account/orders/:maDon (đã qua requireLogin)
// Các API hồ sơ, danh sách đơn, lịch sử, yêu cầu hủy/dời sẽ thêm ở F08 và Bước 8.
const bookingService = require('../services/booking.service');
const { sendOk, sendError } = require('../utils/response');

// GET /api/account/orders/:maDon – chỉ xem được đơn của chính mình (đơn người khác → 404)
async function getOrder(req, res) {
  const order = await bookingService.getOrderForUser(req.params.maDon, req.session.user.id);
  if (!order) return sendError(res, 404, 'Không tìm thấy đơn');
  return sendOk(res, order);
}

module.exports = { getOrder };
