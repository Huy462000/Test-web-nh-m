// Gửi email bằng Nodemailer.
// Chưa cấu hình MAIL_USER / MAIL_PASS trong .env → không gửi mà in nội dung ra terminal
// (tiện chạy thử trên máy, ví dụ lấy link đặt lại mật khẩu).
const nodemailer = require('nodemailer');
const env = require('../config/env');

const isConfigured = Boolean(env.mail.user && env.mail.pass);

// Chỉ tạo "transporter" khi đã cấu hình
const transporter = isConfigured
  ? nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.port === 465, // cổng 465 dùng SSL
    auth: { user: env.mail.user, pass: env.mail.pass },
  })
  : null;

/**
 * Gửi 1 email. Trả true nếu gửi được (hoặc đã in ra terminal), false nếu gửi lỗi.
 * Không ném lỗi ra ngoài để API gọi hàm này không bị hỏng khi máy chủ mail có vấn đề.
 */
async function sendMail({ to, subject, text, html }) {
  if (!transporter) {
    console.log('\n===== [Email – chưa cấu hình Gmail, in ra terminal thay vì gửi] =====');
    console.log('Đến:     ', to);
    console.log('Tiêu đề: ', subject);
    console.log(text);
    console.log('=====================================================================\n');
    return true;
  }
  try {
    await transporter.sendMail({ from: env.mail.from, to, subject, text, html });
    return true;
  } catch (err) {
    console.error('[Lỗi gửi email]', err.message);
    return false;
  }
}

module.exports = { sendMail, isConfigured };
