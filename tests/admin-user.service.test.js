// Test hàm thuần của services/admin/user.service.js và consultation.service.js (không cần MySQL).
const test = require('node:test');
const assert = require('node:assert/strict');
const userService = require('../src/services/admin/user.service');
const consultationService = require('../src/services/admin/consultation.service');

test('Không tự khóa / tự đổi vai trò của chính mình → 403', () => {
  assert.throws(() => userService.assertNotSelf(5, 5, 'status'), { status: 403, message: /tự khóa/ });
  assert.throws(() => userService.assertNotSelf('5', 5, 'role'), { status: 403, message: /tự đổi vai trò/ });
  assert.doesNotThrow(() => userService.assertNotSelf(6, 5, 'role'));
});

test('Đổi vai trò / trạng thái: giá trị lạ → 400; tự đổi mình → 403 (trước khi đọc CSDL)', async () => {
  await assert.rejects(userService.setUserRole('6', { vai_tro: 'sieu_quan_tri' }, 5), { status: 400 });
  await assert.rejects(userService.setUserStatus('6', { trang_thai: 'xoa' }, 5), { status: 400 });
  await assert.rejects(userService.setUserRole('5', { vai_tro: 'khach' }, 5), { status: 403 });
  await assert.rejects(userService.setUserStatus('5', { trang_thai: 'khoa' }, 5), { status: 403 });
  await assert.rejects(userService.setUserStatus('abc', { trang_thai: 'khoa' }, 5), { status: 404 });
});

test('Bộ lọc người dùng', () => {
  const f = userService.parseListQuery({ q: ' khach ', vai_tro: 'khach', trang_thai: 'khoa' });
  assert.equal(f.q, 'khach');
  assert.equal(f.vaiTro, 'khach');
  assert.throws(() => userService.parseListQuery({ vai_tro: 'admin' }), { status: 400 });
  assert.throws(() => userService.parseListQuery({ q: 'x'.repeat(101) }), { status: 400 });
});

test('Tư vấn: 3 trạng thái, ghi chú tối đa 1000 ký tự, không gửi ghi chú thì giữ ghi chú cũ', () => {
  const current = { ghi_chu_noi_bo: 'Đã gọi lần 1' };
  assert.deepEqual(consultationService.validateUpdate({ trang_thai: 'dang_xu_ly' }, current),
    { trangThai: 'dang_xu_ly', ghiChuNoiBo: 'Đã gọi lần 1' });
  assert.deepEqual(consultationService.validateUpdate({ trang_thai: 'da_xu_ly', ghi_chu_noi_bo: '  ' }, current),
    { trangThai: 'da_xu_ly', ghiChuNoiBo: null });
  assert.equal(consultationService.validateUpdate({ trang_thai: 'moi', ghi_chu_noi_bo: 'a\r\nb' }, current).ghiChuNoiBo, 'a\nb');
  assert.throws(() => consultationService.validateUpdate({ trang_thai: 'xong' }, current), { status: 400 });
  assert.throws(() => consultationService.validateUpdate({ trang_thai: 'moi', ghi_chu_noi_bo: 'x'.repeat(1001) }, current), { status: 400 });
  assert.throws(() => consultationService.validateUpdate({ trang_thai: 'moi', ghi_chu_noi_bo: 5 }, current), { status: 400 });
});

test('Tư vấn: lọc theo ngày dự kiến', () => {
  const f = consultationService.parseListQuery({ trang_thai: 'moi', tu_ngay: '2027-01-01', den_ngay: '2027-01-31' });
  assert.equal(f.tuNgay, '2027-01-01');
  assert.throws(() => consultationService.parseListQuery({ trang_thai: 'cho' }), { status: 400 });
});

/* ---------- F17: tài khoản nhân viên + mật khẩu tạm; F24: lý do khóa (thêm 2026-12-26) ---------- */
const { isStrongPassword } = require('../src/utils/validators');
const requirePasswordChange = require('../src/middlewares/requirePasswordChange');

test('Mật khẩu tạm: 12 ký tự, có chữ và số, không có ký tự dễ nhầm, mỗi lần một khác', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i += 1) {
    const pw = userService.generateTempPassword();
    assert.equal(pw.length, 12);
    assert.ok(isStrongPassword(pw), pw);
    assert.doesNotMatch(pw, /[0O1lIo]/);
    seen.add(pw);
  }
  assert.equal(seen.size, 200);
});

test('Tạo tài khoản nhân viên: chỉ dieu_hanh / quan_tri; dữ liệu sai → 400 (trước khi đọc CSDL)', async () => {
  const ok = { ho_ten: 'Nhân Viên Mới', email: 'NV@Trekaholic.Local', so_dien_thoai: '090 000 1234', vai_tro: 'dieu_hanh' };
  const { data, errors } = userService.validateStaff(ok);
  assert.deepEqual(errors, {});
  assert.equal(data.email, 'nv@trekaholic.local');
  assert.equal(data.soDienThoai, '0900001234');
  assert.ok(userService.validateStaff({ ...ok, vai_tro: 'khach' }).errors.vai_tro);
  await assert.rejects(userService.createStaffUser({ ...ok, vai_tro: 'khach' }), { status: 400 });
  await assert.rejects(userService.createStaffUser({ ...ok, email: 'sai' }), { status: 400 });
  await assert.rejects(userService.createStaffUser(null), { status: 400 });
});

test('Khóa tài khoản bắt buộc lý do 5–255 ký tự; mở khóa không cần lý do', async () => {
  await assert.rejects(userService.setUserStatus('6', { trang_thai: 'khoa' }, 5), { status: 400, message: /lý do/ });
  await assert.rejects(userService.setUserStatus('6', { trang_thai: 'khoa', ly_do: '  abc ' }, 5), { status: 400 });
  await assert.rejects(userService.setUserStatus('6', { trang_thai: 'khoa', ly_do: 'x'.repeat(256) }, 5), { status: 400 });
  assert.equal(userService.parseLockReason('  Spam   đặt đơn  '), 'Spam đặt đơn');
});

test('requirePasswordChange: còn mật khẩu tạm thì chỉ đổi mật khẩu / me / logout / API công khai', () => {
  const run = (method, path, flag = true) => {
    const req = { method, path, session: { user: { id: 1, phai_doi_mat_khau: flag } } };
    let status = null;
    let passed = false;
    const res = { status(code) { status = code; return this; }, json() { return this; } };
    requirePasswordChange(req, res, () => { passed = true; });
    return passed ? 'next' : status;
  };
  assert.equal(run('PUT', '/account/password'), 'next');
  assert.equal(run('GET', '/auth/me'), 'next');
  assert.equal(run('POST', '/auth/logout'), 'next');
  assert.equal(run('GET', '/tours'), 'next');
  assert.equal(run('GET', '/admin/orders'), 403);
  assert.equal(run('GET', '/admin'), 403);
  assert.equal(run('GET', '/account/orders'), 403);
  assert.equal(run('POST', '/bookings'), 403);
  assert.equal(run('POST', '/payment/TRK-ABCDEFGH'), 403);
  assert.equal(run('GET', '/payment/vnpay-ipn'), 'next');
  assert.equal(run('GET', '/admin/orders', false), 'next');
});
