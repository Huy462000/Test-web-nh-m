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

module.exports = {
  nodeEnv,
  isDev,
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
  // Mật khẩu chung của các tài khoản demo – chỉ scripts/seed.js dùng (giá trị ghi trong README)
  demoPassword: process.env.DEMO_PASSWORD || '',
};
