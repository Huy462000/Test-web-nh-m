// Các hàm kiểm tra dữ liệu đầu vào dùng chung (server). Trả về true/false.

// Email dạng đơn giản: có 1 dấu @, có dấu chấm sau @, không có khoảng trắng; tối đa 150 ký tự (cột nguoi_dung.email)
function isEmail(value) {
  return typeof value === 'string' && value.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng 0 (ví dụ 0901234567)
function isPhone(value) {
  return typeof value === 'string' && /^0\d{9}$/.test(value);
}

// Mật khẩu: ít nhất 8 ký tự, có cả chữ và số.
// bcrypt chỉ dùng 72 byte đầu nên giới hạn 72 byte để 2 mật khẩu khác nhau không bị coi là một.
function isStrongPassword(value) {
  return typeof value === 'string'
    && value.length >= 8
    && Buffer.byteLength(value, 'utf8') <= 72
    && /\p{L}/u.test(value)
    && /\d/.test(value);
}

// Đường dẫn chuyển về sau đăng nhập (BR-09): chỉ nhận đường dẫn nội bộ.
// "/tours" được; "//evil.com", "/\evil.com", "https://evil.com" bị từ chối.
function isSafeNext(value) {
  return typeof value === 'string'
    && value.startsWith('/')
    && !value.startsWith('//')
    && !value.startsWith('/\\')
    && !/[\r\n]/.test(value);
}

module.exports = { isEmail, isPhone, isStrongPassword, isSafeNext };
