// Định dạng tiền ở server (dùng trong email): 3290000 → "3.290.000đ".
// Tự chèn dấu chấm, không phụ thuộc dữ liệu ngôn ngữ của Node (bản Node rút gọn có thể thiếu 'vi-VN').
function formatVND(amount) {
  const n = Math.round(Number(amount) || 0);
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
}

module.exports = { formatVND };
