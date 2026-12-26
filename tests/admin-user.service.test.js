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
