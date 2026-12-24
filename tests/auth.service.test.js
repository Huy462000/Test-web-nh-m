// Test phần kiểm tra dữ liệu của chức năng tài khoản (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { isEmail, isPhone, isStrongPassword, isSafeNext } = require('../src/utils/validators');
const { validateRegister, hashToken, escapeHtml } = require('../src/services/auth.service');
const requireRole = require('../src/middlewares/requireRole');
const requireLogin = require('../src/middlewares/requireLogin');

test('Email và số điện thoại', () => {
  assert.equal(isEmail('khach1@trekaholic.local'), true);
  assert.equal(isEmail('khach1@trekaholic'), false);
  assert.equal(isEmail('co khoang@trang.vn'), false);
  assert.equal(isPhone('0900000011'), true);
  assert.equal(isPhone('900000011'), false);
  assert.equal(isPhone('09000000111'), false);
  assert.equal(isPhone('09000a0011'), false);
});

test('Mật khẩu: ≥ 8 ký tự, có chữ và số, ≤ 72 byte', () => {
  assert.equal(isStrongPassword('Trekaholic@2026'), true);  // mật khẩu demo
  assert.equal(isStrongPassword('abc12345'), true);
  assert.equal(isStrongPassword('abc123'), false);           // ngắn
  assert.equal(isStrongPassword('abcdefgh'), false);         // không có số
  assert.equal(isStrongPassword('12345678'), false);         // không có chữ
  assert.equal(isStrongPassword('a1' + 'x'.repeat(71)), false); // quá 72 byte
  assert.equal(isStrongPassword(12345678), false);
});

test('Đường dẫn next chỉ nhận nội bộ (BR-09)', () => {
  assert.equal(isSafeNext('/tours?cap_do=de'), true);
  assert.equal(isSafeNext('//evil.com'), false);
  assert.equal(isSafeNext('/\\evil.com'), false);
  assert.equal(isSafeNext('https://evil.com'), false);
  assert.equal(isSafeNext(''), false);
});

test('Form đăng ký: chuẩn hóa và báo lỗi từng ô', () => {
  const ok = validateRegister({ ho_ten: '  Nguyễn   Văn A ', email: ' AN@Example.COM ', so_dien_thoai: '0901 234 567', mat_khau: 'matkhau123' });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.data.hoTen, 'Nguyễn Văn A');
  assert.equal(ok.data.email, 'an@example.com');
  assert.equal(ok.data.soDienThoai, '0901234567');

  const bad = validateRegister({ ho_ten: 'A', email: 'sai', so_dien_thoai: '123', mat_khau: 'abc' });
  assert.deepEqual(Object.keys(bad.errors).sort(), ['email', 'ho_ten', 'mat_khau', 'so_dien_thoai']);

  // Gửi kiểu lạ (mảng, số) không làm sập server
  const weird = validateRegister({ ho_ten: ['x'], email: 1, so_dien_thoai: null });
  assert.equal(Object.keys(weird.errors).length, 4);
});

test('Token đặt lại mật khẩu được băm SHA-256 (64 ký tự hex)', () => {
  const h = hashToken('abc');
  assert.match(h, /^[a-f0-9]{64}$/);
  assert.equal(h, hashToken('abc'));
  assert.notEqual(h, hashToken('abd'));
});

test('Tên trong email được thoát ký tự HTML', () => {
  assert.equal(escapeHtml('<b>An</b>'), '&lt;b&gt;An&lt;/b&gt;');
});

// Giả lập req/res tối thiểu để thử middleware
function runMiddleware(mw, sessionUser) {
  const req = { session: sessionUser ? { user: sessionUser } : {} };
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  let passed = false;
  mw(req, res, () => { passed = true; });
  return { passed, status: res.statusCode, body: res.body };
}

test('requireLogin: chưa đăng nhập → 401', () => {
  assert.equal(runMiddleware(requireLogin, null).status, 401);
  assert.equal(runMiddleware(requireLogin, { id: 1, vai_tro: 'khach' }).passed, true);
});

test('requireRole: sai vai trò → 403, đúng vai trò → đi tiếp', () => {
  const adminOnly = requireRole('quan_tri');
  const staff = requireRole('quan_tri', 'dieu_hanh');
  assert.equal(runMiddleware(adminOnly, null).status, 401);
  assert.equal(runMiddleware(adminOnly, { vai_tro: 'dieu_hanh' }).status, 403);
  assert.equal(runMiddleware(adminOnly, { vai_tro: 'quan_tri' }).passed, true);
  assert.equal(runMiddleware(staff, { vai_tro: 'dieu_hanh' }).passed, true);
  assert.equal(runMiddleware(staff, { vai_tro: 'khach' }).status, 403);
  // Gõ sai tên vai trò ("admin") → báo lỗi ngay khi khai báo route
  assert.throws(() => requireRole('admin'));
});
