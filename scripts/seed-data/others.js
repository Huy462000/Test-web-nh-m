// Dữ liệu mẫu khác: trang bị thuê, tài khoản demo, yêu cầu tư vấn.
// Tất cả là dữ liệu GIẢ (tên, số điện thoại, email không có thật).
// Mật khẩu KHÔNG ghi ở đây: seed.js lấy từ biến DEMO_PASSWORD trong .env rồi mã hóa bằng bcrypt.

const gear = [
  { ten: 'Gậy trekking', gia_thue: 50000, mo_ta: 'Cặp gậy nhôm gấp gọn, chỉnh được độ dài' },
  { ten: 'Balo 40L', gia_thue: 80000, mo_ta: 'Balo trekking có đai hông và áo trùm mưa' },
  { ten: 'Lều riêng 2 người', gia_thue: 150000, mo_ta: 'Lều 2 lớp chống mưa, dùng riêng cho nhóm của bạn' },
  { ten: 'Túi ngủ', gia_thue: 70000, mo_ta: 'Túi ngủ giữ ấm tới 5°C' },
  { ten: 'Đèn đội đầu', gia_thue: 30000, mo_ta: 'Đèn LED kèm pin sạc' },
  { ten: 'Áo mưa', gia_thue: 20000, mo_ta: 'Áo mưa poncho trùm được cả balo' },
];

// key dùng nội bộ trong seed.js để gắn đơn mẫu với đúng tài khoản
const users = [
  { key: 'admin', ho_ten: 'Quản trị Trekaholic', email: 'admin@trekaholic.local', so_dien_thoai: '0900000001', vai_tro: 'quan_tri', lien_he_khan_cap: null },
  { key: 'dieuhanh', ho_ten: 'Điều hành Trekaholic', email: 'dieuhanh@trekaholic.local', so_dien_thoai: '0900000002', vai_tro: 'dieu_hanh', lien_he_khan_cap: null },
  { key: 'marketing', ho_ten: 'Marketing Trekaholic', email: 'marketing@trekaholic.local', so_dien_thoai: '0900000003', vai_tro: 'marketing', lien_he_khan_cap: null },
  { key: 'khach1', ho_ten: 'Nguyễn Văn An', email: 'khach1@trekaholic.local', so_dien_thoai: '0900000011', vai_tro: 'khach', lien_he_khan_cap: 'Nguyễn Thị Bình – 0900000111' },
  { key: 'khach2', ho_ten: 'Trần Thị Cúc', email: 'khach2@trekaholic.local', so_dien_thoai: '0900000012', vai_tro: 'khach', lien_he_khan_cap: 'Trần Văn Dũng – 0900000112' },
];

// tour_slug: tour khách quan tâm (null = hỏi chung)
const consultations = [
  { ho_ten: 'Lê Minh Khoa', so_dien_thoai: '0900000021', email: 'khoa.demo@example.com', tour_slug: 'ta-xua-song-lung-khung-long', so_nguoi_du_kien: 4, noi_dung: 'Nhóm mình 4 người, mới đi Hàm Lợn một lần thì đi Tà Xùa được không?', trang_thai: 'moi' },
  { ho_ten: 'Công ty Demo ABC', so_dien_thoai: '0900000022', email: 'nhansu.demo@example.com', tour_slug: null, so_nguoi_du_kien: 30, noi_dung: 'Công ty cần tour teambuilding 2 ngày cho 30 người gần TP.HCM, nhờ tư vấn lịch riêng.', trang_thai: 'moi' },
  { ho_ten: 'Phạm Thu Hà', so_dien_thoai: '0900000023', email: null, tour_slug: 'camping-ho-tri-an', so_nguoi_du_kien: 3, noi_dung: 'Bé nhà mình 6 tuổi đi cắm trại hồ Trị An được không?', trang_thai: 'da_xu_ly' },
];

module.exports = { gear, users, consultations };
