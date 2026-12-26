// Test hàm thuần của services/admin/tour.service.js, utils/level.js, utils/slug.js (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTourInput, validateItinerary, parseAdminListQuery } = require('../src/services/admin/tour.service');
const { levelOf } = require('../src/utils/level');
const { toSlug } = require('../src/utils/slug');

// Dữ liệu form hợp lệ (giả) – từng test sửa 1 ô để thử
const validBody = () => ({
  ten_tour: 'Đỉnh Thử Nghiệm 2N1Đ',
  tinh: 'Lào Cai',
  mien: 'bac',
  loai_hinh: 'trekking',
  thoi_luong: '2N1Đ',
  quang_duong_km: '12.5',
  do_cao_tich_luy_m: 800,
  dinh_cao_nhat_m: 2400,
  gia_tron_goi: 2500000,
  gia_tu_tuc: 1900000,
  mo_ta_ngan: 'Cung đường mẫu để chạy test.',
  mo_ta: 'Mô tả dài của tour mẫu, đủ hai mươi ký tự.',
  diem_noi_bat: 'Ý 1\n\n  Ý 2  ',
  lich_trinh: [
    { tieu_de: 'Ngày 1', noi_dung: 'Leo lên lán nghỉ.' },
    { tieu_de: 'Ngày 2', noi_dung: 'Lên đỉnh và xuống núi.' },
  ],
});

// Hàm kiểm tra "ném lỗi 400 và có lỗi ở ô field"
const failsOn = (body, field) => assert.throws(() => validateTourInput(body),
  (err) => err.status === 400 && err.errors && Boolean(err.errors[field]));

test('BR-05: cấp độ theo km và độ cao, lấy mức cao hơn', () => {
  assert.equal(levelOf(9.9, 499), 'de');
  assert.equal(levelOf(10, 100), 'trung_binh');
  assert.equal(levelOf(20, 1000), 'trung_binh');
  assert.equal(levelOf(5, 1001), 'kho');
  assert.equal(levelOf(25, 200), 'kho');
});

test('Cấp độ do server tính, bỏ qua cap_do trình duyệt gửi', () => {
  const body = { ...validBody(), quang_duong_km: 25, cap_do: 'de' };
  const { tour } = validateTourInput(body);
  assert.equal(tour.cap_do, 'kho');
});

test('Dữ liệu hợp lệ → chuẩn hóa', () => {
  const { tour, lichTrinh } = validateTourInput(validBody());
  assert.equal(tour.so_ngay, 2);
  assert.equal(tour.quang_duong_km, 12.5);
  assert.equal(tour.cap_do, 'trung_binh');
  assert.equal(tour.diem_noi_bat, 'Ý 1\nÝ 2');
  assert.equal(tour.bao_gom, null);
  assert.equal(tour.noi_bat, 0);
  assert.equal(lichTrinh.length, 2);
});

test('Ô sai → lỗi 400 đúng ô', () => {
  failsOn({ ...validBody(), ten_tour: 'A' }, 'ten_tour');
  failsOn({ ...validBody(), mien: 'tay' }, 'mien');
  failsOn({ ...validBody(), thoi_luong: '5N4Đ' }, 'thoi_luong');
  failsOn({ ...validBody(), quang_duong_km: '12.55' }, 'quang_duong_km');
  failsOn({ ...validBody(), quang_duong_km: '-3' }, 'quang_duong_km');
  failsOn({ ...validBody(), gia_tron_goi: 500 }, 'gia_tron_goi');
  failsOn({ ...validBody(), gia_tu_tuc: '1e9' }, 'gia_tu_tuc');
  failsOn({ ...validBody(), diem_noi_bat: ['x'] }, 'diem_noi_bat');
});

test('Lịch trình phải đủ đúng số ngày của tour', () => {
  failsOn({ ...validBody(), lich_trinh: [{ tieu_de: 'Ngày 1', noi_dung: 'Một ngày duy nhất.' }] }, 'lich_trinh');
  failsOn({ ...validBody(), lich_trinh: 'abc' }, 'lich_trinh');
  assert.equal(validateItinerary([{ tieu_de: 'N', noi_dung: 'Nội dung đủ dài.' }], 1).error !== null, true);
});

test('Slug không dấu', () => {
  assert.equal(toSlug('Lảo Thẩn – Y Tý 2N1Đ'), 'lao-than-y-ty-2n1d');
  assert.equal(toSlug('  !!!  '), '');
});

test('Bộ lọc danh sách quản trị', () => {
  const f = parseAdminListQuery({ trang_thai: 'an', page: '2' });
  assert.equal(f.trangThai, 'an');
  assert.equal(f.offset, 15);
  assert.throws(() => parseAdminListQuery({ trang_thai: 'xoa' }), (e) => e.status === 400);
  assert.throws(() => parseAdminListQuery({ q: ['a', 'b'] }), (e) => e.status === 400);
});

test('Upload: chỉ nhận file đúng "chữ ký" ảnh (chống đổi đuôi .txt → .jpg)', () => {
  const { looksLikeImage } = require('../src/middlewares/upload');
  assert.equal(looksLikeImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/jpeg'), true);
  assert.equal(looksLikeImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]), 'image/png'), true);
  assert.equal(looksLikeImage(Buffer.from('RIFF\0\0\0\0WEBP', 'ascii'), 'image/webp'), true);
  assert.equal(looksLikeImage(Buffer.from('hello world!', 'ascii'), 'image/jpeg'), false);
  assert.equal(looksLikeImage(Buffer.from([0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 'image/png'), false);
});
