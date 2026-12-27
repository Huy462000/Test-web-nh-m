// Kiểm thử đánh giá sau chuyến đi (F15, F38, BR-11) với CSDL thật (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-review-db.js
// Cần: MySQL đang chạy, đã "npm run db:reset" (bảng danh_gia có cột ly_do_an, an_luc, nguoi_an_id).
// Script tự tạo 1 đợt đã qua + vài đơn thử (người đi tên "Người Thử Nghiệm") và xóa hết khi chạy xong.
// Kiểm tra:
//   1. Đơn chưa hoàn thành → 409; đơn người khác → 404; sai số sao → 400; đánh giá lần 2 → 409.
//   2. Điểm trung bình + số đánh giá trên thẻ tour (listTours), chi tiết tour và danh sách công khai; tên rút gọn.
//   3. Ẩn (thiếu lý do → 400) → không hiện ở trang khách, không tính điểm; khách vẫn thấy kèm lý do; hiện lại → tính lại.
//   4. HTTP: chưa đăng nhập → 401; khách gửi đánh giá qua API → 201; khách và Điều hành vào /api/admin/reviews → 403;
//      Quản trị → 200, ẩn được. Bỏ qua nếu mật khẩu demo trong .env không khớp CSDL (L13).
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const crypto = require('crypto');
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const app = require('../src/app');
const { store } = require('../src/config/session');
const reviewService = require('../src/services/review.service');
const adminReviewService = require('../src/services/admin/review.service');
const tourService = require('../src/services/tour.service');
const accountService = require('../src/services/account.service');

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
  const [rows] = await pool.execute('SELECT id, ho_ten FROM nguoi_dung WHERE email = ?', [email]);
  if (!rows[0]) throw new Error(`Không thấy tài khoản ${email} – hãy chạy npm run db:seed`);
  return rows[0];
}

const createdOrders = [];
let createdDep = null;
const randomCode = () => 'TRK-' + crypto.randomBytes(6).toString('hex').toUpperCase().slice(0, 8);

async function insertOrder(userId, depId, trangThai) {
  const ma = randomCode();
  const [r] = await pool.execute(
    `INSERT INTO don_dat (ma_don, nguoi_dung_id, lich_khoi_hanh_id, hang_ve, so_nguoi, don_gia_ve, tien_ve, tien_thue,
       giam_gia, tong_tien, trang_thai, het_han_luc, dong_y_mien_tru_luc)
     VALUES (?, ?, ?, 'tron_goi', 1, 1000000, 1000000, 0, 0, 1000000, ?, NOW(), NOW())`,
    [ma, userId, depId, trangThai]
  );
  await pool.execute("INSERT INTO nguoi_di (don_dat_id, ho_ten, nam_sinh) VALUES (?, 'Người Thử Nghiệm', 1995)", [r.insertId]);
  createdOrders.push(r.insertId);
  return { id: r.insertId, ma };
}

// Tìm thẻ tour trong danh sách công khai: lần lượt các trang tới khi thấy slug
async function cardOf(slug) {
  for (let page = 1; page <= 20; page += 1) {
    const r = await tourService.listTours({ page: String(page) });
    const found = r.tours.find((t) => t.slug === slug);
    if (found || page >= r.so_trang) return found;
  }
  return undefined;
}

/* ---------------- HTTP: gọi API như trình duyệt ---------------- */
function httpClient(base) {
  let cookie = '';
  return async function call(method, path, body) {
    const headers = { Accept: 'application/json', Origin: env.appUrl };
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(base + path, { method, headers, body: payload });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
}

async function httpTests(k2, depId, slug) {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const asK2 = httpClient(base);
    const asDh = httpClient(base);
    const asAd = httpClient(base);
    const guest = httpClient(base);
    const login = (c, email) => c('POST', '/api/auth/login', { tai_khoan: email, mat_khau: env.demoPassword });
    const l = await login(asK2, 'khach2@trekaholic.local');
    if (l.status !== 200) {
      console.log(`  BỎ QUA  Không đăng nhập được bằng DEMO_PASSWORD trong .env (${l.status}) – xem L13. Phần HTTP không chạy.`);
      return;
    }
    await login(asDh, 'dieuhanh@trekaholic.local');
    await login(asAd, 'admin@trekaholic.local');

    const o = await insertOrder(k2.id, depId, 'hoan_thanh');
    const path = `/api/account/orders/${o.ma}/review`;
    let r = await guest('POST', path, { so_sao: 5 });
    check(r.status === 401, `Chưa đăng nhập gửi đánh giá → 401 (${r.status})`);
    r = await asK2('POST', path, { so_sao: 9 });
    check(r.status === 400 && r.data.errors && r.data.errors.so_sao, `Sai số sao qua API → 400 kèm lỗi ô so_sao (${r.status})`);
    r = await asK2('POST', path, { so_sao: 3, noi_dung: 'Đường hơi trơn, <script>alert(1)</script> hướng dẫn viên nhiệt tình' });
    check(r.status === 201 && r.data.data.so_sao === 3, `khach2 gửi đánh giá → 201 (${r.status})`);
    r = await asK2('POST', path, { so_sao: 4 });
    check(r.status === 409, `Gửi lần 2 qua API → 409 (${r.status})`);
    r = await asK2('GET', '/api/account/trips');
    check(r.status === 200 && r.data.data.items.some((t) => t.ma_don === o.ma && t.danh_gia && t.danh_gia.so_sao === 3),
      'Lịch sử tour trả kèm đánh giá của chính khách');

    r = await guest('GET', `/api/tours/${slug}/reviews`);
    const item = r.status === 200 && r.data.data.items.find((x) => x.so_sao === 3);
    check(!!item && item.ten_hien_thi !== k2.ho_ten && !('email' in item) && /<script>/.test(item.noi_dung),
      `Danh sách công khai: tên rút gọn "${item && item.ten_hien_thi}", không có email, nội dung trả nguyên văn (trang dùng textContent)`);
    r = await guest('GET', '/api/tours/khong-co-tour-nay/reviews');
    check(r.status === 404, `Tour không tồn tại → 404 (${r.status})`);
    r = await guest('GET', `/api/tours/${slug}/reviews?page=abc`);
    check(r.status === 400, `Số trang sai → 400 (${r.status})`);

    r = await asK2('GET', '/api/admin/reviews');
    check(r.status === 403, `Khách vào /api/admin/reviews → 403 (${r.status})`);
    r = await asDh('GET', '/api/admin/reviews');
    check(r.status === 403, `Điều hành vào /api/admin/reviews → 403 (${r.status})`);
    r = await asDh('PATCH', '/api/admin/reviews/1', { trang_thai: 'an', ly_do: 'Thử quyền' });
    check(r.status === 403, `Điều hành ẩn đánh giá → 403 (${r.status})`);
    r = await asAd('GET', '/api/admin/reviews?so_sao=3');
    const row = r.status === 200 && r.data.data.items.find((x) => x.ma_don === o.ma);
    check(!!row, `Quản trị xem danh sách, lọc 3 sao → 200, có đánh giá vừa gửi (${r.status})`);
    r = await asAd('GET', '/api/admin/reviews?so_sao=7');
    check(r.status === 400, `Bộ lọc sai → 400 (${r.status})`);
    if (row) {
      r = await asAd('PATCH', `/api/admin/reviews/${row.id}`, { trang_thai: 'an' });
      check(r.status === 400, `Ẩn thiếu lý do qua API → 400 (${r.status})`);
      r = await asAd('PATCH', `/api/admin/reviews/${row.id}`, { trang_thai: 'an', ly_do: 'Chứa mã HTML không phù hợp' });
      check(r.status === 200 && r.data.data.trang_thai === 'an' && r.data.data.nguoi_an, `Quản trị ẩn → 200, ghi người ẩn (${r.status})`);
    }
  } finally {
    server.close();
  }
}

async function main() {
  const k1 = await user('khach1@trekaholic.local');
  const k2 = await user('khach2@trekaholic.local');
  const admin = await user('admin@trekaholic.local');
  // Tour đang hiện, chưa có đánh giá nào → điểm kiểm tra được chính xác
  const [[tour]] = await pool.execute(
    `SELECT t.id, t.slug FROM tour t
     WHERE t.trang_thai = 'hien'
       AND NOT EXISTS (SELECT 1 FROM danh_gia g JOIN don_dat d ON d.id = g.don_dat_id
                       JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id WHERE lk.tour_id = t.id)
     ORDER BY t.id LIMIT 1`
  );
  if (!tour) throw new Error('Không có tour nào chưa có đánh giá – hãy chạy npm run db:reset');
  const [dep] = await pool.execute(
    `INSERT INTO lich_khoi_hanh (tour_id, ngay_di, ngay_ve, so_cho, gia_tron_goi, gia_tu_tuc, trang_thai)
     VALUES (?, CURDATE() - INTERVAL 10 DAY, CURDATE() - INTERVAL 9 DAY, 15, 1000000, 800000, 'dong')`,
    [tour.id]
  );
  createdDep = dep.insertId;

  try {
    console.log(`1. Gửi đánh giá (tour ${tour.slug})`);
    const done1 = await insertOrder(k1.id, createdDep, 'hoan_thanh');
    const done2 = await insertOrder(k1.id, createdDep, 'hoan_thanh');
    const paid = await insertOrder(k1.id, createdDep, 'da_xac_nhan');
    await expectError(reviewService.createReview(paid.ma, k1.id, { so_sao: 5 }), 409, 'Đơn "Đã xác nhận" (chưa hoàn thành) → 409');
    await expectError(reviewService.createReview(done1.ma, k2.id, { so_sao: 5 }), 404, 'Đơn của người khác → 404');
    await expectError(reviewService.createReview('TRK-KHONGCO1', k1.id, { so_sao: 5 }), 404, 'Mã đơn không có → 404');
    await expectError(reviewService.createReview(done1.ma, k1.id, { so_sao: 0 }), 400, '0 sao → 400');
    const own = await reviewService.createReview(done1.ma, k1.id, { so_sao: 5, noi_dung: 'Cảnh đẹp, đoàn vui' });
    check(own.so_sao === 5 && own.trang_thai === 'hien', 'Đơn hoàn thành → tạo đánh giá 5 sao');
    await expectError(reviewService.createReview(done1.ma, k1.id, { so_sao: 1 }), 409, 'Đánh giá lần 2 cùng đơn → 409 (không sửa được)');
    await reviewService.createReview(done2.ma, k1.id, { so_sao: 4 });

    console.log('2. Điểm trung bình');
    let card = await cardOf(tour.slug);
    check(card && card.diem_tb === 4.5 && card.so_danh_gia === 2, `Thẻ tour: ${card && card.diem_tb} điểm, ${card && card.so_danh_gia} đánh giá (mong đợi 4.5 / 2)`);
    let detail = await tourService.getTourDetail(tour.slug);
    check(detail.diem_tb === 4.5 && detail.so_danh_gia === 2, 'Chi tiết tour: 4.5 điểm, 2 đánh giá');
    let list = await reviewService.listTourReviews(tour.slug, {});
    check(list.items.length === 2 && list.items.every((x) => x.ten_hien_thi === reviewService.shortName(k1.ho_ten)),
      `Danh sách công khai 2 đánh giá, tên rút gọn "${list.items[0] && list.items[0].ten_hien_thi}"`);

    console.log('3. Ẩn / hiện lại');
    const [[rv]] = await pool.execute('SELECT id FROM danh_gia WHERE don_dat_id = ?', [done2.id]);
    await expectError(adminReviewService.setVisibility(rv.id, { trang_thai: 'an', ly_do: 'abc' }, admin.id), 400, 'Ẩn với lý do < 5 ký tự → 400');
    await expectError(adminReviewService.setVisibility(999999, { trang_thai: 'an', ly_do: 'Không phù hợp' }, admin.id), 404, 'Đánh giá không có → 404');
    const hidden = await adminReviewService.setVisibility(rv.id, { trang_thai: 'an', ly_do: 'Nội dung không liên quan' }, admin.id);
    check(hidden.trang_thai === 'an' && hidden.nguoi_an === admin.ho_ten && hidden.an_luc, 'Ẩn → lưu lý do, người ẩn, lúc ẩn');
    await expectError(adminReviewService.setVisibility(rv.id, { trang_thai: 'an', ly_do: 'Ẩn lần nữa' }, admin.id), 409, 'Ẩn đánh giá đang ẩn → 409');
    card = await cardOf(tour.slug);
    check(card.diem_tb === 5 && card.so_danh_gia === 1, `Sau khi ẩn: thẻ tour ${card.diem_tb} điểm, ${card.so_danh_gia} đánh giá`);
    list = await reviewService.listTourReviews(tour.slug, {});
    check(list.items.length === 1 && list.items[0].so_sao === 5, 'Danh sách công khai không còn đánh giá bị ẩn');
    const trips = await accountService.listTrips(k1.id);
    const mine = trips.items.find((t) => t.ma_don === done2.ma);
    check(mine && mine.danh_gia && mine.danh_gia.trang_thai === 'an' && mine.danh_gia.ly_do_an === 'Nội dung không liên quan',
      'Khách vẫn thấy đánh giá của mình kèm lý do ẩn');
    const shown = await adminReviewService.setVisibility(rv.id, { trang_thai: 'hien' }, admin.id);
    check(shown.trang_thai === 'hien' && shown.ly_do_an === 'Nội dung không liên quan', 'Hiện lại → vẫn giữ lý do ẩn lần trước');
    detail = await tourService.getTourDetail(tour.slug);
    check(detail.diem_tb === 4.5 && detail.so_danh_gia === 2, 'Hiện lại → điểm tính lại 4.5 / 2');

    console.log('4. HTTP');
    await httpTests(k2, createdDep, tour.slug);
  } finally {
    if (createdOrders.length) {
      const marks = createdOrders.map(() => '?').join(',');
      await pool.execute(`DELETE FROM danh_gia WHERE don_dat_id IN (${marks})`, createdOrders);
      await pool.execute(`DELETE FROM don_dat WHERE id IN (${marks})`, createdOrders);
    }
    if (createdDep) await pool.execute('DELETE FROM lich_khoi_hanh WHERE id = ?', [createdDep]);
    console.log('\nĐã dọn dữ liệu thử.');
  }
}

main()
  .then(() => console.log(failed ? `\nCÓ ${failed} KIỂM TRA LỖI` : '\nTất cả kiểm tra đều ĐẠT'))
  .catch((err) => { console.error('Lỗi chạy script:', err); failed += 1; })
  .finally(async () => {
    await store.close().catch(() => {});
    await pool.end().catch(() => {});
    process.exit(failed ? 1 : 0);
  });
