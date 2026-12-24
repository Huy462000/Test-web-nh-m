// Xử lý trang không tồn tại (404) và lỗi hệ thống (500).
const env = require('../config/env');

// Không có route nào khớp → trang 404
function notFound(req, res) {
  res.status(404).render('errors/404', { title: 'Không tìm thấy trang' });
}

// Có lỗi xảy ra ở bất kỳ đâu → ghi log và hiện trang 500 thân thiện.
// Express nhận ra hàm xử lý lỗi nhờ đủ 4 tham số (err, req, res, next).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[Lỗi hệ thống]', err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).render('errors/500', {
    title: 'Có lỗi xảy ra',
    // Chỉ hiện chi tiết lỗi khi đang phát triển, không lộ ra khi chạy thật
    errorDetail: env.isDev ? err.stack : null,
  });
}

module.exports = { notFound, errorHandler };
