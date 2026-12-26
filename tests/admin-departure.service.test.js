// Test hàm thuần của services/admin/departure.service.js (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computeReturnDate, checkNgayDi, checkSeats, validateCreateInput, buildUpdate, assertEditable,
} = require('../src/services/admin/departure.service');

const TODAY = '2026-12-26';

// Đợt mẫu đang có 8 chỗ đã đặt
const dep = () => ({
  id: 1, tour_id: 1, so_ngay: 2, ngay_di: '2027-01-09', ngay_ve: '2027-01-10',
  so_cho: 16, so_khach_toi_thieu: 4, gia_tron_goi: 2500000, gia_tu_tuc: 1900000,
  trang_thai: 'mo_ban', so_da_dat: 8,
});

test('Ngày về = ngày đi + số ngày − 1 (qua tháng, qua năm)', () => {
  assert.equal(computeReturnDate('2027-01-09', 2), '2027-01-10');
  assert.equal(computeReturnDate('2027-01-31', 3), '2027-02-02');
  assert.equal(computeReturnDate('2027-12-31', 2), '2028-01-01');
  assert.equal(computeReturnDate('2027-03-01', 1), '2027-03-01');
});

test('Ngày đi phải sau hôm nay và là ngày có thật', () => {
  assert.equal(checkNgayDi('2027-01-09', TODAY), null);
  assert.ok(checkNgayDi(TODAY, TODAY));
  assert.ok(checkNgayDi('2027-02-30', TODAY));
  assert.ok(checkNgayDi('09/01/2027', TODAY));
  assert.ok(checkNgayDi('2030-01-01', TODAY)); // quá 2 năm
});

test('Số chỗ không thấp hơn số đã đặt; tối thiểu ≤ số chỗ', () => {
  assert.deepEqual(checkSeats(16, 4, 8), {});
  assert.ok(checkSeats(7, 4, 8).so_cho);
  assert.ok(checkSeats(10, 12, 0).so_khach_toi_thieu);
  assert.ok(checkSeats(null, 1, 0).so_cho);
});

test('Tạo đợt: dữ liệu sai → 400; trạng thái mặc định mở bán', () => {
  const ok = validateCreateInput({ tour_id: 3, ngay_di: '2027-02-06', so_cho: '16', so_khach_toi_thieu: 4,
    gia_tron_goi: 2500000, gia_tu_tuc: 1900000 }, TODAY);
  assert.equal(ok.trang_thai, 'mo_ban');
  assert.equal(ok.so_cho, 16);
  assert.throws(() => validateCreateInput({ tour_id: 3, ngay_di: '2027-02-06', so_cho: 0 }, TODAY),
    (e) => e.status === 400 && Boolean(e.errors.so_cho));
  assert.throws(() => validateCreateInput({ tour_id: 3, ngay_di: '2027-02-06', so_cho: 10, so_khach_toi_thieu: 1,
    gia_tron_goi: 2500000, gia_tu_tuc: 1900000, trang_thai: 'huy' }, TODAY), (e) => Boolean(e.errors.trang_thai));
});

test('Điều hành không đổi được ngày/giá (403), sửa số chỗ được', () => {
  assert.throws(() => buildUpdate({ ngay_di: '2027-01-16' }, dep(), 'dieu_hanh', TODAY), (e) => e.status === 403);
  assert.throws(() => buildUpdate({ gia_tu_tuc: 1 }, dep(), 'dieu_hanh', TODAY), (e) => e.status === 403);
  // Gửi lại đúng giá cũ (cả form) thì không bị coi là đổi giá
  const r = buildUpdate({ so_cho: 20, gia_tron_goi: 2500000, ngay_di: '2027-01-09' }, dep(), 'dieu_hanh', TODAY);
  assert.equal(r.fields.so_cho, 20);
  assert.equal(r.changedDate, false);
});

test('Quản trị đổi ngày → tính lại ngày về', () => {
  const r = buildUpdate({ ngay_di: '2027-01-16' }, dep(), 'quan_tri', TODAY);
  assert.equal(r.changedDate, true);
  assert.equal(r.fields.ngay_ve, '2027-01-17');
});

test('Giảm số chỗ dưới số đã đặt → 409', () => {
  assert.throws(() => buildUpdate({ so_cho: 7 }, dep(), 'quan_tri', TODAY), (e) => e.status === 409);
  // bằng đúng số đã đặt thì được
  assert.equal(buildUpdate({ so_cho: 8, so_khach_toi_thieu: 4 }, dep(), 'quan_tri', TODAY).fields.so_cho, 8);
});

test('Đợt đã hủy hoặc đã khởi hành thì không sửa', () => {
  assert.throws(() => assertEditable({ ...dep(), trang_thai: 'huy' }, TODAY), (e) => e.status === 409);
  assert.throws(() => assertEditable({ ...dep(), ngay_di: TODAY }, TODAY), (e) => e.status === 409);
  assert.doesNotThrow(() => assertEditable(dep(), TODAY));
});
