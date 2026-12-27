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

/* ---- L09: giới hạn "Quên mật khẩu" (thêm 2026-12-27) ---- */
const { makeRateLimiter } = require('../src/middlewares/rateLimit');
const { canSendResetLink } = require('../src/services/auth.service');
const securityHeaders = require('../src/middlewares/securityHeaders');

// Gọi middleware giới hạn với 1 request giả (session + ip)
function runLimiter(limiter, req) {
  const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
  let passed = false;
  limiter.check(req, res, () => { passed = true; });
  return { passed, status: res.statusCode };
}

test('rateLimit: quá số lần theo phiên hoặc theo IP → 429', () => {
  const limiter = makeRateLimiter({ name: 'testTimes', max: 2, windowMs: 60 * 1000 });
  const a = { session: {}, ip: '10.0.0.1' };
  assert.equal(runLimiter(limiter, a).passed, true);
  limiter.record(a);
  limiter.record(a);
  assert.equal(runLimiter(limiter, a).status, 429);

  // Phiên mới (bot xóa cookie) nhưng cùng IP → vẫn bị chặn
  assert.equal(runLimiter(limiter, { session: {}, ip: '10.0.0.1' }).status, 429);
  // IP khác, phiên khác → được gửi
  assert.equal(runLimiter(limiter, { session: {}, ip: '10.0.0.2' }).passed, true);

  // Hai bộ giới hạn khác nhau không đếm chung
  const other = makeRateLimiter({ name: 'otherTimes', max: 2, windowMs: 60 * 1000 });
  assert.equal(runLimiter(other, a).passed, true);
});

test('Quên mật khẩu: mỗi tài khoản tối đa 3 link / 60 phút', () => {
  assert.equal(canSendResetLink(0), true);
  assert.equal(canSendResetLink(2), true);
  assert.equal(canSendResetLink(3), false); // lần thứ 4 không tạo link mới
  assert.equal(canSendResetLink(1, 1), false);
});

test('Header bảo mật: nosniff, chặn iframe, Referrer-Policy', () => {
  const headers = {};
  const res = { set(obj) { Object.assign(headers, obj); } };
  let passed = false;
  securityHeaders({}, res, () => { passed = true; });
  assert.equal(passed, true);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
});

/* ---- L36: đọc TRUST_PROXY (thêm 2026-12-27) ---- */
const { parseTrustProxy } = require('../src/config/env');

test('TRUST_PROXY: mặc định không tin proxy; số lớp proxy; không nhận "true"', () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(''), false);
  assert.equal(parseTrustProxy('0'), false);
  assert.equal(parseTrustProxy('false'), false);
  assert.equal(parseTrustProxy('1'), 1);
  assert.equal(parseTrustProxy(' 2 '), 2);
  assert.equal(parseTrustProxy('loopback'), 'loopback');
  assert.equal(parseTrustProxy('true'), 1); // tin mọi proxy không an toàn → coi như 1 lớp
});
