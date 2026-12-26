// API đặt tour: POST /api/bookings, POST /api/bookings/:maDon/cancel (đã qua requireLogin)
const bookingService = require('../services/booking.service');
const { sendOk, sendError } = require('../utils/response');

// POST /api/bookings  { nguoi_di: [{ ho_ten, nam_sinh, so_dien_thoai, lien_he_khan_cap }], dong_y_mien_tru: true }
// Đợt, số người, trang bị lấy từ giỏ trong session – KHÔNG lấy từ body (BR-03, BR-08).
async function createBooking(req, res) {
  try {
    const result = await bookingService.createOrder({
      userId: req.session.user.id,
      cart: req.session.cart,
      body: req.body,
    });
    delete req.session.cart; // đặt xong thì làm trống giỏ
    return sendOk(res, result, 201);
  } catch (err) {
    if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
    throw err;
  }
}

// POST /api/bookings/:maDon/cancel  {} – khách tự hủy đơn đang chờ thanh toán (BR-02)
async function cancelBooking(req, res) {
  try {
    await bookingService.cancelPendingOrder(req.params.maDon, req.session.user.id);
    return sendOk(res, { message: 'Đã hủy đơn. Chỗ đã được mở lại cho khách khác.' });
  } catch (err) {
    if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
    throw err;
  }
}

module.exports = { createBooking, cancelBooking };
