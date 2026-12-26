// Test các hàm nghiệp vụ thuần của booking.service.js (không cần MySQL).
// Kiểm thử với CSDL thật (tranh chỗ, hết hạn, ưu đãi): node scripts/test-booking-db.js
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calcPrice, validateSelection, validateTravelers, canTransition, assertDepartureBookable, matchGear,
} = require('../src/services/booking.service');

const throws400 = (fn) => assert.throws(fn, (err) => err.status === 400);

test('BR-03: tổng = giá vé × số người + tiền thuê', () => {
  const p = calcPrice({ donGiaVe: 1290000, soNguoi: 3, gear: [{ gia_thue: 50000, so_luong: 2 }, { gia_thue: 30000, so_luong: 1 }], loyal: false });
  assert.equal(p.tien_ve, 3870000);
  assert.equal(p.tien_thue, 130000);
  assert.equal(p.giam_gia, 0);
  assert.equal(p.tong_tien, 4000000);
});

test('BR-04: khách cũ giảm 5% tiền vé, làm tròn xuống nghìn; không giảm tiền thuê', () => {
  const p = calcPrice({ donGiaVe: 1419000, soNguoi: 2, gear: [{ gia_thue: 50000, so_luong: 2 }], loyal: true, percent: 5 });
  assert.equal(p.tien_ve, 2838000);
  assert.equal(p.giam_gia, 141000);   // 141.900 → 141.000
  assert.equal(p.tong_tien, 2838000 + 100000 - 141000);
});

test('Giỏ hợp lệ: bỏ trang bị số lượng 0, nhận số dạng chuỗi', () => {
  const s = validateSelection({ lich_khoi_hanh_id: '64', hang_ve: 'tu_tuc', so_nguoi: 2, trang_bi: [{ trang_bi_id: 1, so_luong: 2 }, { trang_bi_id: 5, so_luong: 0 }] });
  assert.deepEqual(s, { lich_khoi_hanh_id: 64, hang_ve: 'tu_tuc', so_nguoi: 2, trang_bi: [{ trang_bi_id: 1, so_luong: 2 }] });
  // Trường lạ (giá, tổng tiền) không được giữ lại
  const s2 = validateSelection({ lich_khoi_hanh_id: 1, hang_ve: 'tron_goi', so_nguoi: 1, tong_tien: 1, gia: 0 });
  assert.equal(s2.tong_tien, undefined);
});

test('Giỏ sai → lỗi 400', () => {
  const base = { lich_khoi_hanh_id: 1, hang_ve: 'tron_goi', so_nguoi: 2 };
  throws400(() => validateSelection({ ...base, so_nguoi: 0 }));
  throws400(() => validateSelection({ ...base, so_nguoi: -1 }));
  throws400(() => validateSelection({ ...base, so_nguoi: 'abc' }));
  throws400(() => validateSelection({ ...base, so_nguoi: 1.5 }));
  throws400(() => validateSelection({ ...base, hang_ve: 'vip' }));
  throws400(() => validateSelection({ ...base, lich_khoi_hanh_id: null }));
  throws400(() => validateSelection({ ...base, trang_bi: [{ trang_bi_id: 1, so_luong: 1 }, { trang_bi_id: 1, so_luong: 1 }] }));
  throws400(() => validateSelection({ ...base, trang_bi: [{ trang_bi_id: 1, so_luong: 3 }] })); // nhiều hơn số người
  throws400(() => validateSelection({ ...base, trang_bi: 'abc' }));
});

test('Người đi: chỉ lấy 4 cột, chuẩn hóa SĐT, bỏ trường lạ', () => {
  const { travelers, errors } = validateTravelers(
    [{ ho_ten: '  Nguyễn   An ', nam_sinh: '1995', so_dien_thoai: '0900 000 011', suc_khoe: 'tim mạch', cccd: '123' }],
    1, 2026
  );
  assert.deepEqual(errors, {});
  assert.deepEqual(travelers, [{ ho_ten: 'Nguyễn An', nam_sinh: 1995, so_dien_thoai: '0900000011', lien_he_khan_cap: null }]);
});

test('Người đi sai: thiếu/thừa người → 400; sai từng ô → errors', () => {
  throws400(() => validateTravelers([{ ho_ten: 'An', nam_sinh: 1995 }], 2));
  throws400(() => validateTravelers('abc', 1));
  const { errors } = validateTravelers([{ ho_ten: 'A', nam_sinh: 1800, so_dien_thoai: '12', lien_he_khan_cap: 'x'.repeat(151) }], 1, 2026);
  assert.deepEqual(Object.keys(errors).sort(), [
    'nguoi_di.0.ho_ten', 'nguoi_di.0.lien_he_khan_cap', 'nguoi_di.0.nam_sinh', 'nguoi_di.0.so_dien_thoai',
  ]);
  assert.ok(validateTravelers([{ ho_ten: 'An', nam_sinh: 2027 }], 1, 2026).errors['nguoi_di.0.nam_sinh']);
});

test('BR-02: bảng chuyển trạng thái', () => {
  assert.equal(canTransition('cho_thanh_toan', 'het_han'), true);
  assert.equal(canTransition('cho_thanh_toan', 'da_xac_nhan'), true);
  assert.equal(canTransition('het_han', 'da_xac_nhan'), true);
  assert.equal(canTransition('het_han', 'cho_thanh_toan'), false);
  assert.equal(canTransition('cho_thanh_toan', 'hoan_thanh'), false);
  assert.equal(canTransition('da_hoan_tien', 'da_xac_nhan'), false);
  assert.equal(canTransition('khong_co', 'het_han'), false);
});

test('Đợt đặt được: mở bán, sau hôm nay, tour hiện, đủ chỗ', () => {
  const dep = { tour_trang_thai: 'hien', trang_thai: 'mo_ban', ngay_di: '2999-01-01', so_cho_trong: 2 };
  assert.doesNotThrow(() => assertDepartureBookable(dep, 2));
  const is409 = (d, n) => assert.throws(() => assertDepartureBookable(d, n), (e) => e.status === 409);
  is409(dep, 3);
  is409({ ...dep, so_cho_trong: 0 }, 1);
  is409({ ...dep, trang_thai: 'hoan' }, 1);
  is409({ ...dep, tour_trang_thai: 'an' }, 1);
  is409({ ...dep, ngay_di: '2000-01-01' }, 1);
  is409(null, 1);
});

test('Ghép trang bị với giá CSDL; trang bị đã ẩn → missing', () => {
  const r = matchGear([{ trang_bi_id: 1, so_luong: 2 }, { trang_bi_id: 9, so_luong: 1 }], [{ id: 1, ten: 'Gậy', gia_thue: 50000 }]);
  assert.deepEqual(r.items, [{ trang_bi_id: 1, ten: 'Gậy', gia_thue: 50000, so_luong: 2 }]);
  assert.deepEqual(r.missing, [9]);
});
