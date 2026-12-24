// Chống CSRF theo "cách A" (docs/ARCHITECTURE.md mục 6), không dùng CSRF token:
//  1. Cookie session đặt sameSite = 'lax' (cấu hình trong app.js).
//  2. API ghi dữ liệu chỉ nhận JSON.
//  3. Header Origin (hoặc Referer) phải trùng địa chỉ website (APP_URL).
const env = require('../config/env');
const { sendError } = require('../utils/response');

const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];
const allowedOrigin = new URL(env.appUrl).origin; // ví dụ http://localhost:3000

// Lấy "origin" (giao thức + tên miền + cổng) của yêu cầu từ header Origin, thiếu thì dùng Referer
function getRequestOrigin(req) {
  const origin = req.get('Origin');
  if (origin) return origin;
  const referer = req.get('Referer');
  if (!referer) return null;
  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

function checkOrigin(req, res, next) {
  // GET chỉ đọc dữ liệu nên không cần kiểm tra
  if (!WRITE_METHODS.includes(req.method)) return next();

  if (getRequestOrigin(req) !== allowedOrigin) {
    return sendError(res, 403, 'Yêu cầu không hợp lệ');
  }

  // Ngoại lệ: API upload ảnh gửi multipart/form-data (vẫn phải qua kiểm tra Origin ở trên)
  if (!req.is('application/json') && !req.is('multipart/form-data')) {
    return sendError(res, 400, 'Dữ liệu phải gửi dạng JSON');
  }

  next();
}

module.exports = checkOrigin;
