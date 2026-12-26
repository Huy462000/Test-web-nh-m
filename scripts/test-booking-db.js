// Kiểm thử đặt tour với CSDL thật (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-booking-db.js
// Cần: MySQL đang chạy, đã "npm run db:seed". Script tự xóa các đơn thử khi chạy xong.
// Kiểm tra:
//   1. Hai khách tranh chỗ cuối của đợt gần hết chỗ cùng lúc → chỉ 1 đơn thành công (BR-01).
//   2. Đơn quá hạn → expireOverdueOrders chuyển 'het_han', ghi nhật ký, trả lại chỗ (BR-01, BR-02).
//   3. khach1 (có đơn hoàn thành) được giảm 5% tiền vé, khach2 không (BR-04).
//   4. Khách khác không xem được đơn; bước chuyển trạng thái sai bị từ chối.
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp (xem docs/PROGRESS.md – Giai đoạn 1).
const { pool } = require('../src/config/db');
const env = require('../src/config/env');
const bookingService = require('../src/services/booking.service');
const cartService = require('../src/services/cart.service');
const departureModel = require('../src/models/departure.model');

let failed = 0;
function check(ok, message) {
  console.log((ok ? '  ĐẠT   ' : '  LỖI   ') + message);
  if (!ok) failed += 1;
}

// Người đi giả cho đơn thử
const fakeTravelers = (n) => Array.from({ length: n }, (_, i) => ({ ho_ten: `Khách Thử ${i + 1}`, nam_sinh: 1995 }));

async function userId(email) {
  const [rows] = await pool.execute('SELECT id FROM nguoi_dung WHERE email = ?', [email]);
  if (!rows[0]) throw new Error(`Không thấy tài khoản ${email} – hãy chạy npm run db:seed`);
  return rows[0].id;
}

async function main() {
  const createdCodes = [];
  try {
    const khach1 = await userId('khach1@trekaholic.local');
    const khach2 = await userId('khach2@trekaholic.local');

    // Đợt sắp tới ít chỗ trống nhất của Bà Đen (seed để còn 1 chỗ)
    const [deps] = await pool.execute(
      `SELECT lk.id FROM lich_khoi_hanh lk JOIN tour t ON t.id = lk.tour_id
       WHERE t.slug = 'ba-den-cot-dien' AND lk.trang_thai = 'mo_ban' AND lk.ngay_di > CURDATE()
       ORDER BY lk.ngay_di`
    );
    if (deps.length < 2) throw new Error('Thiếu đợt khởi hành của Bà Đen – hãy chạy npm run db:seed');
    const nearDep = await departureModel.findByIdWithTour(deps[0].id);
    const otherDepId = deps[1].id;
    const seats = nearDep.so_cho_trong;
    console.log(`Đợt ${nearDep.id} (${nearDep.ngay_di}) đang còn ${seats} chỗ.`);
    if (seats < 1) throw new Error('Đợt thử đã hết chỗ – hãy chạy lại npm run db:seed');

    /* ---------- 1. Tranh chỗ cuối ---------- */
    console.log('\n1. Hai khách cùng đặt hết số chỗ còn lại, cùng lúc');
    const cart = { lich_khoi_hanh_id: nearDep.id, hang_ve: 'tron_goi', so_nguoi: seats, trang_bi: [] };
    const body = { nguoi_di: fakeTravelers(seats), dong_y_mien_tru: true };
    const results = await Promise.allSettled([
      bookingService.createOrder({ userId: khach1, cart, body }),
      bookingService.createOrder({ userId: khach2, cart, body }),
    ]);
    const ok = results.filter((r) => r.status === 'fulfilled');
    const fail = results.filter((r) => r.status === 'rejected');
    ok.forEach((r) => createdCodes.push(r.value.ma_don));
    check(ok.length === 1, `Đúng 1 đơn thành công (thực tế: ${ok.length})`);
    check(fail.length === 1 && fail[0].reason.status === 409,
      `Đơn còn lại bị từ chối 409 (thực tế: ${fail.map((r) => r.reason.status + ' ' + r.reason.message).join('; ')})`);
    const afterRace = await departureModel.findByIdWithTour(nearDep.id);
    check(afterRace.so_cho_trong === 0, `Chỗ trống sau khi đặt = 0 (thực tế: ${afterRace.so_cho_trong})`);
    if (!ok.length) throw new Error('Không có đơn nào thành công – dừng');

    const winnerCode = ok[0].value.ma_don;
    const winnerId = results[0].status === 'fulfilled' ? khach1 : khach2;
    const loserId = winnerId === khach1 ? khach2 : khach1;
    const [[order]] = await pool.execute(
      'SELECT id, trang_thai, TIMESTAMPDIFF(MINUTE, NOW(), het_han_luc) AS phut FROM don_dat WHERE ma_don = ?', [winnerCode]);
    check(order.trang_thai === 'cho_thanh_toan', 'Đơn mới ở trạng thái cho_thanh_toan');
    check(Number(order.phut) >= env.holdMinutes - 1 && Number(order.phut) <= env.holdMinutes,
      `Giữ chỗ khoảng ${env.holdMinutes} phút (thực tế: ${order.phut})`);
    check(/^TRK-[A-Z0-9]{8}$/.test(winnerCode), `Mã đơn đúng dạng TRK-XXXXXXXX (${winnerCode})`);

    /* ---------- 4. Quyền xem đơn, bước chuyển sai ---------- */
    console.log('\n4. Quyền xem đơn và bước chuyển trạng thái');
    check(await bookingService.getOrderForUser(winnerCode, winnerId) !== null, 'Chủ đơn xem được đơn');
    check(await bookingService.getOrderForUser(winnerCode, loserId) === null, 'Khách khác KHÔNG xem được đơn');
    try {
      await bookingService.changeOrderStatus(order.id, 'hoan_thanh', null);
      check(false, 'cho_thanh_toan → hoan_thanh phải bị từ chối');
    } catch (err) {
      check(err.status === 409, 'cho_thanh_toan → hoan_thanh bị từ chối (409)');
    }

    /* ---------- 2. Hết hạn giữ chỗ ---------- */
    console.log('\n2. Đơn quá hạn giữ chỗ');
    await pool.execute('UPDATE don_dat SET het_han_luc = NOW() - INTERVAL 1 MINUTE WHERE id = ?', [order.id]);
    const beforeExpire = await departureModel.findByIdWithTour(nearDep.id);
    check(beforeExpire.so_cho_trong === seats, `Câu BR-01 đã bỏ qua đơn quá hạn ngay cả trước khi dọn (còn ${beforeExpire.so_cho_trong} chỗ)`);
    const n = await bookingService.expireOverdueOrders();
    check(n >= 1, `expireOverdueOrders đã chuyển ${n} đơn`);
    const [[expired]] = await pool.execute('SELECT trang_thai FROM don_dat WHERE id = ?', [order.id]);
    check(expired.trang_thai === 'het_han', `Đơn chuyển sang het_han (thực tế: ${expired.trang_thai})`);
    const [logs] = await pool.execute(
      "SELECT 1 FROM nhat_ky_don WHERE don_dat_id = ? AND tu_trang_thai = 'cho_thanh_toan' AND sang_trang_thai = 'het_han' AND nguoi_thuc_hien_id IS NULL",
      [order.id]);
    check(logs.length === 1, 'Có 1 dòng nhat_ky_don cho_thanh_toan → het_han (hệ thống)');
    const [[again]] = await pool.execute('SELECT COUNT(*) AS n FROM nhat_ky_don WHERE don_dat_id = ?', [order.id]);
    await bookingService.expireOverdueOrders();
    const [[again2]] = await pool.execute('SELECT COUNT(*) AS n FROM nhat_ky_don WHERE don_dat_id = ?', [order.id]);
    check(Number(again.n) === Number(again2.n), 'Chạy dọn lần nữa không ghi nhật ký trùng');
    try {
      await bookingService.changeOrderStatus(order.id, 'cho_thanh_toan', null);
      check(false, 'het_han → cho_thanh_toan phải bị từ chối');
    } catch (err) {
      check(err.status === 409, 'het_han → cho_thanh_toan bị từ chối (409)');
    }

    /* ---------- 3. Ưu đãi khách cũ ---------- */
    console.log('\n3. Ưu đãi khách cũ (BR-04)');
    const cart2 = { lich_khoi_hanh_id: otherDepId, hang_ve: 'tron_goi', so_nguoi: 2, trang_bi: [{ trang_bi_id: 1, so_luong: 2 }] };
    const v1 = await cartService.getCartView(cart2, khach1);
    const v2 = await cartService.getCartView(cart2, khach2);
    const expected = Math.floor((v1.tien_ve * env.loyaltyDiscountPercent) / 100 / 1000) * 1000;
    check(v1.giam_gia === expected && expected > 0, `khach1 giảm ${v1.giam_gia}đ = ${env.loyaltyDiscountPercent}% của ${v1.tien_ve}đ, làm tròn nghìn`);
    check(v1.tong_tien === v1.tien_ve + v1.tien_thue - v1.giam_gia, 'khach1: tổng = vé + thuê − giảm');
    check(v2.giam_gia === 0, `khach2 không được giảm (giam_gia = ${v2.giam_gia})`);
    const v0 = await cartService.getCartView(cart2, null);
    check(v0.giam_gia === 0, 'Chưa đăng nhập không thấy giảm giá');

    // Đơn thật của khach1 cũng lưu đúng giảm giá
    const r1 = await bookingService.createOrder({ userId: khach1, cart: cart2, body: { nguoi_di: fakeTravelers(2), dong_y_mien_tru: true } });
    createdCodes.push(r1.ma_don);
    const [[o1]] = await pool.execute('SELECT tien_ve, tien_thue, giam_gia, tong_tien FROM don_dat WHERE ma_don = ?', [r1.ma_don]);
    check(Number(o1.giam_gia) === expected && Number(o1.tong_tien) === v1.tong_tien, `Đơn của khach1 lưu giam_gia ${o1.giam_gia}đ, tổng ${o1.tong_tien}đ`);
  } finally {
    // Dọn đơn thử (nguoi_di, don_trang_bi, nhat_ky_don tự xóa theo ON DELETE CASCADE)
    for (const code of createdCodes) {
      await pool.execute('DELETE FROM don_dat WHERE ma_don = ?', [code]);
    }
    console.log(`\nĐã xóa ${createdCodes.length} đơn thử.`);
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
