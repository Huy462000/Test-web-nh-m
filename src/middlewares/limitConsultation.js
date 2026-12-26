// Chống spam form tư vấn (F07) – không dùng thư viện ngoài.
// Mỗi phiên (session) và mỗi địa chỉ IP chỉ gửi được tối đa MAX_SENDS lần trong WINDOW_MS.
//   - Đếm theo session: req.session.consultTimes (mảng thời điểm đã gửi).
//   - Đếm theo IP: Map trong bộ nhớ (bot không giữ cookie vẫn bị chặn).
//     Map mất khi khởi động lại server – chấp nhận được cho đồ án.
// Middleware chỉ KIỂM TRA; controller gọi recordConsultation(req) sau khi lưu thành công
// để lần gửi bị lỗi (sai dữ liệu) không bị tính.
const { sendError } = require('../utils/response');

const MAX_SENDS = 3;
const WINDOW_MS = 10 * 60 * 1000; // 10 phút

const ipTimes = new Map(); // ip → [thời điểm gửi, ...]

// Chỉ giữ lại các mốc còn trong 10 phút gần nhất
const recent = (times, now) => (Array.isArray(times) ? times.filter((t) => now - t < WINDOW_MS) : []);

function limitConsultation(req, res, next) {
  const now = Date.now();
  const bySession = recent(req.session.consultTimes, now);
  const byIp = recent(ipTimes.get(req.ip), now);
  if (bySession.length >= MAX_SENDS || byIp.length >= MAX_SENDS) {
    return sendError(res, 429, 'Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau ít phút');
  }
  return next();
}

/** Ghi nhận một lần gửi thành công cho session và IP hiện tại. */
function recordConsultation(req) {
  const now = Date.now();
  req.session.consultTimes = [...recent(req.session.consultTimes, now), now];
  ipTimes.set(req.ip, [...recent(ipTimes.get(req.ip), now), now]);

  // Dọn IP không còn mốc nào trong 10 phút, tránh Map lớn dần
  for (const [ip, times] of ipTimes) {
    if (!recent(times, now).length) ipTimes.delete(ip);
  }
}

module.exports = { limitConsultation, recordConsultation };
