// Test phần kiểm tra dữ liệu của trang tài khoản (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateProfile, validatePasswordChange, parseOrderQuery,
} = require('../src/services/account.service');

test('Hồ sơ hợp lệ: chuẩn hóa khoảng trắng, bỏ qua email gửi lên', () => {
  const { data, errors } = validateProfile({
    ho_ten: '  Nguyễn   Văn An ', so_dien_thoai: '0901 234.567', lien_he_khan_cap: '', email: 'doi@email.vn',
  });
  assert.deepEqual(errors, {});
  assert.equal(data.hoTen, 'Nguyễn Văn An');
  assert.equal(data.soDienThoai, '0901234567');
  assert.equal(data.lienHeKhanCap, null);
  assert.equal('email' in data, false);
});

test('Hồ sơ sai: họ tên ngắn, SĐT sai, liên hệ khẩn cấp quá dài', () => {
  const { errors } = validateProfile({ ho_ten: 'A', so_dien_thoai: '123', lien_he_khan_cap: 'x'.repeat(151) });
  assert.ok(errors.ho_ten);
  assert.ok(errors.so_dien_thoai);
  assert.ok(errors.lien_he_khan_cap);
  assert.ok(validateProfile({}).errors.so_dien_thoai);
});

test('Đổi mật khẩu: thiếu mật khẩu cũ, mật khẩu yếu, trùng mật khẩu cũ', () => {
  assert.ok(validatePasswordChange({ mat_khau_moi: 'MatKhau123' }).errors.mat_khau_cu);
  assert.ok(validatePasswordChange({ mat_khau_cu: 'Cu123456', mat_khau_moi: 'ngan1' }).errors.mat_khau_moi);
  assert.ok(validatePasswordChange({ mat_khau_cu: 'Cu123456', mat_khau_moi: '12345678' }).errors.mat_khau_moi);
  assert.match(validatePasswordChange({ mat_khau_cu: 'Same12345', mat_khau_moi: 'Same12345' }).errors.mat_khau_moi, /khác/);
  assert.deepEqual(validatePasswordChange({ mat_khau_cu: 'Cu123456', mat_khau_moi: 'Moi123456' }).errors, {});
});

test('Lọc và phân trang danh sách đơn: giá trị lạ → mặc định', () => {
  assert.deepEqual(parseOrderQuery({}), { trangThai: null, page: 1 });
  assert.deepEqual(parseOrderQuery({ trang_thai: 'hoan_thanh', page: '3' }), { trangThai: 'hoan_thanh', page: 3 });
  assert.deepEqual(parseOrderQuery({ trang_thai: "x' OR 1=1", page: '-2' }), { trangThai: null, page: 1 });
  assert.deepEqual(parseOrderQuery({ page: '0' }), { trangThai: null, page: 1 });
  assert.deepEqual(parseOrderQuery({ page: ['2'] }), { trangThai: null, page: 1 });
});
