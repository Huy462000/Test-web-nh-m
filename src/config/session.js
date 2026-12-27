// Cấu hình phiên đăng nhập (express-session) và nơi lưu phiên.
// Phiên lưu trong bảng `sessions` của MySQL (thư viện express-mysql-session)
// → khởi động lại server không bị đăng xuất.
const session = require('express-session');
const MySQLStoreFactory = require('express-mysql-session');
const env = require('./env');
const { pool } = require('./db');

const MySQLStore = MySQLStoreFactory(session);

// Phiên sống 7 ngày (cập nhật 2026-12-26): đóng trình duyệt không mất đăng nhập và giỏ hàng.
// Cookie có maxAge thì thư viện lưu phiên dùng luôn thời điểm hết hạn của cookie cho dòng trong bảng sessions.
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Dùng chung pool mysql2 của ứng dụng (không mở thêm pool riêng)
const store = new MySQLStore({
  expiration: SESSION_MAX_AGE_MS,    // dự phòng khi phiên không có hạn cookie: 7 ngày
  clearExpired: true,                // tự xóa phiên hết hạn trong bảng
  checkExpirationInterval: 15 * 60 * 1000, // 15 phút kiểm tra 1 lần
  createDatabaseTable: true,         // máy chưa chạy lại db:schema thì thư viện tự tạo bảng sessions
}, pool);

// Không kết nối được MySQL lúc khởi động: chỉ cảnh báo, các trang tĩnh vẫn chạy
store.onReady().catch((err) => {
  console.warn('[Cảnh báo] Chưa dùng được bảng sessions trong MySQL:', err.code || err.message);
});

const sessionMiddleware = session({
  name: 'trekaholic.sid',
  secret: env.sessionSecret,
  store,
  resave: false,
  saveUninitialized: false,  // chỉ tạo phiên (và ghi CSDL) khi có dữ liệu, ví dụ lúc đăng nhập
  cookie: {
    httpOnly: true,       // JavaScript ở trình duyệt không đọc được cookie
    sameSite: 'lax',      // trang web khác gửi POST sang sẽ không kèm cookie (chống CSRF)
    // 'auto' (cập nhật 2026-12-27 – L36): request là HTTPS thì cookie có cờ Secure (chỉ gửi qua HTTPS);
    // request http (localhost) thì không có cờ → đăng nhập vẫn chạy. Trước đây `secure: !isDev`:
    // NODE_ENV=production mà chạy http thì cookie không được gửi → không đăng nhập được.
    // Sau ngrok/proxy HTTPS: đặt TRUST_PROXY=1 trong .env để server biết request gốc là HTTPS (app.js).
    secure: 'auto',
    // Hết hạn sau 7 ngày kể từ lần phiên được ghi gần nhất (đăng nhập, sửa giỏ…); đóng trình duyệt vẫn giữ.
    // Không bật rolling để mỗi lần gọi API không phải gửi lại cookie và ghi CSDL.
    maxAge: SESSION_MAX_AGE_MS,
  },
});

module.exports = { sessionMiddleware, store };
