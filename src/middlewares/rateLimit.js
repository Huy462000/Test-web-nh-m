// Bộ giới hạn số lần gửi dùng chung – không dùng thư viện ngoài (thêm 2026-12-27, L09).
// Mỗi phiên (session) và mỗi địa chỉ IP chỉ được gửi tối đa `max` lần trong `windowMs`.
//   - Đếm theo session: req.session[<tên>] (mảng thời điểm đã gửi).
//   - Đếm theo IP: Map trong bộ nhớ (bot không giữ cookie vẫn bị chặn).
//     Map mất khi khởi động lại server – chấp nhận được cho đồ án (L16).
// Cách dùng:
//   const limiter = makeRateLimiter({ name: 'forgotTimes', max: 5, windowMs: 15 * 60 * 1000 });
//   router.post('/...', limiter.check, controller.xyz);   // quá giới hạn → 429
//   // trong controller, sau khi xử lý xong: limiter.record(req);
// Middleware chỉ KIỂM TRA; controller tự gọi record() để quyết định lần nào được tính.
const { sendError } = require('../utils/response');

const DEFAULT_MESSAGE = 'Bạn gửi quá nhiều yêu cầu, vui lòng thử lại sau ít phút';

function makeRateLimiter({ name, max, windowMs, message = DEFAULT_MESSAGE }) {
  const ipTimes = new Map(); // ip → [thời điểm gửi, ...] (mỗi bộ giới hạn một Map riêng)

  // Chỉ giữ lại các mốc còn trong khoảng thời gian giới hạn
  const recent = (times, now) => (Array.isArray(times) ? times.filter((t) => now - t < windowMs) : []);

  function check(req, res, next) {
    const now = Date.now();
    const bySession = recent(req.session && req.session[name], now);
    const byIp = recent(ipTimes.get(req.ip), now);
    if (bySession.length >= max || byIp.length >= max) return sendError(res, 429, message);
    return next();
  }

  /** Ghi nhận một lần gửi cho session và IP hiện tại. */
  function record(req) {
    const now = Date.now();
    if (req.session) req.session[name] = [...recent(req.session[name], now), now];
    ipTimes.set(req.ip, [...recent(ipTimes.get(req.ip), now), now]);

    // Dọn IP không còn mốc nào, tránh Map lớn dần
    for (const [ip, times] of ipTimes) {
      if (!recent(times, now).length) ipTimes.delete(ip);
    }
  }

  return { check, record };
}

module.exports = { makeRateLimiter };
