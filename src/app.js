// Tạo và cấu hình ứng dụng Express (chưa mở cổng ở đây – xem server.js).
// Express làm 2 việc: phục vụ file giao diện trong public/ và trả JSON cho /api/...
const path = require('path');
const express = require('express');
const env = require('./config/env');
const { sessionMiddleware } = require('./config/session');
const apiRoutes = require('./routes/index.routes');
const { pageNotFound, errorHandler } = require('./middlewares/errorHandler');
const securityHeaders = require('./middlewares/securityHeaders');

const app = express();

// Chạy sau proxy (ngrok/HTTPS) thì tin proxy để có IP thật và biết request là HTTPS (TRUST_PROXY trong .env – L36).
// Mặc định false: chạy thẳng localhost không đọc header X-Forwarded-* (khách không giả được IP).
app.set('trust proxy', env.trustProxy);

// Không báo "X-Powered-By: Express" (đỡ lộ công nghệ server) + header bảo mật cho mọi phản hồi
app.disable('x-powered-by');
app.use(securityHeaders);

// Đọc dữ liệu JSON gửi lên API (giới hạn 100 KB cho an toàn)
app.use(express.json({ limit: '100kb' }));

// API: mọi đường dẫn bắt đầu bằng /api.
// Phiên đăng nhập (lưu trong MySQL – config/session.js) chỉ gắn cho /api:
// file tĩnh (css, js, ảnh) không cần phiên nên không phải đọc CSDL mỗi lần tải.
app.use('/api', sessionMiddleware, apiRoutes);

// Giao diện: file trong public/. extensions: ['html'] để /dang-nhap mở được dang-nhap.html
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

// Không có file nào khớp → trang 404.html; có lỗi → 500 (JSON cho /api, 500.html cho trang)
app.use(pageNotFound);
app.use(errorHandler);

module.exports = app;
