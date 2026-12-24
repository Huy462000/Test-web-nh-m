// Xử lý "không tìm thấy" (404) và lỗi hệ thống (500).
// - Đường dẫn /api/... → trả JSON.
// - Đường dẫn trang web → trả file public/404.html hoặc public/500.html.
const path = require('path');
const env = require('../config/env');
const { sendError } = require('../utils/response');

const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');
const isApi = (req) => req.originalUrl.startsWith('/api');

// /api/... không có → 404 JSON
function apiNotFound(req, res) {
  sendError(res, 404, 'Không tìm thấy API');
}

// Trang không có (express.static không tìm thấy file) → 404.html
function pageNotFound(req, res) {
  res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html'));
}

// Có lỗi ở bất kỳ đâu. Express nhận ra hàm xử lý lỗi nhờ đủ 4 tham số (err, req, res, next).
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Lỗi do dữ liệu gửi lên (ví dụ JSON viết sai) có sẵn status 4xx
  const status = err.status && err.status < 500 ? err.status : 500;

  // Chỉ in chi tiết với lỗi hệ thống; lỗi 4xx do người dùng thì in 1 dòng ngắn
  if (status === 500) console.error('[Lỗi hệ thống]', err);
  else console.warn(`[${status}] ${req.method} ${req.originalUrl}: ${err.message}`);

  if (isApi(req)) {
    const message = status === 500 ? 'Hệ thống đang gặp sự cố' : 'Dữ liệu gửi lên không hợp lệ';
    // Chỉ gửi kèm chi tiết lỗi khi đang phát triển, không lộ ra khi chạy thật
    if (env.isDev && status === 500) {
      return res.status(500).json({ success: false, message, detail: err.message });
    }
    return sendError(res, status, message);
  }

  res.status(status).sendFile(path.join(PUBLIC_DIR, status === 404 ? '404.html' : '500.html'));
}

module.exports = { apiNotFound, pageNotFound, errorHandler };
