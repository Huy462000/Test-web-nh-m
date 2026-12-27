// Chống spam form tư vấn (F07) – không dùng thư viện ngoài.
// Mỗi phiên (session) và mỗi địa chỉ IP chỉ gửi được tối đa 3 lần trong 10 phút.
// Cập nhật 2026-12-27: phần đếm chuyển sang bộ giới hạn dùng chung rateLimit.js (cùng hành vi cũ).
// Middleware chỉ KIỂM TRA; controller gọi recordConsultation(req) sau khi lưu thành công
// để lần gửi bị lỗi (sai dữ liệu) không bị tính.
const { makeRateLimiter } = require('./rateLimit');

const limiter = makeRateLimiter({ name: 'consultTimes', max: 3, windowMs: 10 * 60 * 1000 });

module.exports = { limitConsultation: limiter.check, recordConsultation: limiter.record };
