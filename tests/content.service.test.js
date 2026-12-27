// Test hàm thuần của bài viết (F34), banner (F35) và vai trò Marketing (BR-12) – không cần MySQL.
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { validatePostInput, cleanContent, parseListQuery } = require('../src/services/admin/post.service');
const { isInternalLink } = require('../src/services/banner.service');
const { parseDateTime, validateBannerInput, displayState } = require('../src/services/admin/banner.service');
const { parsePostContent } = require('../public/js/post-content');
const requireRole = require('../src/middlewares/requireRole');

function errorOf(fn) {
  try { fn(); } catch (e) { return { status: e.status, errors: e.errors || {} }; }
  return null;
}

const GOOD_POST = {
  tieu_de: 'Balo cho chuyến 2 ngày 1 đêm',
  chuyen_muc: 'Chuẩn bị',
  tom_tat: 'Mang đủ mà không nặng, mẹo gọn cho người mới.',
  noi_dung: 'Đoạn mở đầu đủ dài để vượt qua giới hạn năm mươi ký tự tối thiểu.\n\n- Giày\n- Nước',
};

test('Bài viết: dữ liệu hợp lệ, đường dẫn bỏ trống → null (service tự tạo)', () => {
  const v = validatePostInput(GOOD_POST);
  assert.equal(v.tieuDe, GOOD_POST.tieu_de);
  assert.equal(v.slug, null);
  assert.equal(validatePostInput({ ...GOOD_POST, slug: '  Balo-2-Ngay ' }).slug, 'balo-2-ngay');
});

test('Bài viết: thiếu/quá dài/đường dẫn sai → 400 kèm lỗi từng ô', () => {
  const e = errorOf(() => validatePostInput({}));
  assert.equal(e.status, 400);
  for (const k of ['tieu_de', 'chuyen_muc', 'tom_tat', 'noi_dung']) assert.ok(e.errors[k], k);
  assert.ok(errorOf(() => validatePostInput({ ...GOOD_POST, tieu_de: 'a'.repeat(201) })).errors.tieu_de);
  for (const bad of ['co dau cách', 'chữ-có-dấu', '-dau-gach', 'a--b', '../etc']) {
    assert.ok(errorOf(() => validatePostInput({ ...GOOD_POST, slug: bad })).errors.slug, bad);
  }
  assert.equal(errorOf(() => validatePostInput(null)).status, 400);
});

test('Bài viết: nội dung giữ xuống dòng, gộp dòng trống thừa', () => {
  assert.equal(cleanContent('a  \r\n\r\n\r\n\r\nb\n- c   '), 'a\n\nb\n- c');
  assert.equal(cleanContent(123), '');
});

test('Bài viết: bộ lọc quản trị', () => {
  assert.equal(parseListQuery({ trang_thai: 'an', q: ' balo ' }).q, 'balo');
  assert.equal(errorOf(() => parseListQuery({ trang_thai: 'xoa' })).status, 400);
});

test('Nội dung bài → khối đoạn / tiêu đề / danh sách (không HTML)', () => {
  assert.deepEqual(parsePostContent('Dòng 1\nDòng 2\n\n## Mục A\n- x\n- y\nKết'), [
    { type: 'p', text: 'Dòng 1 Dòng 2' },
    { type: 'h', text: 'Mục A' },
    { type: 'ul', items: ['x', 'y'] },
    { type: 'p', text: 'Kết' },
  ]);
  // Thẻ HTML chỉ là chữ thường – trang hiển thị bằng textContent
  assert.deepEqual(parsePostContent('<script>alert(1)</script>'), [{ type: 'p', text: '<script>alert(1)</script>' }]);
  assert.deepEqual(parsePostContent(''), []);
  assert.deepEqual(parsePostContent('##\n- '), [{ type: 'p', text: '## -' }]); // thiếu chữ sau ký hiệu → coi như chữ thường
});

test('Banner: liên kết chỉ nhận đường dẫn nội bộ', () => {
  for (const ok of ['/', '/tours', '/tours?cap_do=de', '/#cap-do', '/tin-tuc-chi-tiet?slug=a-b']) assert.equal(isInternalLink(ok), true, ok);
  for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', 'tours',
    '/a b', '/a\nb', '', null, '/' + 'a'.repeat(255)]) {
    assert.equal(isInternalLink(bad), false, String(bad));
  }
});

test('Banner: ô thời gian datetime-local', () => {
  assert.equal(parseDateTime('2027-01-09T08:30'), '2027-01-09 08:30:00');
  assert.equal(parseDateTime('2027-01-09 08:30'), '2027-01-09 08:30:00');
  assert.equal(parseDateTime(''), null);
  assert.equal(parseDateTime(undefined), null);
  for (const bad of ['2027-02-30T08:00', '2027-01-09T24:00', '2027-01-09', 'abc', 123]) assert.equal(parseDateTime(bad), undefined, String(bad));
});

test('Banner: kiểm tra form', () => {
  const v = validateBannerInput({ tieu_de: 'Mùa săn mây', lien_ket: '/tours', thu_tu: '2', hien_tu: '2027-01-01T00:00', hien_den: '' });
  assert.equal(v.chuNut, 'Xem thêm');
  assert.equal(v.thuTu, 2);
  assert.equal(v.hienDen, null);
  const e = errorOf(() => validateBannerInput({ tieu_de: 'abc', lien_ket: 'https://x.vn', thu_tu: '-1', hien_tu: '2027-01-02T00:00', hien_den: '2027-01-01T00:00' }));
  assert.equal(e.status, 400);
  for (const k of ['tieu_de', 'lien_ket', 'thu_tu', 'hien_den']) assert.ok(e.errors[k], k);
  assert.ok(errorOf(() => validateBannerInput({ tieu_de: 'Mùa săn mây', lien_ket: '/', hien_tu: 'x' })).errors.hien_tu);
});

test('Banner: trạng thái hiển thị theo bật/tắt, ảnh, thời gian', () => {
  const now = '2027-01-10 12:00';
  const base = { trang_thai: 'bat', anh: '/images/a.jpg', hien_tu: null, hien_den: null };
  assert.equal(displayState(base, now), 'dang_hien');
  assert.equal(displayState({ ...base, trang_thai: 'tat' }, now), 'tat');
  assert.equal(displayState({ ...base, anh: null }, now), 'thieu_anh');
  assert.equal(displayState({ ...base, hien_tu: '2027-01-11 00:00' }, now), 'chua_toi');
  assert.equal(displayState({ ...base, hien_den: '2027-01-10 12:00' }, now), 'het_han');
  assert.equal(displayState({ ...base, hien_tu: '2027-01-01 00:00', hien_den: '2027-02-01 00:00' }, now), 'dang_hien');
});

test('Vai trò marketing hợp lệ trong requireRole; gõ sai tên vai trò → lỗi khi khởi động', () => {
  assert.equal(typeof requireRole('quan_tri', 'marketing'), 'function');
  assert.throws(() => requireRole('maketing'));
});
