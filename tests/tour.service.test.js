// Test các hàm nghiệp vụ thuần của tour.service.js (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseListFilters, isBookable, splitLines } = require('../src/services/tour.service');

// Hàm kiểm tra "ném lỗi 400 Bộ lọc không hợp lệ"
const throws400 = (query) => assert.throws(() => parseListFilters(query), (err) => err.status === 400);

test('Không truyền gì → bộ lọc mặc định', () => {
  const f = parseListFilters({});
  assert.equal(f.sapXep, 'noi_bat');
  assert.equal(f.page, 1);
  assert.equal(f.limit, 9);
  assert.equal(f.offset, 0);
  assert.deepEqual(f.capDo, []);
  assert.equal(f.giaMin, null);
});

test('Nhiều giá trị cùng nhóm ngăn bằng dấu phẩy, bỏ trùng', () => {
  const f = parseListFilters({ cap_do: 'de,trung_binh,de', mien: 'bac', so_ngay: '2,3' });
  assert.deepEqual(f.capDo, ['de', 'trung_binh']);
  assert.deepEqual(f.mien, ['bac']);
  assert.deepEqual(f.soNgay, [2, 3]);
});

test('Giá trị lọc sai → lỗi 400', () => {
  throws400({ cap_do: 'abc' });
  throws400({ loai_hinh: 'trekking,bay' });
  throws400({ gia_min: '-5' });
  throws400({ gia_min: '5000000', gia_max: '1000000' });
  throws400({ tu_ngay: '2027-02-30' });
  throws400({ tu_ngay: '10/01/2027' });
  throws400({ sap_xep: 'id; DROP TABLE tour' });
  throws400({ q: 'a'.repeat(101) });
  throws400({ cap_do: ['de', 'kho'] }); // ?cap_do=de&cap_do=kho
});

test('Phân trang: moi_trang tối đa 24, trang < 1 về 1', () => {
  assert.equal(parseListFilters({ moi_trang: '100' }).limit, 24);
  assert.equal(parseListFilters({ trang: '0' }).page, 1);
  assert.equal(parseListFilters({ trang: 'abc' }).page, 1);
  const f = parseListFilters({ trang: '3', moi_trang: '6' });
  assert.equal(f.offset, 12);
});

test('isBookable: chỉ đợt mở bán, ngày đi sau hôm nay, còn chỗ', () => {
  const today = '2027-01-10';
  const dep = { trang_thai: 'mo_ban', ngay_di: '2027-01-20', so_cho_trong: 3 };
  assert.equal(isBookable(dep, today), true);
  assert.equal(isBookable({ ...dep, so_cho_trong: 0 }, today), false);      // hết chỗ
  assert.equal(isBookable({ ...dep, trang_thai: 'dong' }, today), false);   // đợt đóng
  assert.equal(isBookable({ ...dep, trang_thai: 'hoan' }, today), false);   // đợt hoãn
  assert.equal(isBookable({ ...dep, ngay_di: '2027-01-10' }, today), false); // khởi hành hôm nay
});

test('splitLines: tách "mỗi dòng 1 ý" thành mảng', () => {
  assert.deepEqual(splitLines('A\r\nB\n\n C '), ['A', 'B', 'C']);
  assert.deepEqual(splitLines(null), []);
});
