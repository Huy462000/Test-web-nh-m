// BR-05: cấp độ tour theo quãng đường (km) và độ cao tích lũy (m).
// Dễ: dưới 10 km và dưới 500 m; Trung bình: 10–20 km hoặc 500–1.000 m; Khó: trên 20 km hoặc trên 1.000 m.
// Hai chỉ số rơi vào hai mức khác nhau thì lấy mức cao hơn.
// Dùng chung cho scripts/seed.js (kiểm tra dữ liệu mẫu) và trang quản trị (tự tính, không cho nhập tay).
const LEVELS = ['de', 'trung_binh', 'kho'];

function levelOf(km, gain) {
  const byKm = km < 10 ? 0 : km <= 20 ? 1 : 2;
  const byGain = gain < 500 ? 0 : gain <= 1000 ? 1 : 2;
  return LEVELS[Math.max(byKm, byGain)];
}

module.exports = { levelOf, LEVELS };
