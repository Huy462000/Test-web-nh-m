// Test hàm thuần của services/admin/order.service.js, hủy cả đợt và utils/csv.js (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseMaDon, parseListQuery, allowedActions, validateStatusChange, actorText,
} = require('../src/services/admin/order.service');
const {
  validateCancelReason, assertCancellable, buildCancelEmail, CANCEL_TARGET,
} = require('../src/services/admin/departure.service');
const { canTransition } = require('../src/services/booking.service');
const { toCsv, csvCell } = require('../src/utils/csv');
const { formatVND } = require('../src/utils/money');

const TODAY = '2026-12-26';
const order = (trangThai, ngayVe = '2026-12-20') => ({ trang_thai: trangThai, ngay_ve: ngayVe });

test('Mã đơn: đúng dạng TRK-XXXXXXXX (chữ thường được đổi in hoa), sai → 404', () => {
  assert.equal(parseMaDon('trk-ab12cd34'), 'TRK-AB12CD34');
  assert.throws(() => parseMaDon('TRK-123'), { status: 404 });
  assert.throws(() => parseMaDon("TRK-AB12CD34' OR 1=1"), { status: 404 });
  assert.throws(() => parseMaDon(undefined), { status: 404 });
});

test('Bộ lọc đơn: trạng thái lạ, ngày sai, từ ngày sau đến ngày → 400', () => {
  const f = parseListQuery({ trang_thai: 'da_xac_nhan', tour_id: '3', q: ' TRK ', page: '2' });
  assert.equal(f.trangThai, 'da_xac_nhan');
  assert.equal(f.tourId, 3);
  assert.equal(f.q, 'TRK');
  assert.equal(f.offset, 20);
  assert.throws(() => parseListQuery({ trang_thai: 'xoa_het' }), { status: 400 });
  assert.throws(() => parseListQuery({ tu_ngay: '2026-02-30' }), { status: 400 });
  assert.throws(() => parseListQuery({ tu_ngay: '2026-12-20', den_ngay: '2026-12-01' }), { status: 400 });
  assert.throws(() => parseListQuery({ tour_id: 'abc' }), { status: 400 });
});

test('Nhân viên chỉ thấy bước BR-02 hợp lệ; hoàn thành chỉ khi ngày về đã qua', () => {
  assert.deepEqual(allowedActions(order('da_xac_nhan', '2026-12-20'), TODAY).map((a) => a.trang_thai), ['hoan_thanh']);
  assert.deepEqual(allowedActions(order('da_xac_nhan', TODAY), TODAY), []);      // đang về hôm nay
  assert.deepEqual(allowedActions(order('da_xac_nhan', '2027-01-10'), TODAY), []); // chưa đi
  assert.deepEqual(allowedActions(order('can_hoan_tien'), TODAY).map((a) => a.trang_thai), ['da_hoan_tien']);
  for (const st of ['cho_thanh_toan', 'het_han', 'da_huy', 'yeu_cau_huy_doi', 'da_hoan_tien', 'hoan_thanh']) {
    assert.deepEqual(allowedActions(order(st), TODAY), [], st);
  }
});

test('Đổi trạng thái: thiếu lý do → 400; trạng thái ngoài quyền nhân viên → 400; sai bước → 409', () => {
  const ok = validateStatusChange({ trang_thai: 'hoan_thanh', ly_do: '  Đoàn về an toàn ' }, order('da_xac_nhan'), TODAY);
  assert.deepEqual(ok, { to: 'hoan_thanh', note: 'Đoàn về an toàn' });

  assert.throws(() => validateStatusChange({ trang_thai: 'hoan_thanh', ly_do: 'ok' }, order('da_xac_nhan'), TODAY), { status: 400 });
  assert.throws(() => validateStatusChange({ trang_thai: 'hoan_thanh' }, order('da_xac_nhan'), TODAY), { status: 400 });
  assert.throws(() => validateStatusChange({ trang_thai: 'hoan_thanh', ly_do: 'x'.repeat(256) }, order('da_xac_nhan'), TODAY), { status: 400 });
  // Xác nhận tay / hủy tay không phải bước của nhân viên
  assert.throws(() => validateStatusChange({ trang_thai: 'da_xac_nhan', ly_do: 'khách đã chuyển khoản' }, order('cho_thanh_toan'), TODAY), { status: 400 });
  assert.throws(() => validateStatusChange({ trang_thai: 'can_hoan_tien', ly_do: 'khách xin hủy' }, order('da_xac_nhan'), TODAY), { status: 400 });
  // Đúng loại nhưng sai trạng thái hiện tại
  assert.throws(() => validateStatusChange({ trang_thai: 'da_hoan_tien', ly_do: 'đã chuyển khoản' }, order('da_xac_nhan'), TODAY), { status: 409 });
  assert.throws(() => validateStatusChange({ trang_thai: 'hoan_thanh', ly_do: 'đã đi xong' }, order('hoan_thanh'), TODAY), { status: 409 });
});

test('Đánh dấu hoàn thành trước khi tour kết thúc → 409', () => {
  assert.throws(
    () => validateStatusChange({ trang_thai: 'hoan_thanh', ly_do: 'đánh dấu sớm' }, order('da_xac_nhan', '2027-01-10'), TODAY),
    { status: 409, message: /10\/01\/2027/ }
  );
});

test('Nhãn người thực hiện trong nhật ký', () => {
  assert.equal(actorText({ vai_tro: null }), 'Hệ thống');
  assert.equal(actorText({ vai_tro: 'quan_tri', nguoi_thuc_hien: 'Lan' }), 'Lan (Quản trị)');
  assert.equal(actorText({ vai_tro: 'khach', nguoi_thuc_hien: 'An' }), 'Khách (An)');
});

test('Hủy cả đợt: mọi bước chuyển nằm trong bảng BR-02', () => {
  for (const [from, to] of Object.entries(CANCEL_TARGET)) assert.ok(canTransition(from, to), `${from} → ${to}`);
  assert.equal(CANCEL_TARGET.cho_thanh_toan, 'da_huy');
  assert.equal(CANCEL_TARGET.da_xac_nhan, 'can_hoan_tien');
});

test('Hủy cả đợt: bắt buộc lý do 5–200 ký tự; đợt đã hủy / đã khởi hành → 409', () => {
  assert.equal(validateCancelReason({ ly_do: '  Mưa   bão lớn  ' }), 'Mưa bão lớn');
  assert.throws(() => validateCancelReason({ ly_do: 'mưa' }), { status: 400 });
  assert.throws(() => validateCancelReason({}), { status: 400 });
  assert.throws(() => validateCancelReason({ ly_do: 'x'.repeat(201) }), { status: 400 });
  assert.doesNotThrow(() => assertCancellable({ trang_thai: 'hoan', ngay_di: '2027-01-09' }, TODAY));
  assert.throws(() => assertCancellable({ trang_thai: 'huy', ngay_di: '2027-01-09' }, TODAY), { status: 409 });
  assert.throws(() => assertCancellable({ trang_thai: 'mo_ban', ngay_di: TODAY }, TODAY), { status: 409 });
});

test('Email hủy đợt: có mã đơn, lý do; đơn đã trả tiền có số tiền và hướng dẫn hoàn tiền', () => {
  const dep = { ten_tour: 'Lảo Thẩn', ngay_di: '2027-01-09' };
  const paid = buildCancelEmail({ ho_ten: 'An', ma_don: 'TRK-AB12CD34', tong_tien: 3290000 }, dep, 'Mưa bão', 'can_hoan_tien');
  assert.match(paid.subject, /TRK-AB12CD34/);
  assert.match(paid.text, /09\/01\/2027/);
  assert.match(paid.text, /Mưa bão/);
  assert.match(paid.text, /3\.290\.000đ/);
  assert.match(paid.text, /Chờ hoàn tiền/);
  const pending = buildCancelEmail({ ho_ten: 'An', ma_don: 'TRK-AB12CD34', tong_tien: 100 }, dep, 'Mưa bão', 'da_huy');
  assert.match(pending.text, /không bị trừ tiền/);
});

test('formatVND ở server', () => {
  assert.equal(formatVND(3290000), '3.290.000đ');
  assert.equal(formatVND(0), '0đ');
  assert.equal(formatVND(999), '999đ');
});

test('CSV: bọc ô có dấu phẩy/ngoặc kép, chặn công thức, có BOM', () => {
  assert.equal(csvCell('Nguyễn Văn A'), 'Nguyễn Văn A');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('nói "chào"'), '"nói ""chào"""');
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell('+84901'), "'+84901");
  assert.equal(csvCell(null), '');
  const csv = toCsv(['Họ tên', 'Năm sinh'], [['An', 1995]]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.equal(csv, '\uFEFFHọ tên,Năm sinh\r\nAn,1995\r\n');
});
