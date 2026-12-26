// Kiểm thử trang tài khoản với CSDL thật (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-account-db.js
// Cần: MySQL đang chạy, đã "npm run db:seed". Script tự xóa đơn thử và trả lại hồ sơ khach1 khi chạy xong.
// Kiểm tra:
//   1. khach1 thấy đơn mẫu, lọc theo trạng thái, lịch sử tour có chuyến hoàn thành (BR-06).
//   2. khach2 KHÔNG xem / hủy được đơn của khach1 (→ null / 404).
//   3. Khách tự hủy đơn chờ thanh toán → da_huy, có nhật ký, chỗ mở lại ngay; hủy lần 2 → 409 (BR-02).
//   4. Hồ sơ: SĐT trùng người khác → 409; lưu được liên hệ khẩn cấp. Đổi mật khẩu sai mật khẩu cũ → 400.
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const { pool } = require('../src/config/db');
const accountService = require('../src/services/account.service');
const bookingService = require('../src/services/booking.service');
const departureModel = require('../src/models/departure.model');

let failed = 0;
function check(ok, message) {
  console.log((ok ? '  ĐẠT   ' : '  LỖI   ') + message);
  if (!ok) failed += 1;
}
async function expectError(promise, status, message) {
  try {
    await promise;
    check(false, `${message} (không có lỗi)`);
  } catch (err) {
    check(err.status === status, `${message} (${err.status} ${err.message})`);
  }
}

async function user(email) {
  const [rows] = await pool.execute('SELECT id, ho_ten, so_dien_thoai, lien_he_khan_cap FROM nguoi_dung WHERE email = ?', [email]);
  if (!rows[0]) throw new Error(`Không thấy tài khoản ${email} – hãy chạy npm run db:seed`);
  return rows[0];
}

async function main() {
  const createdCodes = [];
  const k1 = await user('khach1@trekaholic.local');
  const k2 = await user('khach2@trekaholic.local');
  try {
    /* ---------- 1. Danh sách đơn, lịch sử tour ---------- */
    console.log('1. Danh sách đơn và lịch sử tour của khach1');
    const list = await accountService.listOrders(k1.id, {});
    check(list.total >= 2, `khach1 có ${list.total} đơn mẫu`);
    const [[dbCount]] = await pool.execute('SELECT COUNT(*) AS n FROM don_dat WHERE nguoi_dung_id = ?', [k1.id]);
    check(list.total === Number(dbCount.n), 'Số đơn khớp CSDL (chỉ đơn của khach1)');
    const done = await accountService.listOrders(k1.id, { trang_thai: 'hoan_thanh' });
    check(done.total >= 1 && done.items.every((o) => o.trang_thai === 'hoan_thanh'), `Lọc hoan_thanh: ${done.total} đơn, đều đúng trạng thái`);
    const trips = await accountService.listTrips(k1.id);
    check(trips.tong_so_chuyen >= 1 && trips.items[0].ten_tour, `Lịch sử tour: ${trips.tong_so_chuyen} chuyến (${trips.items[0] && trips.items[0].ten_tour})`);
    const trips2 = await accountService.listTrips(k2.id);
    check(trips2.tong_so_chuyen === 0, 'khach2 chưa có chuyến hoàn thành');

    const sample = list.items[0].ma_don;
    const detail = await bookingService.getOrderForUser(sample, k1.id);
    check(detail && Array.isArray(detail.lich_su) && detail.lich_su.length >= 1, `Chi tiết ${sample} có ${detail.lich_su.length} dòng lịch sử trạng thái`);
    check(detail.lich_su.every((l) => !('nguoi_thuc_hien_id' in l)), 'Lịch sử không lộ id người thực hiện');

    /* ---------- 2. Quyền ---------- */
    console.log('\n2. khach2 không xem / hủy được đơn của khach1');
    check(await bookingService.getOrderForUser(sample, k2.id) === null, 'khach2 xem đơn khach1 → null (API trả 404)');
    await expectError(bookingService.cancelPendingOrder(sample, k2.id), 404, 'khach2 hủy đơn khach1 → 404');
    await expectError(bookingService.cancelPendingOrder('TRK-KHONGCO1', k1.id), 404, 'Mã đơn không có → 404');

    /* ---------- 3. Tự hủy đơn chờ thanh toán ---------- */
    console.log('\n3. Khách tự hủy đơn chờ thanh toán');
    const [deps] = await pool.execute(
      `SELECT lk.id FROM lich_khoi_hanh lk JOIN tour t ON t.id = lk.tour_id
       WHERE t.trang_thai = 'hien' AND lk.trang_thai = 'mo_ban' AND lk.ngay_di > CURDATE() ORDER BY lk.ngay_di DESC LIMIT 1`
    );
    const depId = deps[0].id;
    const before = (await departureModel.findByIdWithTour(depId)).so_cho_trong;
    const cart = { lich_khoi_hanh_id: depId, hang_ve: 'tu_tuc', so_nguoi: 2, trang_bi: [] };
    const { ma_don: code } = await bookingService.createOrder({
      userId: k1.id, cart, body: { nguoi_di: [{ ho_ten: 'Khách Thử A', nam_sinh: 1995 }, { ho_ten: 'Khách Thử B', nam_sinh: 1996 }], dong_y_mien_tru: true },
    });
    createdCodes.push(code);
    const held = (await departureModel.findByIdWithTour(depId)).so_cho_trong;
    check(held === before - 2, `Tạo đơn giữ 2 chỗ (${before} → ${held})`);
    const pending = await bookingService.getOrderForUser(code, k1.id);
    check(pending.co_the_huy === true, 'Đơn mới: co_the_huy = true');
    const listed = (await accountService.listOrders(k1.id, { trang_thai: 'cho_thanh_toan' })).items.find((o) => o.ma_don === code);
    check(listed && listed.con_han === true, 'Danh sách đơn: con_han = true (hiện nút Tiếp tục)');

    await bookingService.cancelPendingOrder(code, k1.id);
    const after = (await departureModel.findByIdWithTour(depId)).so_cho_trong;
    check(after === before, `Hủy xong chỗ mở lại ngay (${held} → ${after})`);
    const cancelled = await bookingService.getOrderForUser(code, k1.id);
    check(cancelled.trang_thai === 'da_huy' && cancelled.co_the_huy === false, 'Đơn chuyển da_huy, không còn nút hủy');
    const lastLog = cancelled.lich_su[cancelled.lich_su.length - 1];
    check(lastLog.tu_trang_thai === 'cho_thanh_toan' && lastLog.sang_trang_thai === 'da_huy' && lastLog.nguoi_thuc_hien === 'Bạn',
      'Nhật ký: cho_thanh_toan → da_huy, người thực hiện "Bạn"');
    await expectError(bookingService.cancelPendingOrder(code, k1.id), 409, 'Hủy lần 2 → 409');

    // Đơn quá hạn (chưa kịp dọn) cũng không hủy được
    const { ma_don: code2 } = await bookingService.createOrder({
      userId: k1.id, cart: { ...cart, so_nguoi: 1 }, body: { nguoi_di: [{ ho_ten: 'Khách Thử C', nam_sinh: 1990 }], dong_y_mien_tru: true },
    });
    createdCodes.push(code2);
    await pool.execute('UPDATE don_dat SET het_han_luc = NOW() - INTERVAL 1 MINUTE WHERE ma_don = ?', [code2]);
    await expectError(bookingService.cancelPendingOrder(code2, k1.id), 409, 'Đơn đã quá hạn giữ chỗ → 409');

    /* ---------- 4. Hồ sơ, mật khẩu ---------- */
    console.log('\n4. Hồ sơ và mật khẩu');
    await expectError(
      accountService.updateProfile(k1.id, { ho_ten: k1.ho_ten, so_dien_thoai: k2.so_dien_thoai }),
      409, 'Đổi sang SĐT của khach2 → 409'
    );
    const saved = await accountService.updateProfile(k1.id, {
      ho_ten: k1.ho_ten, so_dien_thoai: k1.so_dien_thoai, lien_he_khan_cap: 'Người thân thử – 0900000099', email: 'doi@x.vn',
    });
    check(saved.lien_he_khan_cap === 'Người thân thử – 0900000099', 'Lưu được liên hệ khẩn cấp');
    check(saved.email === 'khach1@trekaholic.local', 'Email không bị đổi');
    await expectError(
      accountService.changePassword(k1.id, { mat_khau_cu: 'SaiMatKhau999', mat_khau_moi: 'MoiHon12345' }),
      400, 'Sai mật khẩu hiện tại → 400'
    );
  } finally {
    for (const code of createdCodes) await pool.execute('DELETE FROM don_dat WHERE ma_don = ?', [code]);
    await pool.execute('UPDATE nguoi_dung SET lien_he_khan_cap = ? WHERE id = ?', [k1.lien_he_khan_cap, k1.id]);
    console.log(`\nĐã xóa ${createdCodes.length} đơn thử, trả lại hồ sơ khach1.`);
  }
}

main()
  .catch((err) => {
    console.error('Script dừng vì lỗi:', err.message);
    failed += 1;
  })
  .finally(async () => {
    await pool.end();
    console.log(failed ? `\nCÓ ${failed} KIỂM TRA LỖI` : '\nTẤT CẢ ĐỀU ĐẠT');
    process.exitCode = failed ? 1 : 0;
  });
