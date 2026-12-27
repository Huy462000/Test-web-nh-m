// Test hàm thuần của đánh giá sau chuyến đi (F15, F38, BR-11) – không cần MySQL.
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { shortName, roundScore, validateReview, toOwnReview } = require('../src/services/review.service');
const { parseListQuery, validateVisibility } = require('../src/services/admin/review.service');

// Bắt lỗi appError: trả về { status, errors } để so sánh
function errorOf(fn) {
  try { fn(); } catch (e) { return { status: e.status, errors: e.errors }; }
  return null;
}

test('Tên hiển thị rút gọn: tên + chữ cái đầu của họ', () => {
  assert.equal(shortName('Nguyễn Văn An'), 'An N.');
  assert.equal(shortName('  trần   thị bình '), 'bình T.');
  assert.equal(shortName('Mai'), 'Mai');
  assert.equal(shortName(''), 'Khách Trekaholic');
  assert.equal(shortName(null), 'Khách Trekaholic');
});

test('Điểm trung bình làm tròn 1 chữ số; chưa có đánh giá → null', () => {
  assert.equal(roundScore(4.666), 4.7);
  assert.equal(roundScore('4.25'), 4.3);
  assert.equal(roundScore(5), 5);
  assert.equal(roundScore(null), null);
  assert.equal(roundScore(undefined), null);
});

test('Kiểm tra đánh giá: số sao 1–5 bắt buộc, nội dung tùy chọn ≤ 1.000 ký tự', () => {
  assert.deepEqual(validateReview({ so_sao: 5, noi_dung: '  Rất đẹp\nSẽ quay lại ' }), { soSao: 5, noiDung: 'Rất đẹp\nSẽ quay lại' });
  assert.deepEqual(validateReview({ so_sao: '3' }), { soSao: 3, noiDung: null });
  assert.deepEqual(validateReview({ so_sao: 1, noi_dung: '   ' }), { soSao: 1, noiDung: null });
  for (const bad of [0, 6, 4.5, 'abc', null, undefined, -1]) {
    const e = errorOf(() => validateReview({ so_sao: bad }));
    assert.equal(e && e.status, 400, 'so_sao=' + bad);
    assert.ok(e.errors.so_sao);
  }
  const long = errorOf(() => validateReview({ so_sao: 4, noi_dung: 'a'.repeat(1001) }));
  assert.equal(long.status, 400);
  assert.ok(long.errors.noi_dung);
  assert.deepEqual(validateReview({ so_sao: 4, noi_dung: 'a'.repeat(1000) }).soSao, 4);
  assert.equal(errorOf(() => validateReview({ so_sao: 4, noi_dung: 123 })).status, 400);
  assert.equal(errorOf(() => validateReview(null)).status, 400);
});

test('Đánh giá của chính khách: chỉ lộ lý do ẩn khi đang bị ẩn', () => {
  assert.equal(toOwnReview(null), null);
  const shown = toOwnReview({ so_sao: '4', noi_dung: 'ok', trang_thai: 'hien', ly_do_an: 'cũ', ngay_tao: '2026-12-27' });
  assert.equal(shown.so_sao, 4);
  assert.equal(shown.ly_do_an, null);
  const hidden = toOwnReview({ so_sao: 2, noi_dung: null, trang_thai: 'an', ly_do_an: 'Ngôn từ không phù hợp', ngay_tao: '2026-12-27' });
  assert.equal(hidden.ly_do_an, 'Ngôn từ không phù hợp');
});

test('Quản trị: bộ lọc danh sách đánh giá', () => {
  const f = parseListQuery({ trang_thai: 'an', so_sao: '2', tour_id: '7', page: '2' });
  assert.equal(f.trangThai, 'an');
  assert.equal(f.soSao, 2);
  assert.equal(f.tourId, 7);
  assert.equal(f.page, 2);
  assert.equal(parseListQuery({}).trangThai, null);
  for (const bad of [{ trang_thai: 'xoa' }, { so_sao: '6' }, { so_sao: '0' }, { tour_id: 'x' }]) {
    assert.equal(errorOf(() => parseListQuery(bad)).status, 400, JSON.stringify(bad));
  }
});

test('Quản trị: ẩn bắt buộc lý do 5–255 ký tự, hiện lại không cần lý do', () => {
  assert.deepEqual(validateVisibility({ trang_thai: 'hien' }), { to: 'hien', lyDo: null });
  assert.deepEqual(validateVisibility({ trang_thai: 'an', ly_do: '  Quảng cáo  ' }), { to: 'an', lyDo: 'Quảng cáo' });
  assert.equal(errorOf(() => validateVisibility({ trang_thai: 'an' })).status, 400);
  assert.ok(errorOf(() => validateVisibility({ trang_thai: 'an', ly_do: 'abc' })).errors.ly_do);
  assert.equal(errorOf(() => validateVisibility({ trang_thai: 'an', ly_do: 'a'.repeat(256) })).status, 400);
  assert.equal(errorOf(() => validateVisibility({ trang_thai: 'xoa' })).status, 400);
  assert.equal(errorOf(() => validateVisibility(null)).status, 400);
});
