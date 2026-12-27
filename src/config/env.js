// Đọc file .env một lần và gom cấu hình vào một object để các file khác dùng chung.
// Không ghi mật khẩu thật ở đây: giá trị thật nằm trong .env (không đưa lên GitHub).
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isDev = nodeEnv === 'development';

let sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (isDev) {
    // Chỉ dùng chuỗi tạm khi chạy thử trên máy; nhắc người dùng tạo .env
    sessionSecret = 'chuoi-tam-chi-dung-khi-phat-trien';
    console.warn('[Cảnh báo] Chưa có SESSION_SECRET trong .env – đang dùng chuỗi tạm (chỉ cho môi trường phát triển).');
  } else {
    // Môi trường thật mà thiếu khóa session thì dừng app để tránh lỗ hổng bảo mật
    throw new Error('Thiếu SESSION_SECRET trong file .env');
  }
}

/**
 * Đọc TRUST_PROXY (L36, thêm 2026-12-27): server chạy SAU proxy (ngrok, Nginx, host có HTTPS) thì
 * Express phải "tin" proxy để biết IP thật của khách (X-Forwarded-For) và request gốc là HTTPS (X-Forwarded-Proto).
 *   - bỏ trống / 0 / false → không tin proxy (chạy thẳng localhost) – mặc định
 *   - số nguyên (vd. 1)     → tin 1 lớp proxy gần nhất (ngrok chạy trên cùng máy: dùng 1)
 *   - chữ khác              → giữ nguyên cho Express (vd. "loopback", "10.0.0.0/8")
 * Không nhận "true" (tin MỌI proxy): khách tự gửi X-Forwarded-For giả là vượt được giới hạn số lần → coi như 1.
 */
function parseTrustProxy(value) {
  const v = String(value === undefined || value === null ? '' : value).trim().toLowerCase();
  if (v === '' || v === '0' || v === 'false') return false;
  if (/^\d+$/.test(v)) return Number(v);
  if (v === 'true') {
    console.warn('[Cảnh báo] TRUST_PROXY=true không an toàn – đang dùng TRUST_PROXY=1 (tin 1 lớp proxy).');
    return 1;
  }
  return v;
}

module.exports = {
  nodeEnv,
  isDev,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  parseTrustProxy, // xuất thêm để test
  port: Number(process.env.PORT) || 3000,
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  sessionSecret,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'trekaholic',
  },
  // Nghiệp vụ: số phút giữ chỗ (BR-01) và % ưu đãi khách cũ (BR-04)
  holdMinutes: Number(process.env.HOLD_MINUTES) || 15,
  loyaltyDiscountPercent: Number(process.env.LOYALTY_DISCOUNT_PERCENT) || 5,
  // Email (Nodemailer). Để trống MAIL_USER/MAIL_PASS thì mail.service in nội dung ra terminal.
  mail: {
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.MAIL_PORT) || 465,
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || 'Trekaholic <no-reply@trekaholic.local>',
  },
  // Đăng nhập (BR-09): sai 5 lần thì khóa 15 phút; link đặt lại mật khẩu sống 30 phút
  loginMaxFail: 5,
  loginLockMinutes: 15,
  resetMinutes: 30,
  // Giới hạn "Quên mật khẩu" (L09, thêm 2026-12-27): mỗi tài khoản tối đa 3 link trong 60 phút
  resetMaxPerUser: 3,
  resetWindowMinutes: 60,
  // Mật khẩu chung của các tài khoản demo – chỉ scripts/seed.js dùng (giá trị ghi trong README)
  demoPassword: process.env.DEMO_PASSWORD || '',
};
