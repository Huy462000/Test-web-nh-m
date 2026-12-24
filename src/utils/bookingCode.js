// Sinh mã đặt chỗ dạng TRK-XXXXXXXX (BR-07).
// 8 ký tự gồm chữ in hoa và số, chọn ngẫu nhiên bằng thư viện crypto có sẵn của Node.js
// (không đoán trước được, không tăng dần). Việc kiểm tra trùng trong CSDL do nơi gọi hàm này làm.
const crypto = require('crypto');

const KY_TU = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generateBookingCode() {
  let code = '';
  for (let i = 0; i < 8; i++) {
    // crypto.randomInt cho số ngẫu nhiên an toàn trong khoảng [0, 36)
    code += KY_TU[crypto.randomInt(KY_TU.length)];
  }
  return `TRK-${code}`;
}

module.exports = { generateBookingCode };
