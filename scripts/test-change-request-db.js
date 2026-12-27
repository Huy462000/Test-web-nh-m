// Kiểm thử yêu cầu hủy/dời (F14, F32) với CSDL thật (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-change-request-db.js
// Cần: MySQL đang chạy, đã "npm run db:reset" (bảng don_dat có cột so_tien_hoan, ngay_hoan_tien).
// Script tự tạo đợt/đơn thử (người đi tên "Người Thử Nghiệm") và xóa hết khi chạy xong.
// Kiểm tra:
//   1. Khách gửi yêu cầu hủy: lý do ngắn → 400, đơn người khác → 404, gửi trùng → 409; chỗ vẫn giữ khi chờ.
//   2. Duyệt hủy → can_hoan_tien, chỗ được trả; duyệt lần 2 → 409; ghi nhận hoàn tiền sai số tiền → 400, đúng → da_hoan_tien.
//   3. Dời: chỉ cùng tour; duyệt dời → đơn sang đợt mới, chỗ 2 đợt cập nhật đúng; đợt mới hết chỗ → 409, không đổi gì.
//   4. Từ chối: thiếu lý do → 400; có lý do → da_xac_nhan. Đợt khởi hành hôm nay → không gửi được (409).
//   5. Hủy cả đợt khi đang có yêu cầu chờ → yêu cầu được đóng; yêu cầu dời của đơn khác TỚI đợt bị hủy → tự từ chối,
//      đơn về da_xac_nhan ở đợt cũ, email báo khách (L31).
//   6. HTTP: không JSON → 400; Origin lạ → 403; chưa đăng nhập → 401; khách vào /api/admin/requests → 403;
//      dieu_hanh duyệt được (200). Bỏ qua nếu mật khẩu demo trong .env không khớp CSDL (L13).
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const crypto = require('crypto');
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const app = require('../src/app');
const { store } = require('../src/config/session');
const departureModel = require('../src/models/departure.model');
const changeRequestService = require('../src/services/changeRequest.service');
const adminRequestService = require('../src/services/admin/changeRequest.service');
const orderService = require('../src/services/admin/order.service');
const departureService = require('../src/services/admin/departure.service');
const { todayVN } = require('../src/services/tour.service');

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

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const createdOrders = [];
const createdDeps = [];
const randomCode = () => 'TRK-' + crypto.randomBytes(6).toString('hex').toUpperCase().slice(0, 8);

// Đơn đã thanh toán (da_xac_nhan) chèn thẳng vào CSDL
async function insertPaidOrder(userId, depId, soNguoi = 2) {
  const ma = randomCode();
  const [r] = await pool.execute(
    `INSERT INTO don_dat (ma_don, nguoi_dung_id, lich_khoi_hanh_id, hang_ve, so_nguoi, don_gia_ve, tien_ve, tien_thue,
       giam_gia, tong_tien, trang_thai, het_han_luc, dong_y_mien_tru_luc)
     VALUES (?, ?, ?, 'tron_goi', ?, 1000000, ?, 0, 0, ?, 'da_xac_nhan', NOW() + INTERVAL 15 MINUTE, NOW())`,
    [ma, userId, depId, soNguoi, soNguoi * 1000000, soNguoi * 1000000]
  );
  await pool.execute("INSERT INTO nguoi_di (don_dat_id, ho_ten, nam_sinh) VALUES (?, 'Người Thử Nghiệm', 1995)", [r.insertId]);
  createdOrders.push(r.insertId);
  return { id: r.insertId, ma };
}

async function insertDeparture(tourId, ngayDi, soCho = 15) {
  const [r] = await pool.execute(
    `INSERT INTO lich_khoi_hanh (tour_id, ngay_di, ngay_ve, so_cho, gia_tron_goi, gia_tu_tuc, trang_thai)
     VALUES (?, ?, ?, ?, 1000000, 800000, 'mo_ban')`,
    [tourId, ngayDi, addDays(ngayDi, 1), soCho]
  );
  createdDeps.push(r.insertId);
  return r.insertId;
}

async function orderRow(id) {
  const [[row]] = await pool.execute(
    "SELECT trang_thai, lich_khoi_hanh_id, so_tien_hoan, DATE_FORMAT(ngay_hoan_tien, '%Y-%m-%d') AS ngay_hoan_tien FROM don_dat WHERE id = ?",
    [id]
  );
  return row;
}
async function lastRequest(orderId) {
  const [[row]] = await pool.execute('SELECT id, trang_thai, ghi_chu_xu_ly FROM yeu_cau_huy_doi WHERE don_dat_id = ? ORDER BY id DESC LIMIT 1', [orderId]);
  return row;
}
const seats = async (depId) => (await departureModel.findByIdWithTour(depId)).so_cho_trong;

/* ---------------- HTTP: gọi API như trình duyệt ---------------- */
function httpClient(base) {
  let cookie = '';
  return async function call(method, path, body, extra = {}) {
    const headers = { Accept: 'application/json', Origin: extra.origin || env.appUrl };
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (extra.raw !== undefined) { headers['Content-Type'] = 'text/plain'; payload = extra.raw; }
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(base + path, { method, headers, body: payload });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
}

async function httpTests(k2, tourId, dep1, dep2) {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const asK1 = httpClient(base);
    const asK2 = httpClient(base);
    const asDh = httpClient(base);
    const guest = httpClient(base);
    const login = (c, email) => c('POST', '/api/auth/login', { tai_khoan: email, mat_khau: env.demoPassword });
    const l = await login(asK2, 'khach2@trekaholic.local');
    if (l.status !== 200) {
      console.log(`  BỎ QUA  Không đăng nhập được bằng DEMO_PASSWORD trong .env (${l.status}) – xem L13. Phần HTTP không chạy.`);
      return;
    }
    await login(asK1, 'khach1@trekaholic.local');
    await login(asDh, 'dieuhanh@trekaholic.local');

    const o = await insertPaidOrder(k2.id, dep1);
    const path = `/api/account/orders/${o.ma}/change-request`;
    const good = { loai: 'doi', ly_do: 'Trùng lịch công tác cuối tháng', lich_moi_id: dep2 };

    let r = await asK1('GET', `/api/account/orders/${o.ma}/change-options`);
    check(r.status === 404, `khach1 xem tùy chọn hủy/dời đơn của khach2 → 404 (${r.status})`);
    r = await asK2('GET', `/api/account/orders/${o.ma}/change-options`);
    check(r.status === 200 && r.data.data.dot_co_the_doi.some((d) => d.id === dep2), `khach2 xem tùy chọn → 200, có đợt ${dep2}`);
    r = await asK2('POST', path, undefined, { raw: JSON.stringify(good) });
    check(r.status === 400, `Gửi không phải JSON → 400 (${r.status})`);
    r = await asK2('POST', path, good, { origin: 'http://trang-la.example' });
    check(r.status === 403, `Origin lạ → 403 (${r.status})`);
    r = await guest('POST', path, good);
    check(r.status === 401, `Chưa đăng nhập → 401 (${r.status})`);
    r = await asK1('POST', path, good);
    check(r.status === 404, `khach1 gửi yêu cầu cho đơn của khach2 → 404 (${r.status})`);
    r = await asK2('POST', path, good);
    check(r.status === 201 && r.data.data.trang_thai === 'yeu_cau_huy_doi', `khach2 gửi yêu cầu dời → 201 (${r.status})`);

    r = await asK2('GET', '/api/admin/requests');
    check(r.status === 403, `Khách vào /api/admin/requests → 403 (${r.status})`);
    r = await asDh('GET', '/api/admin/requests?trang_thai=cho_xu_ly');
    const item = r.status === 200 && r.data.data.items.find((x) => x.ma_don === o.ma);
    check(Boolean(item), `dieu_hanh xem danh sách yêu cầu chờ → thấy đơn ${o.ma}`);
    if (item) {
      r = await asDh('POST', `/api/admin/requests/${item.id}/approve`, { ghi_chu: 'Đã gọi xác nhận với khách' });
      check(r.status === 200 && r.data.data.trang_thai === 'dong_y', `dieu_hanh duyệt dời → 200 (${r.status})`);
      check((await orderRow(o.id)).lich_khoi_hanh_id === dep2, 'Đơn đã sang đợt mới');
    }
    r = await asDh('POST', '/api/admin/requests/abc/approve', {});
    check(r.status === 404, `Mã yêu cầu sai → 404 (${r.status})`);
  } finally {
    server.close();
  }
}

async function main() {
  const k1 = await user('khach1@trekaholic.local');
  const k2 = await user('khach2@trekaholic.local');
  const dh = await user('dieuhanh@trekaholic.local');
  const admin = await user('admin@trekaholic.local');
  const today = todayVN();

  // 2 tour bất kỳ đang hiện; đợt thử riêng để không đụng dữ liệu mẫu
  const [tours] = await pool.query("SELECT id FROM tour WHERE trang_thai = 'hien' ORDER BY id LIMIT 2");
  const tourId = tours[0].id;
  const otherTourId = tours[1].id;
  const dep1 = await insertDeparture(tourId, addDays(today, 40));
  const dep2 = await insertDeparture(tourId, addDays(today, 61));
  const depOther = await insertDeparture(otherTourId, addDays(today, 45));
  const depToday = await insertDeparture(tourId, today);

  try {
    console.log('1. Gửi yêu cầu hủy');
    const a = await insertPaidOrder(k2.id, dep1);
    const opt = await changeRequestService.getChangeOptions(a.ma, k2.id);
    check(opt.co_the_yeu_cau && opt.da_thanh_toan === 2000000, `Tùy chọn: gửi được, đã thanh toán ${opt.da_thanh_toan}`);
    check(opt.dot_co_the_doi.some((d) => d.id === dep2) && !opt.dot_co_the_doi.some((d) => d.id === dep1 || d.id === depOther),
      'Đợt dời được: có đợt khác cùng tour, không có đợt hiện tại / tour khác');
    await expectError(changeRequestService.getChangeOptions(a.ma, k1.id), 404, 'Đơn của người khác');
    await expectError(changeRequestService.submitRequest(a.ma, k2.id, { loai: 'huy', ly_do: 'bận' }), 400, 'Lý do quá ngắn');
    const before = await seats(dep1);
    await changeRequestService.submitRequest(a.ma, k2.id, { loai: 'huy', ly_do: 'Gia đình có việc gấp không đi được' });
    check((await orderRow(a.id)).trang_thai === 'yeu_cau_huy_doi', 'Đơn → yeu_cau_huy_doi');
    check((await seats(dep1)) === before, `Chỗ vẫn được giữ khi chờ (${before})`);
    await expectError(changeRequestService.submitRequest(a.ma, k2.id, { loai: 'huy', ly_do: 'Gửi thêm lần nữa cho chắc' }), 409, 'Gửi trùng khi đang chờ');

    console.log('2. Duyệt hủy, ghi nhận hoàn tiền');
    const reqA = await lastRequest(a.id);
    await adminRequestService.approve(reqA.id, {}, dh.id);
    check((await orderRow(a.id)).trang_thai === 'can_hoan_tien', 'Đơn → can_hoan_tien');
    check((await seats(dep1)) === before + 2, `Chỗ được trả lại (${before} → ${await seats(dep1)})`);
    check((await lastRequest(a.id)).trang_thai === 'dong_y', 'Yêu cầu → dong_y');
    await expectError(adminRequestService.approve(reqA.id, {}, dh.id), 409, 'Duyệt lần 2');
    await expectError(orderService.changeStatus(a.ma, { trang_thai: 'da_hoan_tien', ly_do: 'CK', so_tien_hoan: 1, ngay_hoan_tien: today }), 400, 'Ghi chú hoàn tiền quá ngắn');
    await expectError(orderService.changeStatus(a.ma, { trang_thai: 'da_hoan_tien', ly_do: 'CK Vietcombank', so_tien_hoan: 2000001, ngay_hoan_tien: today }, dh.id), 400, 'Hoàn nhiều hơn tổng tiền');
    await orderService.changeStatus(a.ma, { trang_thai: 'da_hoan_tien', ly_do: 'CK Vietcombank mã 123', so_tien_hoan: 1800000, ngay_hoan_tien: today }, dh.id);
    const ra = await orderRow(a.id);
    check(ra.trang_thai === 'da_hoan_tien' && Number(ra.so_tien_hoan) === 1800000 && ra.ngay_hoan_tien === today,
      `Đơn → da_hoan_tien, lưu ${ra.so_tien_hoan}đ ngày ${ra.ngay_hoan_tien}`);
    const [[log]] = await pool.execute("SELECT ghi_chu, nguoi_thuc_hien_id FROM nhat_ky_don WHERE don_dat_id = ? AND sang_trang_thai = 'da_hoan_tien'", [a.id]);
    check(log && log.nguoi_thuc_hien_id === dh.id && /1\.800\.000đ/.test(log.ghi_chu), `Nhật ký: "${log && log.ghi_chu}"`);

    console.log('3. Dời ngày');
    const b = await insertPaidOrder(k2.id, dep1);
    await expectError(changeRequestService.submitRequest(b.ma, k2.id, { loai: 'doi', ly_do: 'Muốn đổi sang tour khác', lich_moi_id: depOther }), 400, 'Dời sang tour khác');
    await expectError(changeRequestService.submitRequest(b.ma, k2.id, { loai: 'doi', ly_do: 'Chọn lại đúng đợt cũ', lich_moi_id: dep1 }), 400, 'Dời sang chính đợt hiện tại');
    const s1 = await seats(dep1);
    const s2 = await seats(dep2);
    await changeRequestService.submitRequest(b.ma, k2.id, { loai: 'doi', ly_do: 'Trùng lịch công tác cuối tháng', lich_moi_id: dep2 });
    await adminRequestService.approve((await lastRequest(b.id)).id, { ghi_chu: 'Đã xác nhận với khách' }, dh.id);
    const rb = await orderRow(b.id);
    check(rb.trang_thai === 'da_xac_nhan' && rb.lich_khoi_hanh_id === dep2, 'Đơn → da_xac_nhan, gắn sang đợt mới');
    check((await seats(dep1)) === s1 + 2 && (await seats(dep2)) === s2 - 2, `Chỗ: đợt cũ ${s1}→${await seats(dep1)}, đợt mới ${s2}→${await seats(dep2)}`);

    console.log('4. Đợt mới hết chỗ, từ chối');
    const c = await insertPaidOrder(k2.id, dep1);
    await changeRequestService.submitRequest(c.ma, k2.id, { loai: 'doi', ly_do: 'Trùng lịch công tác cuối tháng', lich_moi_id: dep2 });
    const [[d2]] = await pool.execute('SELECT so_cho FROM lich_khoi_hanh WHERE id = ?', [dep2]);
    await pool.execute('UPDATE lich_khoi_hanh SET so_cho = so_cho - ? WHERE id = ?', [await seats(dep2) - 1, dep2]); // còn 1 chỗ
    const reqC = await lastRequest(c.id);
    await expectError(adminRequestService.approve(reqC.id, {}, dh.id), 409, 'Duyệt dời khi đợt mới chỉ còn 1 chỗ');
    check((await orderRow(c.id)).lich_khoi_hanh_id === dep1 && (await lastRequest(c.id)).trang_thai === 'cho_xu_ly', 'Không đổi gì sau lỗi');
    await pool.execute('UPDATE lich_khoi_hanh SET so_cho = ? WHERE id = ?', [d2.so_cho, dep2]);
    await expectError(adminRequestService.reject(reqC.id, {}, dh.id), 400, 'Từ chối thiếu lý do');
    await adminRequestService.reject(reqC.id, { ly_do: 'Đợt mới đã kín chỗ' }, dh.id);
    check((await orderRow(c.id)).trang_thai === 'da_xac_nhan', 'Từ chối → đơn da_xac_nhan');
    const rc = await lastRequest(c.id);
    check(rc.trang_thai === 'tu_choi' && rc.ghi_chu_xu_ly === 'Đợt mới đã kín chỗ', 'Yêu cầu → tu_choi, lưu lý do');
    const t = await insertPaidOrder(k2.id, depToday);
    await expectError(changeRequestService.submitRequest(t.ma, k2.id, { loai: 'huy', ly_do: 'Gia đình có việc gấp không đi được' }), 409, 'Đợt khởi hành hôm nay');

    console.log('5. Hủy cả đợt khi có yêu cầu chờ');
    const dep3 = await insertDeparture(tourId, addDays(today, 80));
    const e = await insertPaidOrder(k2.id, dep3);
    await changeRequestService.submitRequest(e.ma, k2.id, { loai: 'doi', ly_do: 'Trùng lịch công tác cuối tháng', lich_moi_id: dep2 });
    // L31: đơn f ở đợt dep1 xin dời TỚI dep3
    const f = await insertPaidOrder(k2.id, dep1);
    await changeRequestService.submitRequest(f.ma, k2.id, { loai: 'doi', ly_do: 'Muốn đi đợt muộn hơn một chút', lich_moi_id: dep3 });
    const result = await departureService.cancelDeparture(dep3, { ly_do: 'Thử nghiệm hủy đợt' }, admin.id);
    const rf = await lastRequest(f.id);
    const of = await orderRow(f.id);
    check(of.trang_thai === 'da_xac_nhan' && of.lich_khoi_hanh_id === dep1, 'L31: đơn xin dời tới đợt bị hủy → da_xac_nhan, vẫn ở đợt cũ');
    check(rf.trang_thai === 'tu_choi' && rf.ghi_chu_xu_ly === 'Đợt khởi hành mới đã bị hủy', 'L31: yêu cầu → tu_choi, lý do "Đợt khởi hành mới đã bị hủy"');
    check(result.so_yeu_cau_doi_tu_choi === 1 && result.so_email_da_gui === 2 && result.so_email_loi === 0,
      `L31: kết quả ${result.so_yeu_cau_doi_tu_choi} yêu cầu tự từ chối, ${result.so_email_da_gui} email`);
    const [[logF]] = await pool.execute("SELECT ghi_chu, nguoi_thuc_hien_id FROM nhat_ky_don WHERE don_dat_id = ? ORDER BY id DESC LIMIT 1", [f.id]);
    check(logF.ghi_chu === 'Từ chối yêu cầu dời: Đợt khởi hành mới đã bị hủy' && logF.nguoi_thuc_hien_id === admin.id, 'L31: nhật ký ghi người hủy đợt + lý do');
    const re = await lastRequest(e.id);
    check((await orderRow(e.id)).trang_thai === 'can_hoan_tien' && re.trang_thai === 'tu_choi' && /Đợt khởi hành bị hủy/.test(re.ghi_chu_xu_ly),
      'Đơn → can_hoan_tien, yêu cầu dời đang chờ được đóng (tu_choi)');

    console.log('6. HTTP');
    await httpTests(k2, tourId, dep1, dep2);
  } finally {
    if (createdOrders.length) {
      const marks = createdOrders.map(() => '?').join(',');
      await pool.execute(`DELETE FROM yeu_cau_huy_doi WHERE don_dat_id IN (${marks})`, createdOrders);
      await pool.execute(`DELETE FROM don_dat WHERE id IN (${marks})`, createdOrders);
    }
    for (const id of createdDeps) await pool.execute('DELETE FROM lich_khoi_hanh WHERE id = ?', [id]);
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
