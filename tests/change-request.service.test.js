// Test hàm thuần của yêu cầu hủy/dời (F14, F32, BR-10) và ghi nhận hoàn tiền (không cần MySQL).
// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { changeRequestBlocker, canTransition } = require('../src/services/booking.service');
const { validateRequestBody, isMoveTarget } = require('../src/services/changeRequest.service');
const {
  parseListQuery, parseApproveNote, parseRejectReason, buildResultEmail,
} = require('../src/services/admin/changeRequest.service');
const { validateStatusChange } = require('../src/services/admin/order.service');

const TODAY = '2026-12-27';

test('BR-10: chỉ đơn đã xác nhận, trước ngày đi, chưa có yêu cầu chờ mới gửi được', () => {
  assert.equal(changeRequestBlocker({ trang_thai: 'da_xac_nhan', ngay_di: '2026-12-28' }, false, TODAY), null);
  // Ngày đi là hôm nay → không gửi được (muộn nhất hôm trước)
  assert.match(changeRequestBlocker({ trang_thai: 'da_xac_nhan', ngay_di: TODAY }, false, TODAY), /ngày khởi hành/);
  assert.match(changeRequestBlocker({ trang_thai: 'da_xac_nhan', ngay_di: '2026-12-01' }, false, TODAY), /ngày khởi hành/);
  assert.match(changeRequestBlocker({ trang_thai: 'da_xac_nhan', ngay_di: '2027-01-09' }, true, TODAY), /chờ xử lý/);
  assert.match(changeRequestBlocker({ trang_thai: 'yeu_cau_huy_doi', ngay_di: '2027-01-09' }, false, TODAY), /chờ xử lý/);
  for (const st of ['cho_thanh_toan', 'het_han', 'da_huy', 'can_hoan_tien', 'da_hoan_tien', 'hoan_thanh']) {
    assert.match(changeRequestBlocker({ trang_thai: st, ngay_di: '2027-01-09' }, false, TODAY), /đã xác nhận/, st);
  }
});

test('Mọi bước chuyển của hủy/dời nằm trong bảng BR-02', () => {
  assert.ok(canTransition('da_xac_nhan', 'yeu_cau_huy_doi'));   // khách gửi
  assert.ok(canTransition('yeu_cau_huy_doi', 'can_hoan_tien')); // duyệt hủy
  assert.ok(canTransition('yeu_cau_huy_doi', 'da_xac_nhan'));   // duyệt dời / từ chối
  assert.ok(canTransition('can_hoan_tien', 'da_hoan_tien'));    // ghi nhận hoàn tiền
  assert.ok(!canTransition('yeu_cau_huy_doi', 'da_huy'));
});

test('Dữ liệu gửi yêu cầu: loại lạ → 400; lý do 10–500 ký tự; dời phải chọn đợt', () => {
  assert.deepEqual(
    validateRequestBody({ loai: 'huy', ly_do: '  Gia đình có việc  gấp ' }),
    { loai: 'huy', lyDo: 'Gia đình có việc gấp', lichMoiId: null }
  );
  assert.deepEqual(
    validateRequestBody({ loai: 'doi', ly_do: 'Trùng lịch công tác', lich_moi_id: '15' }),
    { loai: 'doi', lyDo: 'Trùng lịch công tác', lichMoiId: 15 }
  );
  // Hủy thì bỏ qua lich_moi_id gửi kèm
  assert.equal(validateRequestBody({ loai: 'huy', ly_do: 'Gia đình có việc gấp', lich_moi_id: 3 }).lichMoiId, null);

  assert.throws(() => validateRequestBody({ loai: 'xoa', ly_do: 'Gia đình có việc gấp' }), { status: 400 });
  assert.throws(() => validateRequestBody(null), { status: 400 });
  const short = () => validateRequestBody({ loai: 'huy', ly_do: 'bận' });
  assert.throws(short, (err) => err.status === 400 && Boolean(err.errors.ly_do));
  assert.throws(() => validateRequestBody({ loai: 'huy', ly_do: 'x'.repeat(501) }), { status: 400 });
  const noDot = () => validateRequestBody({ loai: 'doi', ly_do: 'Trùng lịch công tác' });
  assert.throws(noDot, (err) => err.status === 400 && Boolean(err.errors.lich_moi_id));
  assert.throws(() => validateRequestBody({ loai: 'doi', ly_do: 'Trùng lịch công tác', lich_moi_id: '1 OR 1=1' }), { status: 400 });
});

test('Đợt dời được: cùng tour, khác đợt hiện tại, mở bán, sau hôm nay, đủ chỗ cho cả đơn', () => {
  const order = { tour_id: 5, lich_khoi_hanh_id: 10, so_nguoi: 2 };
  const dep = (x) => ({ id: 11, tour_id: 5, trang_thai: 'mo_ban', ngay_di: '2027-01-16', so_cho_trong: 2, ...x });
  assert.ok(isMoveTarget(dep(), order, TODAY));
  assert.ok(!isMoveTarget(dep({ id: 10 }), order, TODAY), 'đợt hiện tại');
  assert.ok(!isMoveTarget(dep({ tour_id: 6 }), order, TODAY), 'tour khác');
  assert.ok(!isMoveTarget(dep({ trang_thai: 'hoan' }), order, TODAY), 'đợt hoãn');
  assert.ok(!isMoveTarget(dep({ ngay_di: TODAY }), order, TODAY), 'đi hôm nay');
  assert.ok(!isMoveTarget(dep({ so_cho_trong: 1 }), order, TODAY), 'thiếu chỗ');
});

test('Quản trị: bộ lọc, ghi chú duyệt (tùy chọn ≤ 200), lý do từ chối bắt buộc 5–200', () => {
  const f = parseListQuery({ trang_thai: 'cho_xu_ly', loai: 'doi', page: '2' });
  assert.equal(f.trangThai, 'cho_xu_ly');
  assert.equal(f.loai, 'doi');
  assert.equal(f.offset, 20);
  assert.throws(() => parseListQuery({ trang_thai: 'xoa' }), { status: 400 });
  assert.throws(() => parseListQuery({ loai: 'abc' }), { status: 400 });

  assert.equal(parseApproveNote({}), '');
  assert.equal(parseApproveNote({ ghi_chu: '  Đã gọi khách  ' }), 'Đã gọi khách');
  assert.throws(() => parseApproveNote({ ghi_chu: 'x'.repeat(201) }), { status: 400 });

  assert.equal(parseRejectReason({ ly_do: 'Đợt mới đã kín chỗ' }), 'Đợt mới đã kín chỗ');
  assert.throws(() => parseRejectReason({}), { status: 400 });
  assert.throws(() => parseRejectReason({ ly_do: 'ko' }), { status: 400 });
  assert.throws(() => parseRejectReason({ ly_do: 'x'.repeat(201) }), { status: 400 });
});

test('Email kết quả: có mã đơn; hủy có số tiền đã trả; dời có ngày mới; từ chối có lý do', () => {
  const r = {
    khach: 'Cúc', ma_don: 'TRK-AB12CD34', ten_tour: 'Bidoup', ngay_di: '2027-01-09', tong_tien: 3290000,
    loai: 'huy', lich_moi_ngay_di: null, lich_moi_ngay_ve: null,
  };
  const huy = buildResultEmail(r, 'huy', '');
  assert.match(huy.subject, /TRK-AB12CD34/);
  assert.match(huy.text, /3\.290\.000đ/);
  assert.match(huy.text, /Chờ hoàn tiền/);

  const doi = buildResultEmail({ ...r, loai: 'doi', lich_moi_ngay_di: '2027-01-30', lich_moi_ngay_ve: '2027-01-31' }, 'doi', 'Hẹn gặp bạn');
  assert.match(doi.text, /30\/01\/2027/);
  assert.match(doi.text, /Hẹn gặp bạn/);

  const no = buildResultEmail(r, 'tu_choi', 'Đã quá hạn chính sách');
  assert.match(no.text, /Lý do: Đã quá hạn chính sách/);
  assert.match(no.text, /Đã xác nhận/);
});

test('Ghi nhận hoàn tiền: số tiền 1..tổng tiền, ngày từ ngày đặt tới hôm nay, ghi chú ≤ 200', () => {
  const order = { trang_thai: 'can_hoan_tien', ngay_ve: '2027-01-10', tong_tien: 3290000, ngay_tao: '2026-12-20 09:00:00' };
  const body = (x) => ({ trang_thai: 'da_hoan_tien', ly_do: 'CK Vietcombank', so_tien_hoan: 3290000, ngay_hoan_tien: '2026-12-27', ...x });

  assert.deepEqual(validateStatusChange(body(), order, TODAY), {
    to: 'da_hoan_tien', note: 'CK Vietcombank', refund: { soTien: 3290000, ngay: '2026-12-27' },
  });
  assert.equal(validateStatusChange(body({ so_tien_hoan: '1500000' }), order, TODAY).refund.soTien, 1500000);

  const bad = (x, field) => assert.throws(
    () => validateStatusChange(body(x), order, TODAY),
    (err) => err.status === 400 && Boolean(err.errors[field]),
    field
  );
  bad({ so_tien_hoan: 0 }, 'so_tien_hoan');
  bad({ so_tien_hoan: 3290001 }, 'so_tien_hoan');      // hoàn nhiều hơn tổng tiền
  bad({ so_tien_hoan: 1.5 }, 'so_tien_hoan');
  bad({ so_tien_hoan: undefined }, 'so_tien_hoan');
  bad({ ngay_hoan_tien: '2026-12-28' }, 'ngay_hoan_tien'); // sau hôm nay
  bad({ ngay_hoan_tien: '2026-12-19' }, 'ngay_hoan_tien'); // trước ngày đặt
  bad({ ngay_hoan_tien: '2026-02-30' }, 'ngay_hoan_tien');
  bad({ ly_do: 'x'.repeat(201) }, 'ly_do');
  // Sai trạng thái hiện tại vẫn báo 409 trước khi xét số tiền
  assert.throws(() => validateStatusChange(body(), { ...order, trang_thai: 'da_xac_nhan' }, TODAY), { status: 409 });
});
