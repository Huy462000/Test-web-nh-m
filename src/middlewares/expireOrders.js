// Chuyển các đơn 'cho_thanh_toan' quá hạn giữ chỗ sang 'het_han' trước khi vào API (BR-01).
// Không dùng cronjob: middleware này gắn cho các API liên quan (tour, giỏ hàng, đặt tour, tài khoản, quản trị).
// Số chỗ trống vẫn luôn đúng kể cả khi middleware chưa chạy, vì câu BR-01 đã bỏ qua đơn hết hạn.
const bookingService = require('../services/booking.service');

async function expireOrders(req, res, next) {
  try {
    await bookingService.expireOverdueOrders();
  } catch (err) {
    // Lỗi ở đây không được làm hỏng trang khách đang xem → ghi log rồi cho đi tiếp
    console.error('[expireOrders]', err.message);
  }
  next();
}

module.exports = expireOrders;
