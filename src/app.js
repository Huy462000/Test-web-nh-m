// Tạo và cấu hình ứng dụng Express (chưa chạy server ở đây – xem server.js).
const path = require('path');
const express = require('express');
const session = require('express-session');
const env = require('./config/env');
const locals = require('./middlewares/locals');
const routes = require('./routes/index.routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Giao diện EJS nằm trong src/views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// File tĩnh: CSS, JS, ảnh trong thư mục public/
app.use(express.static(path.join(__dirname, '..', 'public')));

// Đọc dữ liệu form (POST) và JSON
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Phiên đăng nhập (lưu trong bộ nhớ khi phát triển)
app.use(session({
  name: 'trekaholic.sid',
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,       // JavaScript ở trình duyệt không đọc được cookie
    sameSite: 'lax',
    secure: !env.isDev,   // chỉ gửi qua HTTPS khi chạy thật
  },
}));

// Biến dùng chung cho mọi view (user, đường dẫn hiện tại…)
app.use(locals);

// Các đường dẫn của website
app.use(routes);

// Không khớp đường dẫn nào → 404; có lỗi → 500
app.use(notFound);
app.use(errorHandler);

module.exports = app;
