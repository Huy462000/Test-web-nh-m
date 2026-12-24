// Cấu hình phiên đăng nhập (express-session) và nơi lưu phiên.
// Phiên lưu trong bảng `sessions` của MySQL (thư viện express-mysql-session)
// → khởi động lại server không bị đăng xuất.
const session = require('express-session');
const MySQLStoreFactory = require('express-mysql-session');
const env = require('./env');
const { pool } = require('./db');

const MySQLStore = MySQLStoreFactory(session);

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Dùng chung pool mysql2 của ứng dụng (không mở thêm pool riêng)
const store = new MySQLStore({
  expiration: ONE_DAY_MS,            // phiên không hoạt động quá 1 ngày thì hết hạn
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
    secure: !env.isDev,   // chỉ gửi qua HTTPS khi chạy thật
  },
});

module.exports = { sessionMiddleware, store };
